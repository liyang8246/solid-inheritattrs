import type { PluginObj, PluginPass } from '@babel/core'
import { types as t } from '@babel/core'

const RUNTIME_SPECIFIER = '@liyang8246/solid-attr-forward/runtime'

export interface SolidAttrForwardBabelOptions {
  attributes?: Array<'class' | 'style'>
}

interface State extends PluginPass {
  mergeClassId?: t.Identifier
  mergeStyleId?: t.Identifier
  transformed?: boolean
  runtimeImported?: boolean
}

export default function solidAttrForwardBabelPlugin(): PluginObj<State> {
  return {
    name: 'solid-attr-forward',
    visitor: {
      'Program': {
        enter(path, state) {
          state.transformed = false
          state.runtimeImported = false

          // Generate unique identifiers for helpers
          state.mergeClassId = path.scope.generateUidIdentifier('mergeClass')
          state.mergeStyleId = path.scope.generateUidIdentifier('mergeStyle')

          // Check if runtime is already imported
          for (const node of path.node.body) {
            if (t.isImportDeclaration(node) && node.source.value === RUNTIME_SPECIFIER) {
              state.runtimeImported = true
              break
            }
          }
        },
        exit(path, state) {
          if (!state.transformed || state.runtimeImported)
            return

          // Inject runtime import
          const importDecl = t.importDeclaration(
            [
              t.importSpecifier(state.mergeClassId!, t.identifier('mergeClass')),
              t.importSpecifier(state.mergeStyleId!, t.identifier('mergeStyle')),
            ],
            t.stringLiteral(RUNTIME_SPECIFIER),
          )
          path.node.body.unshift(importDecl)
        },
      },

      'FunctionDeclaration|FunctionExpression|ArrowFunctionExpression': function (path: any, state: State) {
        const result = transformComponent(path, state)
        if (result) {
          state.transformed = true
        }
      },
    },
  }
}

function transformComponent(path: any, state: State): boolean {
  // Get props parameter name
  const params = path.node.params as t.Node[]
  if (!params || params.length === 0)
    return false

  const firstParam = params[0]
  let propsName: string | null = null

  if (t.isIdentifier(firstParam)) {
    propsName = firstParam.name
  }
  else if (t.isAssignmentPattern(firstParam) && t.isIdentifier(firstParam.left)) {
    propsName = firstParam.left.name
  }

  if (!propsName)
    return false

  // Find root JSX elements
  const rootElements = findRootJSXElements(path.node)
  if (rootElements.length === 0)
    return false

  const options = state.opts as SolidAttrForwardBabelOptions
  const attributes = options.attributes ?? ['class', 'style']

  let transformed = false

  for (const element of rootElements) {
    // Skip elements with spread attributes (user is manually managing props)
    if (hasSpreadAttribute(element))
      continue

    for (const attr of attributes) {
      const helperId = attr === 'class' ? state.mergeClassId : state.mergeStyleId
      if (!helperId)
        continue

      if (transformAttribute(element, attr, propsName, helperId)) {
        transformed = true
      }
    }
  }

  return transformed
}

function findRootJSXElements(node: any): t.JSXElement[] {
  const elements: t.JSXElement[] = []

  // Arrow function with expression body
  if (t.isArrowFunctionExpression(node) && !t.isBlockStatement(node.body)) {
    collectJSXFromNode(node.body, elements)
    return elements
  }

  // Block body — find return statements at the top level
  if (t.isBlockStatement(node.body)) {
    for (const stmt of node.body.body) {
      if (t.isReturnStatement(stmt) && stmt.argument) {
        collectJSXFromNode(stmt.argument, elements)
      }
    }
  }

  return elements
}

function collectJSXFromNode(node: any, elements: t.JSXElement[]): void {
  if (t.isJSXElement(node)) {
    elements.push(node)
    return
  }

  // Ternary: cond ? <A/> : <B/>
  if (t.isConditionalExpression(node)) {
    collectJSXFromNode(node.consequent, elements)
    collectJSXFromNode(node.alternate, elements)
    return
  }

  // Logical: cond && <Comp/>
  if (t.isLogicalExpression(node)) {
    collectJSXFromNode(node.right, elements)
  }
}

function hasSpreadAttribute(element: t.JSXElement): boolean {
  return element.openingElement.attributes.some(attr => t.isJSXSpreadAttribute(attr))
}

function transformAttribute(
  element: t.JSXElement,
  attrName: string,
  propsName: string,
  helperId: t.Identifier,
): boolean {
  const opening = element.openingElement
  const propsRef = t.memberExpression(t.identifier(propsName), t.identifier(attrName))

  // Find existing attribute
  let existingAttr: t.JSXAttribute | undefined
  for (const attr of opening.attributes) {
    if (t.isJSXAttribute(attr) && t.isJSXIdentifier(attr.name) && attr.name.name === attrName) {
      existingAttr = attr
      break
    }
  }

  if (existingAttr) {
    // Check if already references props.{attrName}
    if (existingAttr.value && containsMemberAccess(existingAttr.value, propsName, attrName)) {
      return false // Already forwards
    }

    // Wrap existing value with merge helper
    let existingExpr: t.Expression
    const value = existingAttr.value

    if (value == null) {
      existingExpr = t.booleanLiteral(true) // boolean attribute
    }
    else if (t.isJSXExpressionContainer(value)) {
      existingExpr = value.expression as t.Expression
    }
    else if (t.isStringLiteral(value)) {
      existingExpr = value
    }
    else {
      return false // Unsupported value type
    }

    existingAttr.value = t.jsxExpressionContainer(
      t.callExpression(helperId, [existingExpr, propsRef]),
    )
  }
  else {
    // Add new attribute
    opening.attributes.push(
      t.jsxAttribute(
        t.jsxIdentifier(attrName),
        t.jsxExpressionContainer(
          t.callExpression(helperId, [t.nullLiteral(), propsRef]),
        ),
      ),
    )
  }

  return true
}

/**
 * Recursively check if an AST node contains a member access
 * like `propsName.attrName` (non-computed).
 */
function containsMemberAccess(node: any, objectName: string, propertyName: string): boolean {
  if (!node)
    return false

  if (
    t.isMemberExpression(node)
    && !node.computed
    && t.isIdentifier(node.object)
    && node.object.name === objectName
    && t.isIdentifier(node.property)
    && node.property.name === propertyName
  ) {
    return true
  }

  // Check child nodes via VISITOR_KEYS
  const keys = t.VISITOR_KEYS[node.type] ?? []
  for (const key of keys) {
    const child = (node as any)[key]
    if (Array.isArray(child)) {
      for (const item of child) {
        if (item && typeof item.type === 'string') {
          if (containsMemberAccess(item, objectName, propertyName))
            return true
        }
      }
    }
    else if (child && typeof child.type === 'string') {
      if (containsMemberAccess(child, objectName, propertyName))
        return true
    }
  }

  return false
}

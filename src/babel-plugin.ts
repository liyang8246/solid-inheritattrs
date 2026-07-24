import type { PluginObj, PluginPass } from '@babel/core'
import { types as t } from '@babel/core'

const RUNTIME_SPECIFIER = '@liyang8246/solid-attr-forward/runtime'
const ATTRIBUTES = ['class', 'style'] as const

interface State extends PluginPass {
  mergeClassId?: t.Identifier
  mergeStyleId?: t.Identifier
  transformed?: boolean
  runtimeImported?: boolean
}

interface RootCollection {
  domElements: t.JSXElement[]
  nonDomTags: string[]
  hasFragment: boolean
}

export default function solidAttrForwardBabelPlugin(): PluginObj<State> {
  return {
    name: 'solid-attr-forward',
    visitor: {
      'Program': {
        enter(path, state) {
          state.transformed = false
          state.runtimeImported = false

          state.mergeClassId = path.scope.generateUidIdentifier('mergeClass')
          state.mergeStyleId = path.scope.generateUidIdentifier('mergeStyle')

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
        const throwOnNonDOM = isTopLevelFunction(path)
        const result = transformComponent(path, state, throwOnNonDOM)
        if (result) {
          state.transformed = true
        }
      },
    },
  }
}

function transformComponent(path: any, state: State, throwOnNonDOM: boolean): boolean {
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

  const collection = findRootJSXElements(path.node)

  // Throw errors for non-DOM roots (only for top-level component functions)
  if (throwOnNonDOM) {
    const componentName = getComponentName(path)

    if (collection.nonDomTags.length > 0) {
      const tags = collection.nonDomTags.map(tag => `<${tag}>`).join(', ')
      throw new Error(
        `[solid-attr-forward] Component "${componentName}" has non-DOM root element(s): ${tags}.\n`
        + `class/style can only be forwarded to DOM elements (lowercase tags like <div>, <span>).\n`
        + `Restructure the component to return a DOM element, or manually forward props.class/props.style.`,
      )
    }

    if (collection.hasFragment) {
      throw new Error(
        `[solid-attr-forward] Component "${componentName}" has a Fragment (<>...</>) as root.\n`
        + `class/style can only be forwarded to DOM elements.\n`
        + `Wrap children in a single DOM element, or manually forward props.class/props.style.`,
      )
    }
  }

  if (collection.domElements.length === 0)
    return false

  let transformed = false

  for (const element of collection.domElements) {
    if (hasSpreadAttribute(element))
      continue

    for (const attr of ATTRIBUTES) {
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

function findRootJSXElements(node: any): RootCollection {
  const collection: RootCollection = { domElements: [], nonDomTags: [], hasFragment: false }

  if (t.isArrowFunctionExpression(node) && !t.isBlockStatement(node.body)) {
    collectJSXFromNode(node.body, collection)
    return collection
  }

  if (t.isBlockStatement(node.body)) {
    for (const stmt of node.body.body) {
      if (t.isReturnStatement(stmt) && stmt.argument) {
        collectJSXFromNode(stmt.argument, collection)
      }
    }
  }

  return collection
}

function collectJSXFromNode(node: any, collection: RootCollection): void {
  if (t.isJSXElement(node)) {
    if (isDOMElement(node)) {
      collection.domElements.push(node)
    }
    else {
      collection.nonDomTags.push(getJSXTagName(node))
    }
    return
  }

  if (t.isJSXFragment(node)) {
    collection.hasFragment = true
    return
  }

  if (t.isConditionalExpression(node)) {
    collectJSXFromNode(node.consequent, collection)
    collectJSXFromNode(node.alternate, collection)
    return
  }

  if (t.isLogicalExpression(node)) {
    collectJSXFromNode(node.right, collection)
  }
}

function isDOMElement(element: t.JSXElement): boolean {
  const name = element.openingElement.name
  if (t.isJSXIdentifier(name)) {
    return /^[a-z]/.test(name.name)
  }
  return false
}

function getJSXTagName(element: t.JSXElement): string {
  const name = element.openingElement.name
  if (t.isJSXIdentifier(name)) {
    return name.name
  }
  if (t.isJSXMemberExpression(name)) {
    const parts: string[] = []
    let current: any = name
    while (t.isJSXMemberExpression(current)) {
      parts.unshift((current.property as t.JSXIdentifier).name)
      current = current.object
    }
    parts.unshift((current as t.JSXIdentifier).name)
    return parts.join('.')
  }
  return 'unknown'
}

function isTopLevelFunction(path: any): boolean {
  const parent = path.parentPath
  if (!parent)
    return false

  if (t.isProgram(parent.node))
    return true

  if (t.isVariableDeclarator(parent.node)) {
    const gp = parent.parentPath
    if (gp && t.isVariableDeclaration(gp.node)) {
      const ggp = gp.parentPath
      // Top-level covers both a plain `const X = (props) => ...` (ggp is Program)
      // and an exported `export const X = (props) => ...` (ggp is ExportNamedDeclaration).
      return ggp != null && (t.isProgram(ggp.node) || t.isExportNamedDeclaration(ggp.node))
    }
  }

  if (t.isExportNamedDeclaration(parent.node) || t.isExportDefaultDeclaration(parent.node))
    return true

  return false
}

function getComponentName(path: any): string {
  if (t.isFunctionDeclaration(path.node) && path.node.id) {
    return path.node.id.name
  }
  const parent = path.parentPath
  if (parent && t.isVariableDeclarator(parent.node) && t.isIdentifier(parent.node.id)) {
    return parent.node.id.name
  }
  if (parent && t.isExportDefaultDeclaration(parent.node)) {
    return 'default export'
  }
  return 'anonymous component'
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

  let existingAttr: t.JSXAttribute | undefined
  for (const attr of opening.attributes) {
    if (t.isJSXAttribute(attr) && t.isJSXIdentifier(attr.name) && attr.name.name === attrName) {
      existingAttr = attr
      break
    }
  }

  if (existingAttr) {
    if (existingAttr.value && containsMemberAccess(existingAttr.value, propsName, attrName)) {
      return false
    }

    let existingExpr: t.Expression
    const value = existingAttr.value

    if (value == null) {
      existingExpr = t.booleanLiteral(true)
    }
    else if (t.isJSXExpressionContainer(value)) {
      existingExpr = value.expression as t.Expression
    }
    else if (t.isStringLiteral(value)) {
      existingExpr = value
    }
    else {
      return false
    }

    existingAttr.value = t.jsxExpressionContainer(
      t.callExpression(helperId, [existingExpr, propsRef]),
    )
  }
  else {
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

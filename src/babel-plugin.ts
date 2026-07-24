import type { PluginObj, PluginPass } from '@babel/core'
import { types as t } from '@babel/core'
import { hasSpreadAttribute, transformAttribute } from './attribute'
import { findRootJSXElements } from './collect'

const RUNTIME_SPECIFIER = '@liyang8246/solid-inheritattrs/runtime'
const ATTRIBUTES = ['class', 'style'] as const

interface State extends PluginPass {
  mergeClassId?: t.Identifier
  mergeStyleId?: t.Identifier
  transformed?: boolean
  runtimeImported?: boolean
}

export default function solidInheritAttrsBabelPlugin(): PluginObj<State> {
  return {
    name: 'solid-inheritattrs',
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
        `[solid-inheritattrs] Component "${componentName}" has non-DOM root element(s): ${tags}.\n`
        + `class/style can only be forwarded to DOM elements (lowercase tags like <div>, <span>).\n`
        + `Restructure the component to return a DOM element, or manually forward props.class/props.style.`,
      )
    }

    if (collection.hasFragment) {
      throw new Error(
        `[solid-inheritattrs] Component "${componentName}" has a Fragment (<>...</>) as root.\n`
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

      if (transformAttribute(element, attr, propsName, helperId, path.scope)) {
        transformed = true
      }
    }
  }

  return transformed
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

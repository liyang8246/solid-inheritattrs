import type { PluginObj, PluginPass } from '@babel/core'
import { types as t } from '@babel/core'
import { hasSpreadAttribute, transformAttribute } from './attribute'
import { findRootJSXElements } from './collect'

const RUNTIME_SPECIFIER = '@liyang8246/solid-inheritattrs/runtime'
const ATTRIBUTES = ['class', 'style'] as const

interface State extends PluginPass {
  mergeClassId?: t.Identifier
  mergeStyleId?: t.Identifier
  warnNonDomRootId?: t.Identifier
  transformed?: boolean
  warnNeeded?: boolean
  runtimeImported?: boolean
}

export default function solidInheritAttrsBabelPlugin(): PluginObj<State> {
  return {
    name: 'solid-inheritattrs',
    visitor: {
      'Program': {
        enter(path, state) {
          state.transformed = false
          state.warnNeeded = false
          state.runtimeImported = false

          state.mergeClassId = path.scope.generateUidIdentifier('mergeClass')
          state.mergeStyleId = path.scope.generateUidIdentifier('mergeStyle')
          state.warnNonDomRootId = path.scope.generateUidIdentifier('warnNonDomRoot')

          for (const node of path.node.body) {
            if (t.isImportDeclaration(node) && node.source.value === RUNTIME_SPECIFIER) {
              state.runtimeImported = true
              break
            }
          }
        },
        exit(path, state) {
          // Inject merge helpers import (mergeClass, mergeStyle)
          if (state.transformed && !state.runtimeImported) {
            const mergeImport = t.importDeclaration(
              [
                t.importSpecifier(state.mergeClassId!, t.identifier('mergeClass')),
                t.importSpecifier(state.mergeStyleId!, t.identifier('mergeStyle')),
              ],
              t.stringLiteral(RUNTIME_SPECIFIER),
            )
            path.node.body.unshift(mergeImport)
          }

          // Inject warnNonDomRoot import — always a separate import statement
          // so it works even when the user already imports other runtime helpers
          // (Bug 1 fix: don't depend on runtimeImported flag for warn helper)
          if (state.warnNeeded) {
            const warnImport = t.importDeclaration(
              [t.importSpecifier(state.warnNonDomRootId!, t.identifier('warnNonDomRoot'))],
              t.stringLiteral(RUNTIME_SPECIFIER),
            )
            path.node.body.unshift(warnImport)
          }
        },
      },

      'FunctionDeclaration|FunctionExpression|ArrowFunctionExpression': function (path: any, state: State) {
        const isTopLevel = isTopLevelFunction(path)
        const result = transformComponent(path, state, isTopLevel)
        if (result) {
          state.transformed = true
        }
      },
    },
  }
}

function transformComponent(path: any, state: State, isTopLevel: boolean): boolean {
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

  // Non-DOM / Fragment root: inject runtime warn (only for top-level components)
  // Bug 2 fix: this must happen BEFORE the domElements.length === 0 early return
  if (isTopLevel && collection.domElements.length === 0
    && (collection.nonDomTags.length > 0 || collection.hasFragment)) {
    const componentName = getComponentName(path)
    const rootTag = collection.hasFragment
      ? 'Fragment'
      : collection.nonDomTags[0]

    injectNonDomWarn(path, state, propsName, componentName, rootTag)
    state.warnNeeded = true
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

/**
 * Inject a runtime console.warn that fires when class/style is passed
 * to a component whose root is a non-DOM element or Fragment.
 *
 * The warn is gated by `process.env.NODE_ENV !== 'production'` so Vite
 * tree-shakes it entirely in production builds.
 */
function injectNonDomWarn(
  path: any,
  state: State,
  propsName: string,
  componentName: string,
  rootTag: string,
): void {
  const warnId = state.warnNonDomRootId!
  const propsId = t.identifier(propsName)

  // if (process.env.NODE_ENV !== 'production' && (props.class != null || props.style != null))
  //   _warnNonDomRoot("ComponentName", "RootTag")
  const warnCall = t.expressionStatement(
    t.callExpression(warnId, [
      t.stringLiteral(componentName),
      t.stringLiteral(rootTag),
    ]),
  )

  const condition = t.logicalExpression(
    '&&',
    t.binaryExpression(
      '!==',
      t.memberExpression(
        t.memberExpression(t.identifier('process'), t.identifier('env')),
        t.identifier('NODE_ENV'),
      ),
      t.stringLiteral('production'),
    ),
    t.logicalExpression(
      '||',
      t.binaryExpression('!=', t.memberExpression(propsId, t.identifier('class')), t.nullLiteral()),
      t.binaryExpression('!=', t.memberExpression(propsId, t.identifier('style')), t.nullLiteral()),
    ),
  )

  const warnIf = t.ifStatement(condition, t.blockStatement([warnCall]))

  // Arrow with expression body: (props) => <MetaProvider/>
  // → convert to block body: (props) => { if (...) {...}; return <MetaProvider/> }
  if (t.isArrowFunctionExpression(path.node) && !t.isBlockStatement(path.node.body)) {
    const returnStmt = t.returnStatement(path.node.body)
    path.node.body = t.blockStatement([warnIf, returnStmt])
    return
  }

  // Block body (arrow block, function declaration, function expression):
  // prepend the if-statement at the top of the body
  if (t.isBlockStatement(path.node.body)) {
    path.node.body.body.unshift(warnIf)
  }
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

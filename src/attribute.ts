import { types as t } from '@babel/core'
import _traverse from '@babel/traverse'

// ESM/CJS interop: when bundled by Vite, the default import may be wrapped
const traverse = (typeof _traverse === 'function' ? _traverse : (_traverse as any).default) as typeof import('@babel/traverse').default

export function hasSpreadAttribute(element: t.JSXElement): boolean {
  return element.openingElement.attributes.some(attr => t.isJSXSpreadAttribute(attr))
}

export function transformAttribute(
  element: t.JSXElement,
  attrName: string,
  propsName: string,
  helperId: t.Identifier,
  scope: any,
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
    if (existingAttr.value && containsMemberAccess(existingAttr.value, propsName, attrName, scope)) {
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
      existingExpr = t.stringLiteral(value.value)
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

function containsMemberAccess(node: t.Node, objectName: string, propertyName: string, scope: any): boolean {
  let found = false
  traverse(node, {
    MemberExpression(path) {
      const n = path.node
      if (
        !n.computed
        && t.isIdentifier(n.object)
        && n.object.name === objectName
        && t.isIdentifier(n.property)
        && n.property.name === propertyName
      ) {
        found = true
        path.stop()
      }
    },
  }, scope)
  return found
}

import { types as t } from '@babel/core'

export interface RootCollection {
  domElements: t.JSXElement[]
  nonDomTags: string[]
  hasFragment: boolean
}

export function findRootJSXElements(node: any): RootCollection {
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

import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countRuntimeImports, transform } from './_helpers'

describe('export patterns do not block the transform', () => {
  it('transforms a named export function declaration', () => {
    const output = transform(
      `export function Card(props) { return <div class="card">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"card"')
    // export wrapper is preserved untouched
    expect(output).toMatch(/export\s+function\s+Card/)
  })

  it('transforms a default export named function declaration', () => {
    const output = transform(
      `export default function Card(props) { return <div class="card">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"card"')
    expect(output).toMatch(/export\s+default\s+function\s+Card/)
  })

  it('transforms an anonymous default export function declaration', () => {
    const output = transform(
      `export default function(props) { return <div class="card">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"card"')
    // anonymous default export is preserved (no name after `function`)
    expect(output).toMatch(/export\s+default\s+function/)
    expect(output).not.toMatch(/export\s+default\s+function\s+\w/)
  })

  it('transforms a const arrow with a separate `export default` statement', () => {
    const output = transform(
      `const Card = (props) => <div class="card">{props.children}</div>; export default Card`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"card"')
    // the separate export statement survives untouched
    expect(output).toMatch(/export\s+default\s+Card/)
  })

  it('transforms a const arrow with a named export via specifier', () => {
    const output = transform(
      `const Card = (props) => <div class="card">{props.children}</div>; export { Card }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"card"')
    expect(output).toMatch(/export\s*\{\s*Card\s*\}/)
  })

  it('transforms an `export const` arrow function', () => {
    const output = transform(
      `export const Card = (props) => <div class="card">{props.children}</div>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"card"')
    expect(output).toMatch(/export\s+const\s+Card/)
  })

  it('transforms a default-exported arrow expression', () => {
    const output = transform(
      `export default (props) => <div class="card">{props.children}</div>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"card"')
    expect(output).toMatch(/export\s+default/)
  })

  it('transforms a named function expression assigned to const with a separate export', () => {
    const output = transform(
      `const Card = function(props) { return <div class="card">{props.children}</div> }; export default Card`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"card"')
    expect(output).toMatch(/export\s+default\s+Card/)
  })

  it('transforms a default-exported arrow with a block body', () => {
    const output = transform(
      `export default (props) => { return <div class="card">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"card"')
    expect(output).toMatch(/export\s+default/)
  })

  it('does not transform a re-export that has no component body', () => {
    const output = transform(
      `export { default } from './Card'`,
    )
    // no component function exists, so nothing should be injected
    expect(output).not.toContain('mergeClass')
    expect(output).not.toContain('props.class')
    // the re-export survives intact (does not crash, output is non-empty)
    expect(output).toMatch(/export\s*\{\s*default\s*\}\s*from/)
  })

  it('transforms every component in a file with multiple exports', () => {
    const output = transform(
      `export function A(props) { return <div class="a" /> }; export function B(props) { return <div class="b" /> }`,
    )
    // both components get forwarded — exactly two mergeClass call sites
    expect(countMergeClassCalls(output)).toBe(2)
    expect(output).toContain('props.class')
    expect(output).toContain('"a"')
    expect(output).toContain('"b"')
    // both export wrappers are preserved
    expect(output).toMatch(/export\s+function\s+A/)
    expect(output).toMatch(/export\s+function\s+B/)
  })

  it('transforms a hoisted function declaration referenced by a separate export specifier', () => {
    const output = transform(
      `export { Card }; function Card(props) { return <div class="card">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"card"')
    // the specifier export and the function declaration both remain
    expect(output).toMatch(/export\s*\{\s*Card\s*\}/)
    expect(output).toMatch(/function\s+Card/)
  })
})

// `isTopLevelFunction` decides whether a function is "top-level" — and thus
// throws on a non-DOM root — or "nested", in which case a non-DOM root is
// silently skipped. Only `class`/`style` forwarding to DOM roots still happens
// for nested functions; the throw is what's gated by top-level status.
//
// Top-level means (in AST terms):
//   - parent is Program                                  (function decl / expr at module scope)
//   - parent is VariableDeclarator whose grandparent is a
//     VariableDeclaration whose great-grandparent is Program
//     or ExportNamedDeclaration                         (const X = (props) => ... / export const X = ...)
//   - parent is ExportNamedDeclaration or ExportDefaultDeclaration
//
// Everything else (callbacks, methods, IIFEs, functions inside blocks) is nested.

describe('top-level functions throw on non-DOM root', () => {
  it('throws for a top-level FunctionDeclaration returning a component', () => {
    const code = 'function Card(props) { return <Show/> }'
    expect(() => transform(code)).toThrow(/non-DOM/)
  })

  it('throws for a top-level arrow assigned to a const', () => {
    const code = 'const Card = (props) => <Show/>'
    expect(() => transform(code)).toThrow(/non-DOM/)
  })

  it('throws for a top-level named FunctionExpression assigned to a const', () => {
    const code = 'const Card = function(props) { return <Show/> }'
    expect(() => transform(code)).toThrow(/non-DOM/)
  })

  it('throws for an exported FunctionDeclaration', () => {
    const code = 'export function Card(props) { return <Show/> }'
    expect(() => transform(code)).toThrow(/non-DOM/)
  })

  it('throws for an exported const arrow function', () => {
    const code = 'export const Card = (props) => <Show/>'
    expect(() => transform(code)).toThrow(/non-DOM/)
  })

  it('throws for an exported default named FunctionDeclaration', () => {
    const code = 'export default function Card(props) { return <Show/> }'
    expect(() => transform(code)).toThrow(/non-DOM/)
  })

  it('throws for an exported default arrow function expression', () => {
    const code = 'export default (props) => <Show/>'
    expect(() => transform(code)).toThrow(/non-DOM/)
  })

  it('throws for an anonymous default export function, naming it "default export"', () => {
    const code = 'export default function(props) { return <Show/> }'
    const fn = () => transform(code)
    expect(fn).toThrow(/non-DOM/)
    expect(fn).toThrow(/"default export"/)
  })

  it('throws for a FunctionDeclaration later re-exported via export { Name }', () => {
    // Card is a FunctionDeclaration whose direct parent is Program; the
    // separate `export { Card }` does not change that, so it is top-level.
    const code = 'function Card(props) { return <Show/> }; export { Card }'
    expect(() => transform(code)).toThrow(/non-DOM/)
  })
})

describe('nested functions silently skip non-DOM root', () => {
  it('does not throw when a nested FunctionDeclaration returns a component', () => {
    const code = 'function App(props) { function Inner(p) { return <Show/> }; return <div>{<Inner/>}</div> }'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
  })

  it('does not throw when a nested arrow assigned inside the body returns a component', () => {
    const code = 'function App(props) { const Inner = (p) => <Show/>; return <div>{<Inner/>}</div> }'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
  })

  it('does not throw when a map callback returns a component', () => {
    const code = 'function App(props) { const items = props.x.map(i => <Show/>); return <div class="c">{items}</div> }'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
  })

  it('does not throw when a nested named FunctionExpression (handler) returns a component', () => {
    const code = 'function App(props) { const handler = function(e) { return <Show/> }; return <div class="c" onClick={handler}>{props.children}</div> }'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
  })

  it('does not throw when the component root is inside an object method', () => {
    const code = 'const obj = { render(p) { return <Show/> } }; function App(props) { return <div class="c">{obj.render(props)}</div> }'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
  })

  it('does not throw when the component root is inside a class method', () => {
    const code = 'class C { render(p) { return <Show/> } }; function App(props) { return <div class="c">{props.children}</div> }'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
  })
})

describe('mixed: top-level DOM root + nested non-DOM root', () => {
  it('forwards the top-level DOM root and silently skips the nested component root', () => {
    const code = 'function App(props) { function Inner(p) { return <Show/> }; return <div class="c">{props.children}</div> }'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
  })

  it('forwards both DOM roots when a map callback returns a DOM element', () => {
    // The map callback has an identifier param `i`, so it is treated as a
    // component-like function: its DOM root (<div class="item">) is forwarded
    // against `i.class`, while being nested means it never throws.
    const code = 'function App(props) { const items = [1,2].map(i => <div class="item">{i}</div>); return <div class="c">{items}</div> }'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('i.class')
    expect(output).toContain('"c"')
    expect(output).toContain('"item"')
  })
})

describe('edge cases', () => {
  it('does not throw for a top-level component with no props parameter', () => {
    // No props param => transformComponent bails out before the non-DOM check,
    // so a top-level function returning a component is left untouched.
    const code = 'function Card() { return <Show/> }'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(output).not.toContain('mergeClass')
  })

  it('does not throw for an IIFE returning a component (parent is CallExpression)', () => {
    // The FunctionExpression's parent is a CallExpression, which is not one of
    // the top-level parent shapes, so it is treated as nested and skipped.
    const code = '(function(props) { return <Show/> })()'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(output).not.toContain('mergeClass')
  })

  it('does not throw when a helper function lives inside an if-block', () => {
    // `helper` is a FunctionDeclaration whose parent is a BlockStatement (the
    // if-body), not Program, so it is nested and silently skipped.
    const code = 'function App(props) { if (true) { function helper(p) { return <Show/> } }; return <div class="c">{props.children}</div> }'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
  })
})

describe('export patterns and transform interaction', () => {
  it('forwards class on a named export function declaration', () => {
    const output = transform(
      `export function Card(props) { return <div class="c"/> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toMatch(/export\s+function\s+Card/)
  })

  it('forwards class on a default export named function declaration', () => {
    const output = transform(
      `export default function Card(props) { return <div class="c"/> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toMatch(/export\s+default\s+function\s+Card/)
  })

  it('forwards class on an anonymous default export function declaration', () => {
    const output = transform(
      `export default function(props) { return <div class="c"/> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toMatch(/export\s+default\s+function/)
  })

  it('forwards class on a default-exported arrow expression', () => {
    const output = transform(
      `export default (props) => <div class="c"/>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toMatch(/export\s+default/)
  })

  it('forwards class on an export const arrow function', () => {
    const output = transform(
      `export const Card = (props) => <div class="c"/>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toMatch(/export\s+const\s+Card/)
  })

  it('forwards class on a const arrow with a separate named export specifier', () => {
    const output = transform(
      `const Card = (props) => <div class="c"/>; export { Card }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toMatch(/export\s*\{\s*Card\s*\}/)
  })

  it('forwards class on a const arrow with a separate default export', () => {
    const output = transform(
      `const Card = (props) => <div class="c"/>; export default Card`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toMatch(/export\s+default\s+Card/)
  })

  it('forwards class on a function declaration with a separate named export', () => {
    const output = transform(
      `function Card(props) { return <div class="c"/> }; export { Card }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toMatch(/function\s+Card/)
    expect(output).toMatch(/export\s*\{\s*Card\s*\}/)
  })

  it('forwards class on a function declaration with a separate default export', () => {
    const output = transform(
      `function Card(props) { return <div class="c"/> }; export default Card`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toMatch(/function\s+Card/)
    expect(output).toMatch(/export\s+default\s+Card/)
  })

  it('forwards class on multiple named exports and injects a single runtime import', () => {
    const output = transform(
      `export function A(props) { return <div class="a"/> }; export function B(props) { return <div class="b"/> }`,
    )
    expect(countMergeClassCalls(output)).toBe(2)
    expect(output).toContain('props.class')
    expect(output).toContain('"a"')
    expect(output).toContain('"b"')
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toMatch(/export\s+function\s+A/)
    expect(output).toMatch(/export\s+function\s+B/)
  })

  it('forwards class on a named export and a default export in the same file', () => {
    const output = transform(
      `export function A(props) { return <div class="a"/> }; export default function B(props) { return <div class="b"/> }`,
    )
    expect(countMergeClassCalls(output)).toBe(2)
    expect(output).toContain('props.class')
    expect(output).toContain('"a"')
    expect(output).toContain('"b"')
    expect(output).toMatch(/export\s+function\s+A/)
    expect(output).toMatch(/export\s+default\s+function\s+B/)
  })

  it('forwards class on multiple declarators in a single export const statement', () => {
    const output = transform(
      `export const A = (p) => <div/>, B = (p) => <div/>`,
    )
    expect(countMergeClassCalls(output)).toBe(2)
    expect(output).toContain('p.class')
    expect(output).toMatch(/export\s+const\s+A/)
  })

  it('does not transform a named re-export without a function body', () => {
    const output = transform(
      `export { Card } from './Card'`,
    )
    expect(output).not.toContain('mergeClass')
    expect(output).not.toContain('props.class')
    expect(output).toMatch(/export\s*\{\s*Card\s*\}\s*from/)
    expect(output).toContain('./Card')
  })

  it('does not transform a wildcard re-export', () => {
    const output = transform(
      `export * from './components'`,
    )
    expect(output).not.toContain('mergeClass')
    expect(output).not.toContain('props.class')
    expect(output).toMatch(/export\s*\*\s*from/)
    expect(output).toContain('./components')
  })

  it('throws on a default export function returning a non-DOM root', () => {
    const code = `export default function Card(props) { return <Show/> }`
    expect(() => transform(code)).toThrow(/non-DOM/)
    expect(() => transform(code)).toThrow(/Card/)
    expect(() => transform(code)).toThrow(/Show/)
  })

  it('throws on a named export function returning a non-DOM root', () => {
    const code = `export function Card(props) { return <Show/> }`
    expect(() => transform(code)).toThrow(/non-DOM/)
    expect(() => transform(code)).toThrow(/Card/)
    expect(() => transform(code)).toThrow(/Show/)
  })

  it('throws on an export const arrow returning a non-DOM root', () => {
    const code = `export const Card = (props) => <Show/>`
    expect(() => transform(code)).toThrow(/non-DOM/)
    expect(() => transform(code)).toThrow(/Card/)
    expect(() => transform(code)).toThrow(/Show/)
  })

  it('forwards class on a named export with a type-annotated props parameter', () => {
    const output = transform(
      `export function Card(props: { class?: string }) { return <div class="c"/> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toMatch(/export\s+function\s+Card/)
  })

  it('forwards class on a generic default export function', () => {
    const output = transform(
      `export default function Card<T>(props: T) { return <div class="c"/> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toMatch(/export\s+default\s+function\s+Card/)
  })

  it('forwards class on two named exports while leaving a re-export untouched', () => {
    const output = transform(
      `export function Card(props) { return <div class="c"/> }; export function Badge(props) { return <div class="b"/> }; export { Util } from './util'`,
    )
    expect(countMergeClassCalls(output)).toBe(2)
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toContain('"b"')
    expect(output).toMatch(/export\s+function\s+Card/)
    expect(output).toMatch(/export\s+function\s+Badge/)
    expect(output).toMatch(/export\s*\{\s*Util\s*\}\s*from/)
    expect(output).toContain('./util')
    expect(countRuntimeImports(output)).toBe(1)
  })
})

import { describe, expect, it } from 'vitest'
import { transform } from '../blackbox/_helpers'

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

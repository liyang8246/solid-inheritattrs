import { describe, expect, it } from 'vitest'
import { transform } from '../blackbox/_helpers'

// Count mergeClass(...) call sites in the transformed output. The babel plugin
// generates a uid identifier (`_mergeClass`) via generateUidIdentifier, so
// matching the bare `mergeClass(` substring catches it regardless of the exact
// prefix. Each forwarded DOM root contributes exactly one call site.
function countMC(output: string): number {
  return (output.match(/mergeClass\s*\(/g) ?? []).length
}

// The runtime import is injected exactly once at Program.exit (via
// body.unshift) when at least one function was transformed. Counting the
// runtime specifier string catches the single injected import statement.
function countRuntimeImports(output: string): number {
  return (output.match(/@liyang8246\/solid-attr-forward\/runtime/g) ?? []).length
}

describe('files containing multiple component functions', () => {
  // The visitor walks EVERY FunctionDeclaration | FunctionExpression |
  // ArrowFunctionExpression in the file. Each is independently checked for a
  // props param + root JSX, and forwarded when eligible. The runtime import is
  // injected exactly once for the whole file, no matter how many components
  // are transformed. A top-level function with a non-DOM root throws,
  // aborting the entire transform.

  // 1. 2 function declarations, both DOM root -> 2 mergeClass, 1 import.
  it('transforms two function declarations, both with DOM roots (2 mergeClass, 1 import)', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{props.children}</div> }
function Badge(props) { return <div class="b">{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(2)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
  })

  // 2. 3 function declarations, all DOM root -> 3 mergeClass, 1 import.
  it('transforms three function declarations, all with DOM roots (3 mergeClass, 1 import)', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{props.children}</div> }
function Badge(props) { return <div class="b">{props.children}</div> }
function Tag(props) { return <div class="t">{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(3)
    expect(countRuntimeImports(output)).toBe(1)
  })

  // 3. 5 function declarations, all DOM root -> 5 mergeClass, 1 import.
  it('transforms five function declarations, all with DOM roots (5 mergeClass, 1 import)', () => {
    const output = transform(
      `function A(props) { return <div class="a">{props.children}</div> }
function B(props) { return <div class="b">{props.children}</div> }
function C(props) { return <div class="c">{props.children}</div> }
function D(props) { return <div class="d">{props.children}</div> }
function E(props) { return <div class="e">{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(5)
    expect(countRuntimeImports(output)).toBe(1)
  })

  // 4. Mix of function decl + arrow const -> both forwarded, 1 import.
  it('transforms a function declaration and an arrow const together (2 mergeClass, 1 import)', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{props.children}</div> }
const Button = (props) => <button class="b">{props.children}</button>`,
    )
    expect(countMC(output)).toBe(2)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
  })

  // 5. 2 components with different param names -> uses correct param name each.
  it('uses each component own props parameter name when forwarding', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{props.children}</div> }
function Badge(attrs) { return <span class="b">{attrs.children}</span> }`,
    )
    expect(countMC(output)).toBe(2)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('attrs.class')
  })

  // 6. Component A forwarded + Component B no props -> only A forwarded.
  it('forwards the component with props and skips the component without params', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{props.children}</div> }
function Helper() { return <div>no props</div> }`,
    )
    expect(countMC(output)).toBe(1)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
    // Helper has no params -> its root is left untouched, no merge call.
    expect(output).toContain('no props')
  })

  // 7. Component A forwarded + Component B no return -> only A forwarded.
  it('forwards the component with a return and skips the component with no return', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{props.children}</div> }
function SideEffect(props) { console.log(props) }`,
    )
    expect(countMC(output)).toBe(1)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
    // SideEffect has no return statement -> no root JSX collected -> skipped.
    expect(output).toContain('console.log(props)')
  })

  // 8. Component A DOM root + Component B non-DOM root (top-level) -> THROWS.
  it('throws when a second top-level component returns a non-DOM root', () => {
    const code = `function Card(props) { return <div class="c">{props.children}</div> }
function Bad(props) { return <Show>{props.children}</Show> }`
    expect(() => transform(code)).toThrow(/non-DOM/)
    expect(() => transform(code)).toThrow(/Bad/)
  })

  // 9. 3 arrows, all DOM root -> 3 mergeClass.
  it('transforms three arrow consts, all with DOM roots (3 mergeClass, 1 import)', () => {
    const output = transform(
      `const A = (props) => <div class="a">{props.children}</div>
const B = (props) => <div class="b">{props.children}</div>
const C = (props) => <div class="c">{props.children}</div>`,
    )
    expect(countMC(output)).toBe(3)
    expect(countRuntimeImports(output)).toBe(1)
  })

  // 10. Component + helper function (no props) -> only component forwarded.
  it('forwards only the component, not a sibling helper without params', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{props.children}</div> }
function helper() { return 42 }`,
    )
    expect(countMC(output)).toBe(1)
    expect(countRuntimeImports(output)).toBe(1)
    // The non-component helper code is preserved verbatim.
    expect(output).toContain('function helper')
    expect(output).toContain('42')
  })

  // 11. 2 components with different root tags (div, span) -> both forwarded.
  it('forwards two components with different root tags (div and span)', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{props.children}</div> }
function Tag(props) { return <span class="t">{props.children}</span> }`,
    )
    expect(countMC(output)).toBe(2)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('<div')
    expect(output).toContain('<span')
  })

  // 12. Component with nested For callback -> both forwarded (2 mergeClass).
  it('forwards a component root and its nested For render callback (2 mergeClass, 1 import)', () => {
    const output = transform(
      `function List(props) {
  return <div class="list"><For each={props.items}>{(item) => <li class="item">{item.name}</li>}</For></div>
}`,
    )
    expect(countMC(output)).toBe(2)
    expect(countRuntimeImports(output)).toBe(1)
    // The outer component uses props.class; the nested callback uses item.class.
    expect(output).toContain('props.class')
    expect(output).toContain('item.class')
  })

  // 13. Two components each with nested For -> 4 mergeClass, 1 import.
  it('forwards two components each with a nested For callback (4 mergeClass, 1 import)', () => {
    const output = transform(
      `function ListA(props) {
  return <div class="a"><For each={props.items}>{(item) => <li class="ia">{item.name}</li>}</For></div>
}
function ListB(props) {
  return <div class="b"><For each={props.items}>{(item) => <li class="ib">{item.name}</li>}</For></div>
}`,
    )
    expect(countMC(output)).toBe(4)
    expect(countRuntimeImports(output)).toBe(1)
  })

  // 14. Three components with ternary returns (2 branches each) -> 6 mergeClass.
  it('forwards both branches of a ternary for three components (6 mergeClass, 1 import)', () => {
    const output = transform(
      `function A(props) { return props.cond ? <div class="a1"/> : <div class="a2"/> }
function B(props) { return props.cond ? <div class="b1"/> : <div class="b2"/> }
function C(props) { return props.cond ? <div class="c1"/> : <div class="c2"/> }`,
    )
    expect(countMC(output)).toBe(6)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('"a1"')
    expect(output).toContain('"c2"')
  })

  // 15. Component A + non-component code (const x = 42) -> 1 mergeClass, code preserved.
  it('preserves non-component top-level code alongside a single component', () => {
    const output = transform(
      `const x = 42
function Card(props) { return <div class="c">{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(1)
    expect(countRuntimeImports(output)).toBe(1)
    // The unrelated const declaration survives untouched.
    expect(output).toContain('const x = 42')
  })

  // 16. Two components with imports preserved -> both forwarded, imports intact.
  it('preserves user imports while forwarding two components (2 mergeClass, 1 import)', () => {
    const output = transform(
      `import { createSignal } from 'solid-js'
import { mergeProps } from 'solid-js'
function Card(props) { return <div class="c">{props.children}</div> }
function Button(props) { return <button class="b">{props.children}</button> }`,
    )
    expect(countMC(output)).toBe(2)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('createSignal')
    expect(output).toContain('mergeProps')
    expect(output).toContain('solid-js')
  })

  // 17. Component with default export + named export -> both forwarded, 1 import.
  it('forwards a default-exported and a named-exported component (2 mergeClass, 1 import)', () => {
    const output = transform(
      `export default function Card(props) { return <div class="c">{props.children}</div> }
export function Button(props) { return <button class="b">{props.children}</button> }`,
    )
    expect(countMC(output)).toBe(2)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('export default')
    expect(output).toContain('export function Button')
  })

  // 18. 10 components (stress test) -> 10 mergeClass, 1 import.
  it('transforms ten component function declarations (10 mergeClass, 1 import)', () => {
    const code = Array.from(
      { length: 10 },
      (_, i) => `function Comp${i}(props) { return <div class="c${i}">{props.children}</div> }`,
    ).join('\n')
    const output = transform(code)
    expect(countMC(output)).toBe(10)
    expect(countRuntimeImports(output)).toBe(1)
  })

  // 19. Two components, one with spread (skip) + one normal -> 1 mergeClass, 1 import.
  it('skips the component with a spread root and forwards the normal one (1 mergeClass, 1 import)', () => {
    const output = transform(
      `function Card(props) { return <div {...props}>x</div> }
function Button(props) { return <button class="b">{props.children}</button> }`,
    )
    expect(countMC(output)).toBe(1)
    expect(countRuntimeImports(output)).toBe(1)
    // The spread root is left untouched (user is manually managing props).
    expect(output).toContain('{...props}')
    expect(output).toContain('props.class')
  })

  // 20. Three components, middle one throws -> entire transform throws.
  it('aborts the whole transform when the middle of three components has a non-DOM root', () => {
    const code = `function A(props) { return <div class="a">{props.children}</div> }
function B(props) { return <Show>{props.children}</Show> }
function C(props) { return <div class="c">{props.children}</div> }`
    expect(() => transform(code)).toThrow(/non-DOM/)
    expect(() => transform(code)).toThrow(/B/)
  })
})

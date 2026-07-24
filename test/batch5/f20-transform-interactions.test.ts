import { describe, expect, it } from 'vitest'
import { transform } from '../blackbox/_helpers'

function countMergeClassCalls(output: string): number {
  return (output.match(/_mergeClass\s*\(/g) ?? []).length
}

function countRuntimeImports(output: string): number {
  return (output.match(/@liyang8246\/solid-attr-forward\/runtime/g) ?? []).length
}

describe('transform interactions — multi-component, imports, mixed scenarios', () => {
  // The visitor walks EVERY FunctionDeclaration/FunctionExpression/
  // ArrowFunctionExpression in the file. Each is independently checked for a
  // props param + root JSX. The runtime import is injected exactly once at
  // Program.exit (via body.unshift, so it lands at the very top) when at least
  // one function was transformed. A top-level function with a non-DOM root
  // throws, aborting the whole transform.

  it('transforms two component function declarations, both with DOM roots', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{props.children}</div> }\nfunction Badge(props) { return <span class="b">{props.children}</span> }`,
    )
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
  })

  it('forwards the component with props and skips the component without props', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{props.children}</div> }\nfunction Logo() { return <svg /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countRuntimeImports(output)).toBe(1)
    // Card is forwarded: its class is wrapped in a merge call
    expect(output).toContain('_mergeClass')
    expect(output).toContain('props.class')
    // Logo has no props param -> left untouched, plain svg with no merge call
    expect(output).toContain('<svg />')
  })

  it('transforms three components using different props parameter names', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{props.children}</div> }\nfunction Badge(p) { return <div class="b">{p.children}</div> }\nfunction Tag(t) { return <div class="t">{t.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(3)
    expect(countRuntimeImports(output)).toBe(1)
    // each component forwards using its own param name
    expect(output).toContain('props.class')
    expect(output).toContain('p.class')
    expect(output).toContain('t.class')
  })

  it('throws when one of two top-level components has a non-DOM root', () => {
    // Bad is a top-level function with a component root (<Show/>) -> aborts
    expect(() =>
      transform(`function Card(props) { return <div/> }\nfunction Bad(props) { return <Show/> }`),
    ).toThrow(/non-DOM/)
  })

  it('preserves a named value import from solid-js alongside the runtime import', () => {
    const output = transform(
      `import { createSignal } from 'solid-js'\nfunction Card(props) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('solid-js')
    expect(output).toContain('createSignal')
    expect(countRuntimeImports(output)).toBe(1)
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('preserves a type-only import alongside the runtime import', () => {
    const output = transform(
      `import type { JSX } from 'solid-js'\nfunction Card(props) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('import type')
    expect(output).toContain('JSX')
    expect(output).toContain('solid-js')
    expect(countRuntimeImports(output)).toBe(1)
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('preserves a side-effect import alongside the runtime import', () => {
    const output = transform(
      `import './styles.css'\nfunction Card(props) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('styles.css')
    expect(countRuntimeImports(output)).toBe(1)
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('preserves a default import alongside the runtime import', () => {
    const output = transform(
      `import solid from 'solid-js'\nfunction Card(props) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('import solid from')
    expect(output).toContain('solid-js')
    expect(countRuntimeImports(output)).toBe(1)
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards both the component root and a nested map callback root', () => {
    // The map callback `i => <li>` is itself an arrow function with an
    // identifier param `i` and a DOM root <li> -> it is independently
    // forwarded using `i.class` / `i.style`.
    const output = transform(
      `function List(props) { return <ul class="list">{props.items.map(i => <li class="item">{i}</li>)}</ul> }`,
    )
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('i.class')
  })

  it('transforms a mix of function declaration and arrow function expression', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{props.children}</div> }\nconst Badge = (p) => <span class="b">{p.children}</span>`,
    )
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('p.class')
  })

  it('transforms the component but leaves trailing non-component code untouched', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{props.children}</div> }\nconst config = { theme: 'dark' }\nexport default config`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
    // non-component code is preserved verbatim
    expect(output).toContain('theme')
    expect(output).toContain('dark')
    expect(output).toContain('export default config')
  })

  it('injects the runtime import at the top of the file, before existing imports', () => {
    // Program.exit does `path.node.body.unshift(importDecl)`, so the runtime
    // import lands before any pre-existing import statements.
    const output = transform(
      `import { createSignal } from 'solid-js'\nfunction Card(props) { return <div class="c">{props.children}</div> }`,
    )
    expect(countRuntimeImports(output)).toBe(1)
    const runtimeIdx = output.indexOf('@liyang8246/solid-attr-forward/runtime')
    const solidIdx = output.indexOf('solid-js')
    expect(runtimeIdx).toBeGreaterThanOrEqual(0)
    expect(solidIdx).toBeGreaterThan(runtimeIdx)
  })
})

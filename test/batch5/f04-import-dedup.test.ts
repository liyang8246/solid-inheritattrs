import { describe, expect, it } from 'vitest'
import { transform } from '../blackbox/_helpers'

const RUNTIME_PATH = '@liyang8246/solid-attr-forward/runtime'

function countRuntimeImports(output: string): number {
  return (output.match(/@liyang8246\/solid-attr-forward\/runtime/g) ?? []).length
}

describe('import injection and deduplication', () => {
  it('does not inject runtime import when there is no component', () => {
    const output = transform(`const x = 42`)
    expect(output).not.toContain(RUNTIME_PATH)
    expect(countRuntimeImports(output)).toBe(0)
  })

  it('does not inject runtime import when component has no props parameter', () => {
    const output = transform(`function Logo() { return <svg /> }`)
    expect(countRuntimeImports(output)).toBe(0)
  })

  it('injects exactly one runtime import when a single component is transformed', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{props.children}</div> }`,
    )
    expect(countRuntimeImports(output)).toBe(1)
  })

  it('injects exactly one runtime import when multiple components are transformed', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{props.children}</div> }
function Button(props) { return <button class="b">{props.children}</button> }`,
    )
    expect(countRuntimeImports(output)).toBe(1)
  })

  it('does not add a second import when user already imports mergeClass from runtime', () => {
    const output = transform(
      `import { mergeClass } from '@liyang8246/solid-attr-forward/runtime'
function Card(props) { return <div class="c">{props.children}</div> }`,
    )
    expect(countRuntimeImports(output)).toBe(1)
  })

  it('does not add a second import when user already imports both mergeClass and mergeStyle', () => {
    const output = transform(
      `import { mergeClass, mergeStyle } from '@liyang8246/solid-attr-forward/runtime'
function Card(props) { return <div class="c" style={{ color: 'red' }}>{props.children}</div> }`,
    )
    expect(countRuntimeImports(output)).toBe(1)
  })

  it('injects the runtime import at the top of the file, before other code', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{props.children}</div> }`,
    )
    const importIdx = output.indexOf(RUNTIME_PATH)
    const componentIdx = output.indexOf('function Card')
    expect(importIdx).toBeGreaterThanOrEqual(0)
    expect(componentIdx).toBeGreaterThan(importIdx)
    expect(output.trimStart().startsWith('import')).toBe(true)
  })

  it('uses the correct runtime specifier path', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain(RUNTIME_PATH)
  })

  it('preserves user existing named imports', () => {
    const output = transform(
      `import { createSignal } from 'solid-js'
function Counter(props) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('createSignal')
    expect(output).toContain('solid-js')
    expect(countRuntimeImports(output)).toBe(1)
  })

  it('preserves side-effect imports', () => {
    const output = transform(
      `import './styles.css'
function Card(props) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('styles.css')
    expect(countRuntimeImports(output)).toBe(1)
  })

  it('preserves default imports', () => {
    const output = transform(
      `import solid from 'solid-js'
function Card(props) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('import solid from')
    expect(output).toContain('solid-js')
    expect(countRuntimeImports(output)).toBe(1)
  })

  it('preserves type-only imports', () => {
    const output = transform(
      `import type { JSX } from 'solid-js'
function Card(props) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('import type')
    expect(output).toContain('JSX')
    expect(countRuntimeImports(output)).toBe(1)
  })

  it('does not inject an import when the component has a non-DOM root (throws first)', () => {
    const code = `function Card(props) { return <Show>{props.children}</Show> }`
    expect(() => transform(code)).toThrow(/non-DOM/)
  })
})

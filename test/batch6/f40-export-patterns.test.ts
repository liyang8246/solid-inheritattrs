import { describe, expect, it } from 'vitest'
import { transform } from '../blackbox/_helpers'

function countMergeClassCalls(output: string): number {
  return (output.match(/mergeClass\s*\(/g) ?? []).length
}

function countRuntimeImports(output: string): number {
  return (output.match(/@liyang8246\/solid-attr-forward\/runtime/g) ?? []).length
}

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

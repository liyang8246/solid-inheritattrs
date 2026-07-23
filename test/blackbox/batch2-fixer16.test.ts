import { describe, expect, it } from 'vitest'
import { transform } from './_helpers'

function countMergeClassCalls(output: string): number {
  return (output.match(/mergeClass\s*\(/g) ?? []).length
}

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

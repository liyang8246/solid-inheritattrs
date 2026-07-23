import { describe, expect, it } from 'vitest'
import { transform } from './_helpers'

function countMergeClassCalls(output: string): number {
  return (output.match(/_mergeClass\s*\(/g) ?? []).length
}

describe('non-JSX return values are handled gracefully', () => {
  it('does not crash and skips forwarding when the component returns null', () => {
    const output = transform(`function Card(props) { return null }`)
    expect(typeof output).toBe('string')
    expect(output.length).toBeGreaterThan(0)
    expect(output).not.toContain('mergeClass')
    expect(output).not.toContain('mergeStyle')
  })

  it('does not crash and skips forwarding when the component returns undefined', () => {
    const output = transform(`function Card(props) { return undefined }`)
    expect(typeof output).toBe('string')
    expect(output.length).toBeGreaterThan(0)
    expect(output).not.toContain('mergeClass')
    expect(output).not.toContain('mergeStyle')
  })

  it('does not crash and skips forwarding when the component returns a string', () => {
    const output = transform(`function Card(props) { return 'hello' }`)
    expect(typeof output).toBe('string')
    expect(output).toContain('hello')
    expect(output).not.toContain('mergeClass')
    expect(output).not.toContain('mergeStyle')
  })

  it('does not crash and skips forwarding when the component returns a number', () => {
    const output = transform(`function Card(props) { return 42 }`)
    expect(typeof output).toBe('string')
    expect(output).toContain('42')
    expect(output).not.toContain('mergeClass')
    expect(output).not.toContain('mergeStyle')
  })

  it('does not crash and skips forwarding when the component returns a variable (not JSX)', () => {
    const output = transform(`function Card(props) { return props.data }`)
    expect(typeof output).toBe('string')
    expect(output).toContain('props.data')
    expect(output).not.toContain('mergeClass')
    expect(output).not.toContain('mergeStyle')
  })

  it('does not crash and skips forwarding when the component has no return statement', () => {
    const output = transform(`function Card(props) { console.log(props); }`)
    expect(typeof output).toBe('string')
    expect(output).toContain('console.log')
    expect(output).not.toContain('mergeClass')
    expect(output).not.toContain('mergeStyle')
  })

  it('forwards class on the JSX branch of a ternary whose else branch is null', () => {
    const output = transform(
      `function Card(props) { return props.cond ? <div class="x"/> : null }`,
    )
    expect(typeof output).toBe('string')
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"x"')
    // Only one JSX branch exists, so exactly one mergeClass call.
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards class on the JSX branch when null comes first in the ternary', () => {
    const output = transform(
      `function Card(props) { return props.cond ? null : <div class="x"/> }`,
    )
    expect(typeof output).toBe('string')
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"x"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards class on the JSX branch of a ternary with a string fallback', () => {
    const output = transform(
      `function Card(props) { return props.cond ? <div class="x"/> : 'fallback' }`,
    )
    expect(typeof output).toBe('string')
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"x"')
    expect(output).toContain('fallback')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('does not crash on an early-return JSX followed by a trailing null return', () => {
    const output = transform(
      `function Card(props) { if (props.cond) return <div class="x"/>; return null }`,
    )
    expect(typeof output).toBe('string')
    expect(output).toContain('props.cond')
    expect(output).toContain('"x"')
    // The plugin examines the trailing `return null` (no JSX) and does not
    // traverse into the if-block, so forwarding is skipped entirely.
    expect(output).not.toContain('mergeClass')
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('forwards class on every JSX branch of a nested ternary with a null terminal', () => {
    const output = transform(
      `function Card(props) { return props.cond ? <div class="x"/> : props.cond2 ? <span class="y"/> : null }`,
    )
    expect(typeof output).toBe('string')
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"x"')
    expect(output).toContain('"y"')
    // Two JSX branches (div + span), so exactly two mergeClass calls.
    expect(countMergeClassCalls(output)).toBe(2)
  })
})

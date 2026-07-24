import { describe, expect, it } from 'vitest'
import { transform } from '../blackbox/_helpers'

function countMergeClassCalls(output: string): number {
  return (output.match(/mergeClass\s*\(/g) ?? []).length
}

// Arrow function components come in two shapes that flow through
// `findRootJSXElements` differently:
//   - expression body  → the body node is inspected directly
//   - block body        → only top-level `return` statements are walked
// These tests cover both shapes across single elements, ternaries, logical
// expressions, async variants, default/destructured params, and multi-param
// arrows — asserting mergeClass presence, the props.class reference, and the
// correct forwarding behavior for each pattern.
describe('arrow function component patterns', () => {
  it('expression body — forwards props.class on a single div', () => {
    const output = transform(
      `const Comp = (props) => <div class="c">{props.children}</div>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('block body — forwards props.class on a single return', () => {
    const output = transform(
      `const Comp = (props) => { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('expression body — forwards props.class on both ternary branches', () => {
    const output = transform(
      `const Comp = (props) => props.x ? <div class="a"/> : <div class="b"/>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"a"')
    expect(output).toContain('"b"')
    expect(countMergeClassCalls(output)).toBe(2)
  })

  it('block body — forwards props.class on both ternary branches via return', () => {
    const output = transform(
      `const Comp = (props) => { return props.x ? <div class="a"/> : <div class="b"/> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"a"')
    expect(output).toContain('"b"')
    expect(countMergeClassCalls(output)).toBe(2)
  })

  it('expression body — forwards props.class on a logical AND root', () => {
    const output = transform(
      `const Comp = (props) => props.x && <div class="c"/>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('block body — forwards props.class on a logical AND return', () => {
    const output = transform(
      `const Comp = (props) => { return props.x && <div class="c"/> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('expression body — forwards props.class on all three nested-ternary branches', () => {
    const output = transform(
      `const Comp = (props) => props.a ? (props.b ? <div class="x"/> : <div class="y"/>) : <div class="z"/>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"x"')
    expect(output).toContain('"y"')
    expect(output).toContain('"z"')
    expect(countMergeClassCalls(output)).toBe(3)
  })

  it('block body — forwards props.class with a variable declaration before return', () => {
    const output = transform(
      `const Comp = (props) => { const x = 1; return <div class="c">{x}{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toContain('const x = 1')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('block body — forwards props.class with multiple statements before return', () => {
    const output = transform(
      `const Comp = (props) => { const a = 1; const b = 2; const sum = a + b; return <div class="c">{sum}{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toContain('const sum = a + b')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('expression body — forwards props.class on a logical OR root', () => {
    const output = transform(
      `const Comp = (props) => props.fallback || <div class="c"/>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('expression body — forwards props.class on a nullish-coalescing root', () => {
    const output = transform(
      `const Comp = (props) => props.val ?? <div class="c"/>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('block body — forwards only the last direct return (early return inside if is skipped)', () => {
    const output = transform(
      `const Comp = (props) => { if (props.cond) return <div class="early">{props.children}</div>; return <div class="main">{props.children}</div> }`,
    )
    // The early return is nested inside an IfStatement, so it is NOT a direct
    // top-level return of the block body — only the final return is forwarded.
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"main"')
    expect(output).toContain('"early"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('expression body — forwards props.class on a self-closing element', () => {
    const output = transform(
      `const Comp = (props) => <input class="c" />`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('block body — does not forward when there is no return statement', () => {
    const output = transform(
      `const Comp = (props) => { const x = 1 }`,
    )
    expect(output).not.toContain('mergeClass')
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
    expect(output).not.toContain('@liyang8246/solid-attr-forward/runtime')
  })

  it('expression body — forwards props.class when body is wrapped in parentheses', () => {
    const output = transform(
      `const Comp = (props) => (<div class="c">{props.children}</div>)`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('async arrow expression body — forwards props.class', () => {
    const output = transform(
      `const Comp = async (props) => <div class="c">{props.children}</div>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toMatch(/async/)
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('async arrow block body — forwards props.class', () => {
    const output = transform(
      `const Comp = async (props) => { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toMatch(/async/)
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('arrow with default param — forwards props.class using the param name', () => {
    const output = transform(
      `const Comp = (props = {}) => <div class="c">{props.children}</div>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toContain('props = {}')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('arrow with destructured param — does NOT forward (no props binding)', () => {
    const output = transform(
      `const Comp = ({ children }) => <div class="c">{children}</div>`,
    )
    expect(output).not.toContain('mergeClass')
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
    expect(output).not.toContain('@liyang8246/solid-attr-forward/runtime')
    // the user's own class and children survive untouched
    expect(output).toContain('"c"')
    expect(output).toContain('{children}')
  })

  it('arrow with two params — forwards props.class using the first param', () => {
    const output = transform(
      `const Comp = (props, ctx) => <div class="c">{props.children}</div>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    // the second param is preserved untouched
    expect(output).toContain('ctx')
    expect(countMergeClassCalls(output)).toBe(1)
  })
})

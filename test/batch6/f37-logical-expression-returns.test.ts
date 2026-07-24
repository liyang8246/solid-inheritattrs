import { describe, expect, it } from 'vitest'
import { transform } from '../blackbox/_helpers'

// Counts injected mergeClass(...) call sites in the transformed output.
// Each forwarded `class` attribute yields exactly one call; the runtime
// import line uses `mergeClass as _mergeClass` (no `(`) so it is excluded
// from the count, and `mergeStyle(` never matches `mergeClass(`.
function countMC(output: string): number {
  return (output.match(/mergeClass\(/g) ?? []).length
}

describe('logical expression returns (&&, ||, ??)', () => {
  // The plugin only collects JSX from the RIGHT operand of a LogicalExpression;
  // the left operand is never traversed. These tests pin that behavior.

  it('1. props.x && <div class="c"/> forwards class once', () => {
    const output = transform(
      `function C(props) { return props.x && <div class="c">{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(1)
  })

  it('2. props.x || <div class="c"/> forwards class once', () => {
    const output = transform(
      `function C(props) { return props.x || <div class="c">{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(1)
  })

  it('3. props.x ?? <div class="c"/> forwards class once', () => {
    const output = transform(
      `function C(props) { return props.x ?? <div class="c">{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(1)
  })

  it('4. chain of && collects only the rightmost <div/>', () => {
    const output = transform(
      `function C(props) { return props.a && props.b && <div class="c">{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(1)
  })

  it('5. chain of || collects only the rightmost <div/>', () => {
    const output = transform(
      `function C(props) { return props.a || props.b || <div class="c">{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(1)
  })

  it('6. mixed && then || collects only the right of ||', () => {
    const output = transform(
      `function C(props) { return props.a && props.b || <div class="c">{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(1)
  })

  it('7. chain of ?? collects only the rightmost <div/>', () => {
    const output = transform(
      `function C(props) { return props.a ?? props.b ?? <div class="c">{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(1)
  })

  it('8. && with non-boolean (truthy) left operand still forwards', () => {
    const output = transform(
      `function C(props) { return props.value && <div class="a">{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(1)
  })

  it('9. ternary whose condition is a logical expression forwards both branches', () => {
    const output = transform(
      `function C(props) { return props.cond && props.x ? <div class="a"/> : <div class="b"/> }`,
    )
    expect(countMC(output)).toBe(2)
  })

  it('10. && whose right is a parenthesized ternary forwards both branches', () => {
    const output = transform(
      `function C(props) { return props.a && (props.b ? <div class="x"/> : <div class="y"/>) }`,
    )
    expect(countMC(output)).toBe(2)
  })

  it('11. && whose right is a parenthesized <div/> forwards once', () => {
    const output = transform(
      `function C(props) { return props.a && (<div class="c">{props.children}</div>) }`,
    )
    expect(countMC(output)).toBe(1)
  })

  it('12. (a && <div/a>) || <div/b/> collects only <div/b/>', () => {
    const output = transform(
      `function C(props) { return props.a && <div class="a"/> || <div class="b"/> }`,
    )
    expect(countMC(output)).toBe(1)
  })

  it('13. && with string right operand produces no mergeClass', () => {
    const output = transform(
      `function C(props) { return props.a && 'string' }`,
    )
    expect(countMC(output)).toBe(0)
  })

  it('14. && with null right operand produces no mergeClass', () => {
    const output = transform(
      `function C(props) { return props.a && null }`,
    )
    expect(countMC(output)).toBe(0)
  })

  it('15. && with call expression right operand produces no mergeClass', () => {
    const output = transform(
      `function C(props) { return props.a && fn() }`,
    )
    expect(countMC(output)).toBe(0)
  })

  it('16. && with array literal right operand produces no mergeClass', () => {
    const output = transform(
      `function C(props) { return props.a && [1, 2, 3] }`,
    )
    expect(countMC(output)).toBe(0)
  })

  it('17. arrow with expression body and && forwards once', () => {
    const output = transform(
      `const C = (props) => props.x && <div class="c">{props.children}</div>`,
    )
    expect(countMC(output)).toBe(1)
  })

  it('18. arrow with expression body and || forwards once', () => {
    const output = transform(
      `const C = (props) => props.x || <div class="c">{props.children}</div>`,
    )
    expect(countMC(output)).toBe(1)
  })

  it('19. block-body function with && return forwards once', () => {
    const output = transform(
      `function C(props) { return props.x && <div class="c"/> }`,
    )
    expect(countMC(output)).toBe(1)
  })

  it('20. && with Fragment right operand throws on top-level component', () => {
    expect(() =>
      transform(`function C(props) { return props.x && <><span/><span/></> }`),
    ).toThrow(/Fragment/)
  })
})

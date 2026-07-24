import { describe, expect, it } from 'vitest'
import { transform } from '../blackbox/_helpers'

function countMergeClassCalls(output: string): number {
  return (output.match(/_mergeClass\s*\(/g) ?? []).length
}

function countMergeStyleCalls(output: string): number {
  return (output.match(/_mergeStyle\s*\(/g) ?? []).length
}

describe('containsMemberAccess: skip when props.class appears anywhere in value', () => {
  it('1. skips when value is exactly props.class', () => {
    const output = transform(
      `function Card(props) { return <div class={props.class} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('2. skips when value is props.class ?? "" (nullish coalescing)', () => {
    const output = transform(
      `function Card(props) { return <div class={props.class ?? ''} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('3. skips when value is props.class || "default" (logical or)', () => {
    const output = transform(
      `function Card(props) { return <div class={props.class || 'default'} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('4. skips when value is base + props.class (binary expression)', () => {
    const output = transform(
      `function Card(props) { return <div class={base + props.class} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('5. skips when props.class is in ternary consequent', () => {
    const output = transform(
      `function Card(props) { return <div class={cond ? props.class : 'x'} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('6. skips when props.class is in ternary alternate', () => {
    const output = transform(
      `function Card(props) { return <div class={cond ? 'x' : props.class} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('7. skips when props.class is in logical && expression', () => {
    const output = transform(
      `function Card(props) { return <div class={cond && props.class} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('8. skips when props.class is a call argument', () => {
    const output = transform(
      `function Card(props) { return <div class={fn(props.class)} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('9. skips when props.class is an array element', () => {
    const output = transform(
      `function Card(props) { return <div class={[props.class]} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('10. skips when props.class is an object property value', () => {
    const output = transform(
      `function Card(props) { return <div class={{ key: props.class }} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })
})

describe('containsMemberAccess: forward when props.class is NOT detected', () => {
  it('11. forwards when value is props.theme (different member name)', () => {
    const output = transform(
      `function Card(props) { return <div class={props.theme} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('12. forwards when value is props.classname (different member)', () => {
    const output = transform(
      `function Card(props) { return <div class={props.classname} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('13. forwards when value is other.class (different object name)', () => {
    const output = transform(
      `function Card(props) { return <div class={other.class} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('14. forwards when value is props["class"] (computed access)', () => {
    const output = transform(
      `function Card(props) { return <div class={props['class']} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('15. forwards when value is this.props.class (object is MemberExpression, not Identifier)', () => {
    const output = transform(
      `function Card(props) { return <div class={this.props.class} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
  })
})

describe('containsMemberAccess: deep nesting', () => {
  it('16. skips when props.class is deeply nested in ternary consequent', () => {
    const output = transform(
      `function Card(props) { return <div class={a ? b ? props.class : 'x' : 'y'} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('17. skips when props.class is inside an arrow callback argument', () => {
    const output = transform(
      `function Card(props) { return <div class={arr.map(x => x + props.class)} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('18. skips when props.class is the middle element of an array', () => {
    const output = transform(
      `function Card(props) { return <div class={[a, props.class, b]} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })
})

describe('containsMemberAccess: style attribute', () => {
  it('19. skips style when value is props.style, but class still forwarded if present', () => {
    const output = transform(
      `function Card(props) { return <div class="card" style={props.style} /> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('20. skips style when props.style is nested in ternary consequent', () => {
    const output = transform(
      `function Card(props) { return <div style={cond ? props.style : {}} /> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(0)
  })
})

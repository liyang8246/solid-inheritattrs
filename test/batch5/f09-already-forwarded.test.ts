import { describe, expect, it } from 'vitest'
import { transform } from '../blackbox/_helpers'

function countMergeClassCalls(output: string): number {
  return (output.match(/_mergeClass\s*\(/g) ?? []).length
}

function countMergeStyleCalls(output: string): number {
  return (output.match(/_mergeStyle\s*\(/g) ?? []).length
}

describe('skip: containsMemberAccess detects props.class/props.style in existing value', () => {
  it('skips class when value is exactly props.class', () => {
    const output = transform(
      `function Card(props) { return <div class={props.class} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('skips class when value is props.class ?? "" (nullish coalescing)', () => {
    const output = transform(
      `function Card(props) { return <div class={props.class ?? ''} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('skips class when value is props.class || "" (logical or)', () => {
    const output = transform(
      `function Card(props) { return <div class={props.class || ''} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('skips class when value is base + " " + props.class (binary expression)', () => {
    const output = transform(
      `function Card(props) { return <div class={base + ' ' + props.class} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('skips class when props.class is in ternary consequent', () => {
    const output = transform(
      `function Card(props) { return <div class={cond ? props.class : 'default'} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('skips class when props.class is in ternary alternate', () => {
    const output = transform(
      `function Card(props) { return <div class={cond ? 'default' : props.class} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('skips class when props.class is in logical && expression', () => {
    const output = transform(
      `function Card(props) { return <div class={cond && props.class} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('skips class when props.class is a call argument', () => {
    const output = transform(
      `function Card(props) { return <div class={fn(props.class)} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('skips class when props.class is an array element', () => {
    const output = transform(
      `function Card(props) { return <div class={[props.class]} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('skips style when value is exactly props.style', () => {
    const output = transform(
      `function Card(props) { return <div style={props.style} /> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(0)
  })
})

describe('forward: containsMemberAccess does not match', () => {
  it('forwards class when value is props.theme (different member name)', () => {
    const output = transform(
      `function Card(props) { return <div class={props.theme} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards class when value is props.classname (different member)', () => {
    const output = transform(
      `function Card(props) { return <div class={props.classname} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards class when value is other.class (different object name)', () => {
    const output = transform(
      `function Card(props) { return <div class={other.class} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards class when value is props["class"] (computed access)', () => {
    const output = transform(
      `function Card(props) { return <div class={props['class']} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards class when value is this.props.class (nested member, object not Identifier "props")', () => {
    const output = transform(
      `function Card(props) { return <div class={this.props.class} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
  })
})

describe('mixed: per-attribute skip and forward', () => {
  it('skips class (props.class) but forwards style (no props.style reference)', () => {
    const output = transform(
      `function Card(props) { return <div class={props.class} style={{ color: 'red' }} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards class (string literal) but skips style (props.style)', () => {
    const output = transform(
      `function Card(props) { return <div class="card" style={props.style} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(0)
  })
})

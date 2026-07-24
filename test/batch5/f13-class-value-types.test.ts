import { describe, expect, it } from 'vitest'
import { transform } from '../blackbox/_helpers'

// The plugin does NOT inspect or validate the type of an existing `class`
// attribute's expression — it just wraps whatever is there in
// `_mergeClass(existing, props.class)`. This file exercises every plausible
// expression type a user might put in `class={...}` to confirm the value is
// forwarded verbatim and never accidentally skipped.

describe('class attribute value types', () => {
  it('forwards an array class expression', () => {
    const output = transform(
      `function Card(props) { return <div class={['a', 'b']}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    // array contents preserved
    expect(output).toContain('\'a\'')
    expect(output).toContain('\'b\'')
  })

  it('forwards an object (classList form) class expression', () => {
    const output = transform(
      `function Card(props) { return <div class={{ active: true }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    // object key preserved
    expect(output).toContain('active')
    expect(output).toContain('true')
  })

  it('forwards a number class expression', () => {
    const output = transform(
      `function Card(props) { return <div class={0}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(0, props.class)')
  })

  it('forwards a boolean false class expression', () => {
    const output = transform(
      `function Card(props) { return <div class={false}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(false, props.class)')
  })

  it('forwards a null class expression', () => {
    const output = transform(
      `function Card(props) { return <div class={null}>{props.children}</div> }`,
    )
    // match the mergeClass call specifically (null also appears in mergeStyle(null, ...))
    expect(output).toContain('_mergeClass(null, props.class)')
  })

  it('forwards an undefined class expression', () => {
    const output = transform(
      `function Card(props) { return <div class={undefined}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(undefined, props.class)')
  })

  it('forwards a NaN class expression', () => {
    const output = transform(
      `function Card(props) { return <div class={NaN}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(NaN, props.class)')
  })

  it('forwards a nullish coalescing class expression and does NOT skip it', () => {
    // props.cls is NOT props.class, so the "already forwarded" guard must not
    // trip — the expression should still be wrapped.
    const output = transform(
      `function Card(props) { return <div class={props.cls ?? 'default'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('props.cls')
    expect(output).toContain('\'default\'')
    // confirm it was actually wrapped (not left as a bare expression)
    expect(output).toMatch(/_mergeClass\(props\.cls/)
  })

  it('forwards an optional chaining class expression', () => {
    const output = transform(
      `function Card(props) { return <div class={props.data?.cls}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('props.data')
    expect(output).toMatch(/_mergeClass\(props\.data/)
  })

  it('forwards a new expression class value', () => {
    const output = transform(
      `function Card(props) { return <div class={new ClassName()}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(new ClassName(), props.class)')
  })

  it('forwards an arrow function class value', () => {
    const output = transform(
      `function Card(props) { return <div class={() => 'dyn'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('\'dyn\'')
    expect(output).toMatch(/_mergeClass\(\(\) =>/)
  })

  it('forwards a regular expression class value', () => {
    const output = transform(
      `function Card(props) { return <div class={/pattern/}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(/pattern/, props.class)')
  })

  it('forwards a BigInt class value', () => {
    const output = transform(
      `function Card(props) { return <div class={0n}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(0n, props.class)')
  })
})

import { describe, expect, it } from 'vitest'
import { transform } from './_helpers'

describe('boolean and empty class/style edge cases', () => {
  it('forwards props.class when class is a boolean attribute (<div class>)', () => {
    const output = transform(
      `function Card(props) { return <div class>{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
  })

  it('forwards props.class and preserves empty string class (class="")', () => {
    const output = transform(
      `function Card(props) { return <div class="">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('""')
  })

  it('forwards props.style when style is an empty object (style={})', () => {
    const output = transform(
      `function Card(props) { return <div style={{}}>{props.children}</div> }`,
    )
    expect(output).toContain('mergeStyle')
    expect(output).toContain('props.style')
    expect(output).toContain('{}')
  })

  it('forwards props.style and preserves empty string style (style="")', () => {
    const output = transform(
      `function Card(props) { return <div style="">{props.children}</div> }`,
    )
    expect(output).toContain('mergeStyle')
    expect(output).toContain('props.style')
    expect(output).toContain('""')
  })

  it('forwards props.class and preserves whitespace-only class (class="   ")', () => {
    const output = transform(
      `function Card(props) { return <div class="   ">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"   "')
  })

  it('forwards props.style when style is explicitly null (style={null})', () => {
    const output = transform(
      `function Card(props) { return <div style={null}>{props.children}</div> }`,
    )
    expect(output).toContain('mergeStyle')
    expect(output).toContain('props.style')
    expect(output).toContain('null')
  })

  it('forwards props.class when class is explicitly undefined (class={undefined})', () => {
    const output = transform(
      `function Card(props) { return <div class={undefined}>{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('undefined')
  })

  it('forwards both props.class and props.style with boolean class and empty style together', () => {
    const output = transform(
      `function Card(props) { return <div class style={{}}>{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('mergeStyle')
    expect(output).toContain('props.style')
    expect(output).toContain('@liyang8246/solid-attr-forward/runtime')
  })
})

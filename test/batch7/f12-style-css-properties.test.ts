import { describe, expect, it } from 'vitest'
import { countMergeStyleCalls, transform } from '../_helpers'

// f12: style attribute with CSSProperties object forms.
// Each CSSProperties object passed to style must be wrapped by _mergeStyle
// and props.style forwarded as the incoming (second) argument. The original
// object expression is preserved verbatim inside the merge call.

describe('f12: mergeStyle wraps CSSProperties objects and forwards props.style', () => {
  it('wraps style={{ color: "red" }} and forwards props.style (1 mergeStyle call)', () => {
    const output = transform(
      `function Card(props) { return <div style={{ color: 'red' }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('wraps style={{ color: "red", fontSize: "14px" }} and forwards props.style (1 mergeStyle call)', () => {
    const output = transform(
      `function Card(props) { return <div style={{ color: 'red', fontSize: '14px' }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('wraps style={{ ...base, color: "blue" }} and forwards props.style (1 mergeStyle call)', () => {
    const output = transform(
      `function Card(props) { return <div style={{ ...base, color: 'blue' }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('wraps style={{ ["--custom"]: "val" }} and forwards props.style (1 mergeStyle call)', () => {
    const output = transform(
      `function Card(props) { return <div style={{ ['--custom']: 'val' }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('wraps style={{ color: theme.color }} and forwards props.style (1 mergeStyle call)', () => {
    const output = transform(
      `function Card(props) { return <div style={{ color: theme.color }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('wraps style={{ opacity: 0.5 }} and forwards props.style (1 mergeStyle call)', () => {
    const output = transform(
      `function Card(props) { return <div style={{ opacity: 0.5 }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('wraps style={{ transform: "rotate(45deg)" }} and forwards props.style (1 mergeStyle call)', () => {
    const output = transform(
      `function Card(props) { return <div style={{ transform: 'rotate(45deg)' }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('wraps style={{ padding: 0 }} and forwards props.style (1 mergeStyle call)', () => {
    const output = transform(
      `function Card(props) { return <div style={{ padding: 0 }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('wraps style={{ margin: "auto" }} and forwards props.style (1 mergeStyle call)', () => {
    const output = transform(
      `function Card(props) { return <div style={{ margin: 'auto' }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it(`wraps style={{ background: \`url(\${img})\` }} and forwards props.style (1 mergeStyle call)`, () => {
    const output = transform(
      `function Card(props) { return <div style={{ background: \`url(\${img})\` }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('wraps style={{ display: cond ? "block" : "none" }} and forwards props.style (1 mergeStyle call)', () => {
    const output = transform(
      `function Card(props) { return <div style={{ display: cond ? 'block' : 'none' }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it(`wraps style={{ width: \`\${w}px\` }} and forwards props.style (1 mergeStyle call)`, () => {
    const output = transform(
      `function Card(props) { return <div style={{ width: \`\${w}px\` }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('wraps style={{ height: h() }} and forwards props.style (1 mergeStyle call)', () => {
    const output = transform(
      `function Card(props) { return <div style={{ height: h() }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('wraps style={{ border: undefined }} and forwards props.style (1 mergeStyle call)', () => {
    const output = transform(
      `function Card(props) { return <div style={{ border: undefined }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('wraps style={{ position: "absolute", top: 0, left: 0 }} and forwards props.style (1 mergeStyle call)', () => {
    const output = transform(
      `function Card(props) { return <div style={{ position: 'absolute', top: 0, left: 0 }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('wraps style={{ zIndex: 10 }} and forwards props.style (1 mergeStyle call)', () => {
    const output = transform(
      `function Card(props) { return <div style={{ zIndex: 10 }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('f12: CSSProperties object content is preserved verbatim inside mergeStyle', () => {
  it('preserves color: "red" inside the mergeStyle call', () => {
    const output = transform(
      `function Card(props) { return <div style={{ color: 'red' }}>{props.children}</div> }`,
    )
    expect(output).toContain('color')
    expect(output).toContain('red')
  })

  it('preserves color: "red" and fontSize: "14px" inside the mergeStyle call', () => {
    const output = transform(
      `function Card(props) { return <div style={{ color: 'red', fontSize: '14px' }}>{props.children}</div> }`,
    )
    expect(output).toContain('color')
    expect(output).toContain('red')
    expect(output).toContain('fontSize')
    expect(output).toContain('14px')
  })

  it('preserves ...base spread and color: "blue" inside the mergeStyle call', () => {
    const output = transform(
      `function Card(props) { return <div style={{ ...base, color: 'blue' }}>{props.children}</div> }`,
    )
    expect(output).toContain('...base')
    expect(output).toContain('color')
    expect(output).toContain('blue')
  })

  it('preserves ["--custom"]: "val" computed key inside the mergeStyle call', () => {
    const output = transform(
      `function Card(props) { return <div style={{ ['--custom']: 'val' }}>{props.children}</div> }`,
    )
    expect(output).toContain('--custom')
    expect(output).toContain('val')
  })

  it('preserves color: theme.color member expression inside the mergeStyle call', () => {
    const output = transform(
      `function Card(props) { return <div style={{ color: theme.color }}>{props.children}</div> }`,
    )
    expect(output).toContain('color')
    expect(output).toContain('theme.color')
  })

  it('preserves opacity: 0.5 numeric literal inside the mergeStyle call', () => {
    const output = transform(
      `function Card(props) { return <div style={{ opacity: 0.5 }}>{props.children}</div> }`,
    )
    expect(output).toContain('opacity')
    expect(output).toContain('0.5')
  })

  it('preserves transform: "rotate(45deg)" inside the mergeStyle call', () => {
    const output = transform(
      `function Card(props) { return <div style={{ transform: 'rotate(45deg)' }}>{props.children}</div> }`,
    )
    expect(output).toContain('transform')
    expect(output).toContain('rotate(45deg)')
  })

  it('preserves padding: 0 numeric literal inside the mergeStyle call', () => {
    const output = transform(
      `function Card(props) { return <div style={{ padding: 0 }}>{props.children}</div> }`,
    )
    expect(output).toContain('padding: 0')
  })

  it('preserves margin: "auto" inside the mergeStyle call', () => {
    const output = transform(
      `function Card(props) { return <div style={{ margin: 'auto' }}>{props.children}</div> }`,
    )
    expect(output).toContain('margin')
    expect(output).toContain('auto')
  })

  it(`preserves background: \`url(\${img})\` template literal inside the mergeStyle call`, () => {
    const output = transform(
      `function Card(props) { return <div style={{ background: \`url(\${img})\` }}>{props.children}</div> }`,
    )
    expect(output).toContain('background')
    expect(output).toContain('url(')
    expect(output).toContain(`\${img}`)
  })

  it('preserves display: cond ? "block" : "none" ternary inside the mergeStyle call', () => {
    const output = transform(
      `function Card(props) { return <div style={{ display: cond ? 'block' : 'none' }}>{props.children}</div> }`,
    )
    expect(output).toContain('display')
    expect(output).toContain('cond')
    expect(output).toContain('block')
    expect(output).toContain('none')
  })

  it(`preserves width: \`\${w}px\` template literal inside the mergeStyle call`, () => {
    const output = transform(
      `function Card(props) { return <div style={{ width: \`\${w}px\` }}>{props.children}</div> }`,
    )
    expect(output).toContain('width')
    expect(output).toContain(`\${w}`)
    expect(output).toContain('px')
  })

  it('preserves height: h() call expression inside the mergeStyle call', () => {
    const output = transform(
      `function Card(props) { return <div style={{ height: h() }}>{props.children}</div> }`,
    )
    expect(output).toContain('height')
    expect(output).toContain('h()')
  })

  it('preserves border: undefined inside the mergeStyle call', () => {
    const output = transform(
      `function Card(props) { return <div style={{ border: undefined }}>{props.children}</div> }`,
    )
    expect(output).toContain('border')
    expect(output).toContain('undefined')
  })

  it('preserves position: "absolute", top: 0, left: 0 inside the mergeStyle call', () => {
    const output = transform(
      `function Card(props) { return <div style={{ position: 'absolute', top: 0, left: 0 }}>{props.children}</div> }`,
    )
    expect(output).toContain('position')
    expect(output).toContain('absolute')
    expect(output).toContain('top')
    expect(output).toContain('left')
  })

  it('preserves zIndex: 10 numeric literal inside the mergeStyle call', () => {
    const output = transform(
      `function Card(props) { return <div style={{ zIndex: 10 }}>{props.children}</div> }`,
    )
    expect(output).toContain('zIndex')
    expect(output).toContain('10')
  })
})

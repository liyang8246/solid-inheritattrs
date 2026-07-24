import { describe, expect, it } from 'vitest'
import { countMergeStyleCalls, transform } from '../_helpers'

// Exercises the style attribute when its value is a plain JSX string literal
// (style="..."). For every case the plugin must:
//   1. wrap the original string in a single _mergeStyle(<original>, props.style) call,
//   2. forward props.style as the incoming (second) argument,
//   3. preserve the original CSS text verbatim inside the merge call.
// The string literal is never inspected for props.style member access, so even
// strings that mention "props.style" or "var(--x)" are forwarded untouched.

describe('f13: style attribute with string values', () => {
  it('forwards a single property with a space (style="color: red")', () => {
    const output = transform(
      `function Card(props) { return <div style="color: red">{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('"color: red"')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a single property without a space (style="color:red")', () => {
    const output = transform(
      `function Card(props) { return <div style="color:red">{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('"color:red"')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards multiple properties without spaces (style="color:red;font-size:14px")', () => {
    const output = transform(
      `function Card(props) { return <div style="color:red;font-size:14px">{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('"color:red;font-size:14px"')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards multiple properties with spaces (style="margin: 0; padding: 0")', () => {
    const output = transform(
      `function Card(props) { return <div style="margin: 0; padding: 0">{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('"margin: 0; padding: 0"')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards an empty string (style="")', () => {
    const output = transform(
      `function Card(props) { return <div style="">{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('""')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a flexbox value (style="display: flex")', () => {
    const output = transform(
      `function Card(props) { return <div style="display: flex">{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('"display: flex"')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a url() value (style="background: url(x.png)")', () => {
    const output = transform(
      `function Card(props) { return <div style="background: url(x.png)">{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('"background: url(x.png)"')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a transform with a comma (style="transform: translate(10px, 20px)")', () => {
    const output = transform(
      `function Card(props) { return <div style="transform: translate(10px, 20px)">{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('"transform: translate(10px, 20px)"')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('preserves a newline inside a multi-line style string', () => {
    const output = transform(
      `function Card(props) {\n  return <div style="color: red;\n    background: blue">{props.children}</div>\n  }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('color: red')
    expect(output).toContain('background: blue')
    // the embedded newline is preserved as a \n escape sequence in the output literal
    expect(output).toContain('\\n')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('preserves a leading newline in a multi-line style string', () => {
    const output = transform(
      `function Card(props) {\n  return <div style="\\n    color: red;\\n    background: blue;\\n  ">{props.children}</div>\n  }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('color: red')
    expect(output).toContain('background: blue')
    expect(output).toContain('\\n')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('preserves a trailing semicolon and newline in a multi-line style string', () => {
    const output = transform(
      `function Card(props) {\n  return <div style="color: red;\\n  ">{props.children}</div>\n  }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('color: red')
    expect(output).toContain('\\n')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a CSS custom property declared in a string (style="--my-var: 10px")', () => {
    const output = transform(
      `function Card(props) { return <div style="--my-var: 10px">{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('"--my-var: 10px"')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a string mixing a CSS custom property with var() (style="--color: red; color: var(--color)")', () => {
    const output = transform(
      `function Card(props) { return <div style="--color: red; color: var(--color)">{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('"--color: red; color: var(--color)"')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a single !important flag (style="color: red !important")', () => {
    const output = transform(
      `function Card(props) { return <div style="color: red !important">{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('"color: red !important"')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards multiple !important flags (style="color: red !important; background: blue !important")', () => {
    const output = transform(
      `function Card(props) { return <div style="color: red !important; background: blue !important">{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('"color: red !important; background: blue !important"')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards multiple comma-separated shadow values (style="box-shadow: 1px 1px red, 2px 2px blue")', () => {
    const output = transform(
      `function Card(props) { return <div style="box-shadow: 1px 1px red, 2px 2px blue">{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('"box-shadow: 1px 1px red, 2px 2px blue"')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards multiple comma-separated transition values in a string (style="transition: color 0.3s, background 0.5s")', () => {
    const output = transform(
      `function Card(props) { return <div style="transition: color 0.3s, background 0.5s">{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('"transition: color 0.3s, background 0.5s"')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a single webkit vendor prefix (style="-webkit-transform: rotate(5deg)")', () => {
    const output = transform(
      `function Card(props) { return <div style="-webkit-transform: rotate(5deg)">{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('"-webkit-transform: rotate(5deg)"')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards multiple vendor prefixes (style="-webkit-appearance: none; -moz-appearance: none")', () => {
    const output = transform(
      `function Card(props) { return <div style="-webkit-appearance: none; -moz-appearance: none">{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('"-webkit-appearance: none; -moz-appearance: none"')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a linear-gradient (style="background: linear-gradient(to right, red, blue)")', () => {
    const output = transform(
      `function Card(props) { return <div style="background: linear-gradient(to right, red, blue)">{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('"background: linear-gradient(to right, red, blue)"')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a radial-gradient (style="background: radial-gradient(circle, red, blue)")', () => {
    const output = transform(
      `function Card(props) { return <div style="background: radial-gradient(circle, red, blue)">{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('"background: radial-gradient(circle, red, blue)"')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a repeating-linear-gradient (style="background: repeating-linear-gradient(45deg, red, blue 10px)")', () => {
    const output = transform(
      `function Card(props) { return <div style="background: repeating-linear-gradient(45deg, red, blue 10px)">{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('"background: repeating-linear-gradient(45deg, red, blue 10px)"')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards an animation shorthand (style="animation: spin 2s linear infinite")', () => {
    const output = transform(
      `function Card(props) { return <div style="animation: spin 2s linear infinite">{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('"animation: spin 2s linear infinite"')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards animation longhand properties (style="animation-name: fadeIn; animation-duration: 1s")', () => {
    const output = transform(
      `function Card(props) { return <div style="animation-name: fadeIn; animation-duration: 1s">{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('"animation-name: fadeIn; animation-duration: 1s"')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a transition shorthand (style="transition: all 0.3s ease")', () => {
    const output = transform(
      `function Card(props) { return <div style="transition: all 0.3s ease">{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('"transition: all 0.3s ease"')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a multi-property transition (style="transition: transform 0.2s, opacity 0.4s")', () => {
    const output = transform(
      `function Card(props) { return <div style="transition: transform 0.2s, opacity 0.4s">{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('"transition: transform 0.2s, opacity 0.4s"')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a calc() width (style="width: calc(100% - 20px)")', () => {
    const output = transform(
      `function Card(props) { return <div style="width: calc(100% - 20px)">{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('"width: calc(100% - 20px)"')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a calc() with viewport units (style="height: calc(50vh - 10px)")', () => {
    const output = transform(
      `function Card(props) { return <div style="height: calc(50vh - 10px)">{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('"height: calc(50vh - 10px)"')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a calc() with addition (style="margin: calc(10px + 5%)")', () => {
    const output = transform(
      `function Card(props) { return <div style="margin: calc(10px + 5%)">{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('"margin: calc(10px + 5%)"')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards an rgba color (style="color: rgba(255, 0, 0, 0.5)")', () => {
    const output = transform(
      `function Card(props) { return <div style="color: rgba(255, 0, 0, 0.5)">{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('"color: rgba(255, 0, 0, 0.5)"')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a grid template (style="grid-template-columns: 1fr 1fr 1fr")', () => {
    const output = transform(
      `function Card(props) { return <div style="grid-template-columns: 1fr 1fr 1fr">{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('"grid-template-columns: 1fr 1fr 1fr"')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a clip-path polygon (style="clip-path: polygon(0 0, 100% 0, 100% 100%)")', () => {
    const output = transform(
      `function Card(props) { return <div style="clip-path: polygon(0 0, 100% 0, 100% 100%)">{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('"clip-path: polygon(0 0, 100% 0, 100% 100%)"')
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

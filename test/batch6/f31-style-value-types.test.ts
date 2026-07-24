import { describe, expect, it } from 'vitest'
import { transform } from '../blackbox/_helpers'

function countMergeStyleCalls(output: string): number {
  return (output.match(/_mergeStyle\s*\(/g) ?? []).length
}

// Exercises every style-attribute value shape the plugin's transformAttribute
// must unwrap and pass as the first arg to _mergeStyle(existing, props.style).
// For each shape we assert three things: a _mergeStyle( call was emitted,
// props.style is referenced as the incoming value, and the original expression
// is preserved verbatim inside the merge call. The final case pins the skip
// rule: when the existing value already IS props.style, no merge call is
// emitted at all.

describe('style attribute value types', () => {
  it('forwards a string literal style (style="color:red")', () => {
    const output = transform(
      `function Card(props) { return <div style="color:red">{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('"color:red"')
  })

  it('forwards an object expression style (style={{ color: "red" }})', () => {
    const output = transform(
      `function Card(props) { return <div style={{ color: "red" }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('color')
    expect(output).toContain('"red"')
  })

  it('forwards an empty object style (style={{}})', () => {
    const output = transform(
      `function Card(props) { return <div style={{}}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('{}')
  })

  it('forwards an empty string style (style="")', () => {
    const output = transform(
      `function Card(props) { return <div style="">{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('""')
  })

  it('forwards a boolean style attribute (<div style>) as true', () => {
    const output = transform(
      `function Card(props) { return <div style>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('true')
  })

  it('forwards an explicit null style (style={null})', () => {
    const output = transform(
      `function Card(props) { return <div style={null}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('null')
  })

  it('forwards an explicit undefined style (style={undefined})', () => {
    const output = transform(
      `function Card(props) { return <div style={undefined}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('undefined')
  })

  it('forwards a bare identifier style (style={myStyle})', () => {
    const output = transform(
      `function Card(props) { return <div style={myStyle}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('myStyle')
  })

  it('forwards a different props member (style={props.themeStyle})', () => {
    const output = transform(
      `function Card(props) { return <div style={props.themeStyle}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('props.themeStyle')
  })

  it('forwards a ternary style (style={dark ? "color:white" : "color:black"})', () => {
    const output = transform(
      `function Card(props) { return <div style={dark ? "color:white" : "color:black"}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('dark')
    expect(output).toContain('"color:white"')
    expect(output).toContain('"color:black"')
  })

  it('forwards a logical AND style (style={cond && { color: "red" }})', () => {
    const output = transform(
      `function Card(props) { return <div style={cond && { color: "red" }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('cond')
    expect(output).toContain('"red"')
  })

  it('forwards a template literal style with interpolation', () => {
    const output = transform(
      `function Card(props) { return <div style={\`color: \${c}\`}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('`color: ')
    expect(output).toContain(`\${c}`)
  })

  it('forwards an array style (style={["color:red", "background:blue"]})', () => {
    const output = transform(
      `function Card(props) { return <div style={["color:red", "background:blue"]}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('"color:red"')
    expect(output).toContain('"background:blue"')
  })

  it('forwards a function call style (style={getStyle()})', () => {
    const output = transform(
      `function Card(props) { return <div style={getStyle()}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('getStyle()')
  })

  it('forwards a new expression style (style={new CSSStyle()})', () => {
    const output = transform(
      `function Card(props) { return <div style={new CSSStyle()}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('new CSSStyle()')
  })

  it('forwards a spread object style (style={{ ...base, color: "red" }})', () => {
    const output = transform(
      `function Card(props) { return <div style={{ ...base, color: "red" }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('...base')
    expect(output).toContain('"red"')
  })

  it('forwards a computed key style (style={{ ["margin" + "Top"]: "10px" }})', () => {
    const output = transform(
      `function Card(props) { return <div style={{ ["margin" + "Top"]: "10px" }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('"margin" + "Top"')
    expect(output).toContain('"10px"')
  })

  it('forwards a CSS custom property style (style={{ "--var": "red" }})', () => {
    const output = transform(
      `function Card(props) { return <div style={{ "--var": "red" }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('"--var"')
    expect(output).toContain('"red"')
  })

  it('forwards a multi-property object style (style={{ color: "red", background: "blue", fontSize: "14px" }})', () => {
    const output = transform(
      `function Card(props) { return <div style={{ color: "red", background: "blue", fontSize: "14px" }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('color')
    expect(output).toContain('background')
    expect(output).toContain('fontSize')
    expect(output).toContain('"14px"')
  })

  it('skips forwarding when style is already props.style (0 mergeStyle calls)', () => {
    const output = transform(
      `function Card(props) { return <div style={props.style}>{props.children}</div> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).toContain('props.style')
  })
})

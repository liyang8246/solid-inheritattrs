import { describe, expect, it } from 'vitest'
import { countMergeStyleCalls, transform } from './_helpers'

describe('f14: style attribute with CSS custom properties and complex value forms', () => {
  it('forwards style containing a single CSS custom property', () => {
    const output = transform(
      `function Card(props) { return <div style={{ '--color': 'red' }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('--color')
    expect(output).toContain('red')
  })

  it('forwards style mixing a CSS custom property with a regular property', () => {
    const output = transform(
      `function Card(props) { return <div style={{ '--my-var': props.val, color: 'blue' }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('--my-var')
    expect(output).toContain('blue')
    // props.val is NOT props.style, so forwarding is not skipped
    expect(output).toContain('props.val')
  })

  it('forwards style with multiple CSS custom properties', () => {
    const output = transform(
      `function Card(props) { return <div style={{ '--w': '100px', '--h': '200px' }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('--w')
    expect(output).toContain('--h')
    expect(output).toContain('100px')
    expect(output).toContain('200px')
  })

  it('forwards a long string style literal, preserving it verbatim', () => {
    const output = transform(
      `function Card(props) { return <div style="color:red;background:blue;font-size:14px">{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('color:red;background:blue;font-size:14px')
  })

  it('forwards style whose object uses a computed key', () => {
    const output = transform(
      `function Card(props) { return <div style={{ ['margin' + 'Top']: '10px' }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('margin')
    expect(output).toContain('Top')
    expect(output).toContain('10px')
  })

  it('forwards style when the value is a non-style member expression on props', () => {
    const output = transform(
      `function Card(props) { return <div style={props.themeStyle}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    // props.themeStyle is not props.style, so it must be passed as the base arg
    expect(output).toContain('props.themeStyle')
  })

  it('forwards style whose object values are numeric', () => {
    const output = transform(
      `function Card(props) { return <div style={{ width: 100, height: 200 }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('width')
    expect(output).toContain('100')
    expect(output).toContain('200')
  })

  it('forwards style containing a nested object (invalid CSS but valid JS)', () => {
    const output = transform(
      `function Card(props) { return <div style={{ nested: { a: 1 } }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('nested')
    expect(output).toContain('a: 1')
  })

  it('forwards style whose value is a ternary expression', () => {
    const output = transform(
      `function Card(props) { return <div style={props.dark ? 'color:white' : 'color:black'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('color:white')
    expect(output).toContain('color:black')
    // props.dark is not props.style, so forwarding is not skipped
    expect(output).toContain('props.dark')
  })

  it('forwards style whose object uses a spread element', () => {
    const output = transform(
      `function Card(props) { return <div style={{ ...baseStyle, color: 'red' }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('baseStyle')
    expect(output).toContain('red')
  })

  it('forwards both class and style when style contains CSS custom properties', () => {
    const output = transform(
      `function Card(props) { return <div class="card" style={{ '--gap': '10px', display: 'flex' }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('--gap')
    expect(output).toContain('flex')
  })

  it('forwards style when it is an empty object literal', () => {
    const output = transform(
      `function Card(props) { return <div style={{}}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('{}')
  })

  it('skips style forwarding when style already references props.style, but still forwards class', () => {
    const output = transform(
      `function Card(props) { return <div class="card" style={props.style}>{props.children}</div> }`,
    )
    // style already references props.style -> no merge call injected
    expect(output).not.toContain('_mergeStyle(')
    // user's own style={props.style} is preserved untouched
    expect(output).toContain('style={props.style}')
    // class is still forwarded
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
  })
})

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

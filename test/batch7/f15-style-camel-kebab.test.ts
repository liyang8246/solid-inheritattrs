import { describe, expect, it } from 'vitest'
import { countMergeStyleCalls, transform } from '../_helpers'

// Every case below carries a single `style` attribute on the root DOM element
// whose value exercises a different CSS property *naming* shape: camelCase
// identifiers, kebab-case (inside string styles and as quoted object keys),
// vendor-prefixed names, shorthand vs longhand, and mixes of these. The plugin
// must wrap the existing style expression in exactly one _mergeStyle(...,
// props.style) call — preserving every property name verbatim — and reference
// props.style as the incoming value. (class is auto-forwarded too, but these
// tests focus exclusively on style naming.)

describe('camelCase CSS properties (object form)', () => {
  it('forwards style with camelCase fontSize', () => {
    const output = transform(
      `function Card(props) { return <div style={{ fontSize: '14px' }}>{props.children}</div> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.style')
    expect(output).toContain('fontSize')
    expect(output).toContain('14px')
  })

  it('forwards style with camelCase backgroundColor', () => {
    const output = transform(
      `function Card(props) { return <div style={{ backgroundColor: 'blue' }}>{props.children}</div> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.style')
    expect(output).toContain('backgroundColor')
    expect(output).toContain('blue')
  })

  it('forwards style with camelCase marginTop', () => {
    const output = transform(
      `function Card(props) { return <div style={{ marginTop: '10px' }}>{props.children}</div> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.style')
    expect(output).toContain('marginTop')
    expect(output).toContain('10px')
  })

  it('forwards style with camelCase paddingLeft', () => {
    const output = transform(
      `function Card(props) { return <div style={{ paddingLeft: '8px' }}>{props.children}</div> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.style')
    expect(output).toContain('paddingLeft')
    expect(output).toContain('8px')
  })

  it('forwards style with camelCase borderRadius', () => {
    const output = transform(
      `function Card(props) { return <div style={{ borderRadius: '4px' }}>{props.children}</div> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.style')
    expect(output).toContain('borderRadius')
    expect(output).toContain('4px')
  })

  it('forwards style with camelCase boxShadow', () => {
    const output = transform(
      `function Card(props) { return <div style={{ boxShadow: '0 2px 4px black' }}>{props.children}</div> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.style')
    expect(output).toContain('boxShadow')
    expect(output).toContain('2px')
  })

  it('forwards style with camelCase zIndex (numeric value)', () => {
    const output = transform(
      `function Card(props) { return <div style={{ zIndex: 10 }}>{props.children}</div> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.style')
    expect(output).toContain('zIndex')
    expect(output).toContain('10')
  })

  it('forwards style with camelCase opacity (decimal value)', () => {
    const output = transform(
      `function Card(props) { return <div style={{ opacity: 0.5 }}>{props.children}</div> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.style')
    expect(output).toContain('opacity')
    expect(output).toContain('0.5')
  })
})

describe('kebab-case CSS properties (string style form)', () => {
  it('forwards string style with kebab-case font-size', () => {
    const output = transform(
      `function Card(props) { return <div style="font-size:14px">{props.children}</div> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.style')
    expect(output).toContain('font-size:14px')
  })

  it('forwards string style with kebab-case background-color', () => {
    const output = transform(
      `function Card(props) { return <div style="background-color:red">{props.children}</div> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.style')
    expect(output).toContain('background-color:red')
  })

  it('forwards string style with kebab-case margin-top', () => {
    const output = transform(
      `function Card(props) { return <div style="margin-top:20px">{props.children}</div> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.style')
    expect(output).toContain('margin-top:20px')
  })
})

describe('mixed camelCase and kebab-case properties', () => {
  it('forwards style with several camelCase properties together', () => {
    const output = transform(
      `function Card(props) { return <div style={{ fontSize: '14px', backgroundColor: 'white', marginTop: '10px' }}>{props.children}</div> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.style')
    expect(output).toContain('fontSize')
    expect(output).toContain('backgroundColor')
    expect(output).toContain('marginTop')
  })

  it('forwards style mixing camelCase keys with quoted kebab-case keys', () => {
    const output = transform(
      `function Card(props) { return <div style={{ fontSize: '14px', 'background-color': 'red' }}>{props.children}</div> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.style')
    expect(output).toContain('fontSize')
    expect(output).toContain('background-color')
  })

  it('forwards style mixing camelCase with regular lowercase properties', () => {
    const output = transform(
      `function Card(props) { return <div style={{ color: 'red', fontSize: '14px', display: 'flex' }}>{props.children}</div> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.style')
    expect(output).toContain('color')
    expect(output).toContain('fontSize')
    expect(output).toContain('display')
    expect(output).toContain('flex')
  })
})

describe('vendor-prefixed CSS properties', () => {
  it('forwards style with vendor-prefixed WebkitTransform (object form)', () => {
    const output = transform(
      `function Card(props) { return <div style={{ WebkitTransform: 'rotate(45deg)' }}>{props.children}</div> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.style')
    expect(output).toContain('WebkitTransform')
    expect(output).toContain('rotate')
  })

  it('forwards style with vendor-prefixed msFlex (object form)', () => {
    const output = transform(
      `function Card(props) { return <div style={{ msFlex: '1' }}>{props.children}</div> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.style')
    expect(output).toContain('msFlex')
  })

  it('forwards string style with kebab vendor prefix -webkit-transform', () => {
    const output = transform(
      `function Card(props) { return <div style="-webkit-transform:rotate(45deg)">{props.children}</div> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.style')
    expect(output).toContain('-webkit-transform:rotate(45deg)')
  })

  it('forwards string style with kebab vendor prefix -ms-flex', () => {
    const output = transform(
      `function Card(props) { return <div style="-ms-flex:1">{props.children}</div> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.style')
    expect(output).toContain('-ms-flex:1')
  })
})

describe('shorthand CSS properties (object form)', () => {
  it('forwards style with shorthand padding (object form)', () => {
    const output = transform(
      `function Card(props) { return <div style={{ padding: '10px' }}>{props.children}</div> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.style')
    expect(output).toContain('padding')
    expect(output).toContain('10px')
  })

  it('forwards style with shorthand margin (object form)', () => {
    const output = transform(
      `function Card(props) { return <div style={{ margin: '5px' }}>{props.children}</div> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.style')
    expect(output).toContain('margin')
    expect(output).toContain('5px')
  })

  it('forwards style with shorthand border (object form)', () => {
    const output = transform(
      `function Card(props) { return <div style={{ border: '1px solid black' }}>{props.children}</div> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.style')
    expect(output).toContain('border')
    expect(output).toContain('solid')
  })

  it('forwards style with shorthand background (object form)', () => {
    const output = transform(
      `function Card(props) { return <div style={{ background: 'url(img.png)' }}>{props.children}</div> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.style')
    expect(output).toContain('background')
    expect(output).toContain('img.png')
  })

  it('forwards style with shorthand flex (object form)', () => {
    const output = transform(
      `function Card(props) { return <div style={{ flex: '1 1 auto' }}>{props.children}</div> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.style')
    expect(output).toContain('flex')
    expect(output).toContain('auto')
  })
})

describe('shorthand CSS properties (string style form)', () => {
  it('forwards string style with shorthand padding', () => {
    const output = transform(
      `function Card(props) { return <div style="padding:10px">{props.children}</div> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.style')
    expect(output).toContain('padding:10px')
  })

  it('forwards string style with shorthand margin', () => {
    const output = transform(
      `function Card(props) { return <div style="margin:5px">{props.children}</div> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.style')
    expect(output).toContain('margin:5px')
  })

  it('forwards string style with shorthand border', () => {
    const output = transform(
      `function Card(props) { return <div style="border:1px solid black">{props.children}</div> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.style')
    expect(output).toContain('border:1px solid black')
  })

  it('forwards string style with shorthand background', () => {
    const output = transform(
      `function Card(props) { return <div style="background:url(img.png)">{props.children}</div> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.style')
    expect(output).toContain('background:url(img.png)')
  })

  it('forwards string style with shorthand flex', () => {
    const output = transform(
      `function Card(props) { return <div style="flex:1 1 auto">{props.children}</div> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.style')
    expect(output).toContain('flex:1 1 auto')
  })
})

describe('longhand CSS properties', () => {
  it('forwards style with padding longhand properties', () => {
    const output = transform(
      `function Card(props) { return <div style={{ paddingTop: '1px', paddingRight: '2px', paddingBottom: '3px', paddingLeft: '4px' }}>{props.children}</div> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.style')
    expect(output).toContain('paddingTop')
    expect(output).toContain('paddingRight')
    expect(output).toContain('paddingBottom')
    expect(output).toContain('paddingLeft')
  })

  it('forwards style with margin longhand properties', () => {
    const output = transform(
      `function Card(props) { return <div style={{ marginTop: '1px', marginRight: '2px', marginBottom: '3px', marginLeft: '4px' }}>{props.children}</div> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.style')
    expect(output).toContain('marginTop')
    expect(output).toContain('marginRight')
    expect(output).toContain('marginBottom')
    expect(output).toContain('marginLeft')
  })
})

describe('mixed shorthand/longhand and naming forms in one object', () => {
  it('forwards style mixing shorthand and longhand properties together', () => {
    const output = transform(
      `function Card(props) { return <div style={{ padding: '10px', paddingTop: '20px', margin: '5px', marginTop: '15px' }}>{props.children}</div> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.style')
    expect(output).toContain('padding')
    expect(output).toContain('paddingTop')
    expect(output).toContain('margin')
    expect(output).toContain('marginTop')
  })

  it('forwards style mixing camelCase and kebab-case keys in one object', () => {
    const output = transform(
      `function Card(props) { return <div style={{ fontSize: '14px', 'font-weight': 'bold', backgroundColor: 'red', 'border-color': 'black' }}>{props.children}</div> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.style')
    expect(output).toContain('fontSize')
    expect(output).toContain('font-weight')
    expect(output).toContain('backgroundColor')
    expect(output).toContain('border-color')
  })
})

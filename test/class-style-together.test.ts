import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, transform } from './_helpers'

describe('class and style together', () => {
  // ---------------------------------------------------------------------------
  // A. Both class and style present — value type combinations (8)
  // ---------------------------------------------------------------------------
  it('a1 forwards string class + object style', () => {
    const out = transform('const C = (props) => <div class="base" style={{ color: "red" }}>x</div>')
    expect(out).toContain('_mergeClass("base')
    expect(out).toContain('_mergeStyle({')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('a2 forwards string class + string style', () => {
    const out = transform('const C = (props) => <div class="base" style="color:red">x</div>')
    expect(out).toContain('_mergeClass("base')
    expect(out).toContain('_mergeStyle("color:red')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('a3 forwards string class + expression style', () => {
    const out = transform('const C = (props) => <div class="base" style={dynamicStyle}>x</div>')
    expect(out).toContain('_mergeClass("base')
    expect(out).toContain('_mergeStyle(dynamicStyle')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('a4 forwards expression class + object style', () => {
    const out = transform('const C = (props) => <div class={dynamicClass} style={{ color: "red" }}>x</div>')
    expect(out).toContain('_mergeClass(dynamicClass')
    expect(out).toContain('_mergeStyle({')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('a5 forwards expression class + string style', () => {
    const out = transform('const C = (props) => <div class={dynamicClass} style="color:red">x</div>')
    expect(out).toContain('_mergeClass(dynamicClass')
    expect(out).toContain('_mergeStyle("color:red')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('a6 forwards expression class + expression style', () => {
    const out = transform('const C = (props) => <div class={dynamicClass} style={dynamicStyle}>x</div>')
    expect(out).toContain('_mergeClass(dynamicClass')
    expect(out).toContain('_mergeStyle(dynamicStyle')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('a7 forwards object class + object style', () => {
    const out = transform('const C = (props) => <div class={{ active: true }} style={{ color: "red" }}>x</div>')
    expect(out).toContain('_mergeClass({')
    expect(out).toContain('_mergeStyle({')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('a8 forwards array class + string style', () => {
    const out = transform('const C = (props) => <div class={["a", "b"]} style="color:red">x</div>')
    expect(out).toContain('_mergeClass([')
    expect(out).toContain('_mergeStyle("color:red')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  // ---------------------------------------------------------------------------
  // B. Only class present — style injected with null base (4)
  // ---------------------------------------------------------------------------
  it('b1 string class only injects style with null base', () => {
    const out = transform('const C = (props) => <div class="base">x</div>')
    expect(out).toContain('_mergeClass("base')
    expect(out).toContain('_mergeStyle(null')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('b2 expression class only injects style with null base', () => {
    const out = transform('const C = (props) => <div class={dynamicClass}>x</div>')
    expect(out).toContain('_mergeClass(dynamicClass')
    expect(out).toContain('_mergeStyle(null')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('b3 object class only injects style with null base', () => {
    const out = transform('const C = (props) => <div class={{ active: true }}>x</div>')
    expect(out).toContain('_mergeClass({')
    expect(out).toContain('_mergeStyle(null')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('b4 boolean shorthand class only injects style with null base', () => {
    const out = transform('const C = (props) => <div class>x</div>')
    expect(out).toContain('_mergeClass(true')
    expect(out).toContain('_mergeStyle(null')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  // ---------------------------------------------------------------------------
  // C. Only style present — class injected with null base (4)
  // ---------------------------------------------------------------------------
  it('c1 string style only injects class with null base', () => {
    const out = transform('const C = (props) => <div style="color:red">x</div>')
    expect(out).toContain('_mergeClass(null')
    expect(out).toContain('_mergeStyle("color:red')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('c2 object style only injects class with null base', () => {
    const out = transform('const C = (props) => <div style={{ color: "red" }}>x</div>')
    expect(out).toContain('_mergeClass(null')
    expect(out).toContain('_mergeStyle({')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('c3 expression style only injects class with null base', () => {
    const out = transform('const C = (props) => <div style={dynamicStyle}>x</div>')
    expect(out).toContain('_mergeClass(null')
    expect(out).toContain('_mergeStyle(dynamicStyle')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('c4 boolean shorthand style only injects class with null base', () => {
    const out = transform('const C = (props) => <div style>x</div>')
    expect(out).toContain('_mergeClass(null')
    expect(out).toContain('_mergeStyle(true')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  // ---------------------------------------------------------------------------
  // D. Neither present — both injected with null base (2)
  // ---------------------------------------------------------------------------
  it('d1 bare div injects both with null base', () => {
    const out = transform('const C = (props) => <div>x</div>')
    expect(out).toContain('_mergeClass(null')
    expect(out).toContain('_mergeStyle(null')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('d2 bare span injects both with null base', () => {
    const out = transform('const C = (props) => <span>x</span>')
    expect(out).toContain('_mergeClass(null')
    expect(out).toContain('_mergeStyle(null')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  // ---------------------------------------------------------------------------
  // E. class present + style as boolean shorthand (2)
  // ---------------------------------------------------------------------------
  it('e1 string class + boolean style forwards both', () => {
    const out = transform('const C = (props) => <div class="base" style>x</div>')
    expect(out).toContain('_mergeClass("base')
    expect(out).toContain('_mergeStyle(true')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('e2 expression class + boolean style forwards both', () => {
    const out = transform('const C = (props) => <div class={dynamicClass} style>x</div>')
    expect(out).toContain('_mergeClass(dynamicClass')
    expect(out).toContain('_mergeStyle(true')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  // ---------------------------------------------------------------------------
  // F. style present + class as explicit null (2)
  // ---------------------------------------------------------------------------
  it('f1 class null + string style forwards both', () => {
    const out = transform('const C = (props) => <div class={null} style="color:red">x</div>')
    expect(out).toContain('_mergeClass(null')
    expect(out).toContain('_mergeStyle("color:red')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('f2 class null + object style forwards both', () => {
    const out = transform('const C = (props) => <div class={null} style={{ color: "red" }}>x</div>')
    expect(out).toContain('_mergeClass(null')
    expect(out).toContain('_mergeStyle({')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  // ---------------------------------------------------------------------------
  // G. Various orderings of class/style attributes (6)
  // ---------------------------------------------------------------------------
  it('g1 class before style', () => {
    const out = transform('const C = (props) => <div class="a" style="b:c">x</div>')
    expect(out).toContain('_mergeClass("a')
    expect(out).toContain('_mergeStyle("b:c')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('g2 style before class', () => {
    const out = transform('const C = (props) => <div style="b:c" class="a">x</div>')
    expect(out).toContain('_mergeClass("a')
    expect(out).toContain('_mergeStyle("b:c')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('g3 class, style, id ordering', () => {
    const out = transform('const C = (props) => <div class="a" style="b:c" id="x">x</div>')
    expect(out).toContain('_mergeClass("a')
    expect(out).toContain('_mergeStyle("b:c')
    expect(out).toContain('id="x"')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('g4 id, class, style ordering', () => {
    const out = transform('const C = (props) => <div id="x" class="a" style="b:c">x</div>')
    expect(out).toContain('_mergeClass("a')
    expect(out).toContain('_mergeStyle("b:c')
    expect(out).toContain('id="x"')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('g5 style, id, class ordering', () => {
    const out = transform('const C = (props) => <div style="b:c" id="x" class="a">x</div>')
    expect(out).toContain('_mergeClass("a')
    expect(out).toContain('_mergeStyle("b:c')
    expect(out).toContain('id="x"')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('g6 interleaved with other attributes', () => {
    const out = transform('const C = (props) => <div data-foo="1" class="a" aria-label="x" style="b:c">x</div>')
    expect(out).toContain('_mergeClass("a')
    expect(out).toContain('_mergeStyle("b:c')
    expect(out).toContain('data-foo="1"')
    expect(out).toContain('aria-label="x"')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  // ---------------------------------------------------------------------------
  // H. class and style on different HTML elements (6)
  // ---------------------------------------------------------------------------
  it('h1 div element', () => {
    const out = transform('const C = (props) => <div class="a" style="b:c">x</div>')
    expect(out).toContain('_mergeClass("a')
    expect(out).toContain('_mergeStyle("b:c')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('h2 span element', () => {
    const out = transform('const C = (props) => <span class="a" style="b:c">x</span>')
    expect(out).toContain('_mergeClass("a')
    expect(out).toContain('_mergeStyle("b:c')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('h3 button element', () => {
    const out = transform('const C = (props) => <button class="a" style="b:c">x</button>')
    expect(out).toContain('_mergeClass("a')
    expect(out).toContain('_mergeStyle("b:c')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('h4 input void element', () => {
    const out = transform('const C = (props) => <input class="a" style="b:c" />')
    expect(out).toContain('_mergeClass("a')
    expect(out).toContain('_mergeStyle("b:c')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('h5 kbd element', () => {
    const out = transform('const C = (props) => <kbd class="a" style="b:c">x</kbd>')
    expect(out).toContain('_mergeClass("a')
    expect(out).toContain('_mergeStyle("b:c')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('h6 section element', () => {
    const out = transform('const C = (props) => <section class="a" style="b:c">x</section>')
    expect(out).toContain('_mergeClass("a')
    expect(out).toContain('_mergeStyle("b:c')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  // ---------------------------------------------------------------------------
  // I. Multiple components with different combinations (4)
  // ---------------------------------------------------------------------------
  it('i1 two components both class+style share one import', () => {
    const out = transform('const A = (props) => <div class="a" style="x:y">1</div>\nconst B = (props) => <div class="b" style="x:z">2</div>')
    expect(out).toContain('_mergeClass("a')
    expect(out).toContain('_mergeClass("b')
    expect(out).toContain('_mergeStyle("x:y')
    expect(out).toContain('_mergeStyle("x:z')
    expect(countMergeClassCalls(out)).toBe(2)
    expect(countMergeStyleCalls(out)).toBe(2)
    expect(out).toContain('@liyang8246/solid-inheritattrs/runtime')
  })

  it('i2 one class-only and one style-only component', () => {
    const out = transform('const A = (props) => <div class="a">1</div>\nconst B = (props) => <div style="x:y">2</div>')
    expect(out).toContain('_mergeClass("a')
    expect(out).toContain('_mergeClass(null')
    expect(out).toContain('_mergeStyle(null')
    expect(out).toContain('_mergeStyle("x:y')
    expect(countMergeClassCalls(out)).toBe(2)
    expect(countMergeStyleCalls(out)).toBe(2)
  })

  it('i3 three components with different combinations', () => {
    const out = transform('const A = (props) => <div class="a" style="x:y">1</div>\nconst B = (props) => <div class="b">2</div>\nconst C = (props) => <div style="x:z">3</div>')
    expect(out).toContain('_mergeClass("a')
    expect(out).toContain('_mergeClass("b')
    expect(out).toContain('_mergeClass(null')
    expect(out).toContain('_mergeStyle("x:y')
    expect(out).toContain('_mergeStyle(null')
    expect(out).toContain('_mergeStyle("x:z')
    expect(countMergeClassCalls(out)).toBe(3)
    expect(countMergeStyleCalls(out)).toBe(3)
  })

  it('i4 one bare and one full component', () => {
    const out = transform('const A = (props) => <div>1</div>\nconst B = (props) => <div class="b" style="x:y">2</div>')
    expect(out).toContain('_mergeClass(null')
    expect(out).toContain('_mergeClass("b')
    expect(out).toContain('_mergeStyle(null')
    expect(out).toContain('_mergeStyle("x:y')
    expect(countMergeClassCalls(out)).toBe(2)
    expect(countMergeStyleCalls(out)).toBe(2)
  })

  // ---------------------------------------------------------------------------
  // J. Skip class but forward style (props.class referenced) (3)
  // ---------------------------------------------------------------------------
  it('j1 skips class when props.class referenced, forwards style with null base', () => {
    const out = transform('const C = (props) => <div class={props.class}>x</div>')
    expect(out).toContain('class={props.class}')
    expect(out).toContain('_mergeStyle(null')
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('j2 skips class when props.class referenced, forwards style with base', () => {
    const out = transform('const C = (props) => <div class={props.class} style="color:red">x</div>')
    expect(out).toContain('class={props.class}')
    expect(out).toContain('_mergeStyle("color:red')
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('j3 skips class in function declaration when props.class referenced', () => {
    const out = transform('function C(props) { return <div class={props.class} style="color:red">x</div> }')
    expect(out).toContain('class={props.class}')
    expect(out).toContain('_mergeStyle("color:red')
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  // ---------------------------------------------------------------------------
  // K. Skip style but forward class (props.style referenced) (3)
  // ---------------------------------------------------------------------------
  it('k1 skips style when props.style referenced, forwards class with null base', () => {
    const out = transform('const C = (props) => <div style={props.style}>x</div>')
    expect(out).toContain('style={props.style}')
    expect(out).toContain('_mergeClass(null')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(0)
  })

  it('k2 skips style when props.style referenced, forwards class with base', () => {
    const out = transform('const C = (props) => <div style={props.style} class="base">x</div>')
    expect(out).toContain('style={props.style}')
    expect(out).toContain('_mergeClass("base')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(0)
  })

  it('k3 skips style with default param when props.style referenced', () => {
    const out = transform('const C = (props = {}) => <div style={props.style} class="base">x</div>')
    expect(out).toContain('style={props.style}')
    expect(out).toContain('_mergeClass("base')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(0)
  })

  // ---------------------------------------------------------------------------
  // L. Skip both (props.class and props.style referenced) (3)
  // ---------------------------------------------------------------------------
  it('l1 skips both when props.class and props.style referenced, no import', () => {
    const out = transform('const C = (props) => <div class={props.class} style={props.style}>x</div>')
    expect(out).toContain('class={props.class}')
    expect(out).toContain('style={props.style}')
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countMergeStyleCalls(out)).toBe(0)
    expect(out).not.toContain('@liyang8246/solid-inheritattrs/runtime')
  })

  it('l2 skips both with extra id attribute, no import', () => {
    const out = transform('const C = (props) => <div class={props.class} style={props.style} id="x">x</div>')
    expect(out).toContain('class={props.class}')
    expect(out).toContain('style={props.style}')
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countMergeStyleCalls(out)).toBe(0)
    expect(out).not.toContain('@liyang8246/solid-inheritattrs/runtime')
  })

  it('l3 skips both in function declaration, no import', () => {
    const out = transform('function C(props) { return <div class={props.class} style={props.style}>x</div> }')
    expect(out).toContain('class={props.class}')
    expect(out).toContain('style={props.style}')
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countMergeStyleCalls(out)).toBe(0)
    expect(out).not.toContain('@liyang8246/solid-inheritattrs/runtime')
  })

  // ---------------------------------------------------------------------------
  // M. Ternary / conditional roots (4)
  // ---------------------------------------------------------------------------
  it('m1 ternary forwards class+style on both DOM branches', () => {
    const out = transform('const C = (props) => props.x ? <div class="a">1</div> : <span class="b">2</span>')
    expect(out).toContain('_mergeClass("a')
    expect(out).toContain('_mergeClass("b')
    expect(out).toContain('_mergeStyle(null')
    expect(countMergeClassCalls(out)).toBe(2)
    expect(countMergeStyleCalls(out)).toBe(2)
  })

  it('m2 ternary left class-only right style-only', () => {
    const out = transform('const C = (props) => props.x ? <div class="a">1</div> : <span style="x:y">2</span>')
    expect(out).toContain('_mergeClass("a')
    expect(out).toContain('_mergeClass(null')
    expect(out).toContain('_mergeStyle(null')
    expect(out).toContain('_mergeStyle("x:y')
    expect(countMergeClassCalls(out)).toBe(2)
    expect(countMergeStyleCalls(out)).toBe(2)
  })

  it('m3 logical and forwards class+style on DOM root', () => {
    const out = transform('const C = (props) => props.x && <div class="a">1</div>')
    expect(out).toContain('_mergeClass("a')
    expect(out).toContain('_mergeStyle(null')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('m4 ternary bare roots inject both with null base', () => {
    const out = transform('const C = (props) => props.x ? <div>1</div> : <span>2</span>')
    expect(out).toContain('_mergeClass(null')
    expect(out).toContain('_mergeStyle(null')
    expect(countMergeClassCalls(out)).toBe(2)
    expect(countMergeStyleCalls(out)).toBe(2)
  })

  // ---------------------------------------------------------------------------
  // N. Function forms (3)
  // ---------------------------------------------------------------------------
  it('n1 function declaration forwards both', () => {
    const out = transform('function C(props) { return <div class="base" style="color:red">x</div> }')
    expect(out).toContain('_mergeClass("base')
    expect(out).toContain('_mergeStyle("color:red')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
    expect(out).toContain('@liyang8246/solid-inheritattrs/runtime')
  })

  it('n2 arrow with default param forwards both', () => {
    const out = transform('const C = (props = {}) => <div class="base" style="color:red">x</div>')
    expect(out).toContain('_mergeClass("base')
    expect(out).toContain('_mergeStyle("color:red')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('n3 exported const arrow forwards both', () => {
    const out = transform('export const Card = (props) => <div class="base" style="color:red">x</div>')
    expect(out).toContain('_mergeClass("base')
    expect(out).toContain('_mergeStyle("color:red')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
    expect(out).toContain('@liyang8246/solid-inheritattrs/runtime')
  })

  // ---------------------------------------------------------------------------
  // O. Props parameter names (2)
  // ---------------------------------------------------------------------------
  it('o1 forwards using config param name', () => {
    const out = transform('const Card = (config) => <div class="base" style="color:red">x</div>')
    expect(out).toContain('_mergeClass("base')
    expect(out).toContain('_mergeStyle("color:red')
    expect(out).toContain('config.class')
    expect(out).toContain('config.style')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('o2 forwards using data param name', () => {
    const out = transform('const Card = (data) => <div class="base" style="color:red">x</div>')
    expect(out).toContain('_mergeClass("base')
    expect(out).toContain('_mergeStyle("color:red')
    expect(out).toContain('data.class')
    expect(out).toContain('data.style')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  // ---------------------------------------------------------------------------
  // P. Mixed expression bases (4)
  // ---------------------------------------------------------------------------
  it('p1 template literal class base forwards', () => {
    const out = transform('const C = (props) => <div class={`base-name`} style="color:red">x</div>')
    expect(out).toContain('base-name')
    expect(out).toContain('_mergeStyle("color:red')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('p2 conditional expression class base forwards', () => {
    const out = transform('const C = (props) => <div class={cond ? "a" : "b"} style="color:red">x</div>')
    expect(out).toContain('_mergeClass(cond')
    expect(out).toContain('_mergeStyle("color:red')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('p3 member expression style base forwards', () => {
    const out = transform('const C = (props) => <div class="base" style={theme.color}>x</div>')
    expect(out).toContain('_mergeClass("base')
    expect(out).toContain('_mergeStyle(theme.color')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('p4 logical expression class base forwards', () => {
    const out = transform('const C = (props) => <div class={active && "active"} style="color:red">x</div>')
    expect(out).toContain('_mergeClass(active')
    expect(out).toContain('_mergeStyle("color:red')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  // ---------------------------------------------------------------------------
  // Q. Count and import assertions (4)
  // ---------------------------------------------------------------------------
  it('q1 single component with only class still emits exactly one of each call', () => {
    const out = transform('const C = (props) => <div class="only">x</div>')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('q2 two components emit exactly two of each call', () => {
    const out = transform('const A = (props) => <div class="a" style="x:y">1</div>\nconst B = (props) => <div class="b" style="x:z">2</div>')
    expect(countMergeClassCalls(out)).toBe(2)
    expect(countMergeStyleCalls(out)).toBe(2)
  })

  it('q3 bare component emits one of each call with null base', () => {
    const out = transform('const C = (props) => <div>x</div>')
    expect(out).toContain('_mergeClass(null')
    expect(out).toContain('_mergeStyle(null')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('q4 skip-both component emits zero calls and no runtime import', () => {
    const out = transform('const C = (props) => <div class={props.class} style={props.style}>x</div>')
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countMergeStyleCalls(out)).toBe(0)
    expect(out).not.toContain('@liyang8246/solid-inheritattrs/runtime')
  })
})

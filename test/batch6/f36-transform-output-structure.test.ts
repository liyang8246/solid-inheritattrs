import { describe, expect, it } from 'vitest'
import { transform } from '../blackbox/_helpers'

describe('f36: transform output structure and ordering', () => {
  it('1. import is the first line of output (starts with import after whitespace)', () => {
    const output = transform(`function Card(props) { return <div class="card">hi</div> }`)
    expect(output.trimStart()).toMatch(/^import/)
  })

  it('2. import path is @liyang8246/solid-attr-forward/runtime', () => {
    const output = transform(`function Card(props) { return <div class="card">hi</div> }`)
    expect(output).toMatch(/from\s+['"]@liyang8246\/solid-attr-forward\/runtime['"]/)
  })

  it('3. import has two specifiers: mergeClass and mergeStyle', () => {
    const output = transform(`function Card(props) { return <div class="card">hi</div> }`)
    expect(output).toMatch(/mergeClass\s+as\s+_mergeClass/)
    expect(output).toMatch(/mergeStyle\s+as\s+_mergeStyle/)
  })

  it('4. class with string value wraps as _mergeClass("card", props.class)', () => {
    const output = transform(`function Card(props) { return <div class="card">hi</div> }`)
    expect(output).toMatch(/_mergeClass\("card",\s*props\.class\)/)
  })

  it('5. class with expression wraps as _mergeClass(expr, props.class)', () => {
    const output = transform(`function E(props) { return <div class={dynamic}>hi</div> }`)
    expect(output).toMatch(/_mergeClass\(dynamic,\s*props\.class\)/)
  })

  it('6. missing class wraps as _mergeClass(null, props.class)', () => {
    const output = transform(`function Box(props) { return <div>hi</div> }`)
    expect(output).toMatch(/_mergeClass\(null,\s*props\.class\)/)
  })

  it('7. boolean class wraps as _mergeClass(true, props.class)', () => {
    const output = transform(`function Btn(props) { return <button class>hi</button> }`)
    expect(output).toMatch(/_mergeClass\(true,\s*props\.class\)/)
  })

  it('8. empty string class wraps as _mergeClass("", props.class)', () => {
    const output = transform(`function E(props) { return <div class="">hi</div> }`)
    expect(output).toMatch(/_mergeClass\("",\s*props\.class\)/)
  })

  it('9. style with object wraps as _mergeStyle({...}, props.style)', () => {
    const output = transform(`function S(props) { return <div style={{ color: "red" }}>hi</div> }`)
    expect(output).toMatch(/_mergeStyle\(\{[\s\S]*?color[\s\S]*?\},\s*props\.style\)/)
  })

  it('10. missing style wraps as _mergeStyle(null, props.style)', () => {
    const output = transform(`function S2(props) { return <div class="x">hi</div> }`)
    expect(output).toMatch(/_mergeStyle\(null,\s*props\.style\)/)
  })

  it('11. string style wraps as _mergeStyle("color:red", props.style)', () => {
    const output = transform(`function SS(props) { return <div style="color:red">hi</div> }`)
    expect(output).toMatch(/_mergeStyle\("color:red",\s*props\.style\)/)
  })

  it('12. both class and style are separate attributes, each wrapped independently', () => {
    const output = transform(`function B(props) { return <div class="x" style={{ color: "red" }}>hi</div> }`)
    expect(output).toMatch(/class=\{_mergeClass\("x",\s*props\.class\)\}/)
    expect(output).toMatch(/style=\{_mergeStyle\(\{[\s\S]*?\},\s*props\.style\)\}/)
  })

  it('13. class pushed to END of attributes when missing (not inserted at beginning)', () => {
    const output = transform(`function O(props) { return <div id="main" role="x">hi</div> }`)
    // class appears AFTER the existing id and role attributes
    expect(output).toMatch(/id="main".*role="x".*class=\{_mergeClass/)
    expect(output).not.toMatch(/class=\{_mergeClass.*id="main"/)
  })

  it('14. existing attributes order preserved (class stays in its original position among attrs)', () => {
    const output = transform(`function O2(props) { return <div id="main" class="x" role="y">hi</div> }`)
    // class stays between id and role (its original position); style pushed to end
    expect(output).toMatch(/id="main".*class=\{_mergeClass.*role="y"/)
    expect(output).toMatch(/role="y".*style=\{_mergeStyle/)
  })

  it('15. props reference uses the actual param name (p.class for function C(p))', () => {
    const output = transform(`function C(p) { return <div class="x">hi</div> }`)
    expect(output).toMatch(/_mergeClass\("x",\s*p\.class\)/)
    expect(output).toMatch(/_mergeStyle\(null,\s*p\.style\)/)
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
  })

  it('16. multiple components: single import at top, each independently transformed', () => {
    const output = transform(`function A(props) { return <div class="a">1</div> }\nfunction B(props) { return <div class="b">2</div> }`)
    // a single runtime import is injected for the whole file
    expect((output.match(/@liyang8246\/solid-attr-forward\/runtime/g) ?? []).length).toBe(1)
    // both component roots are independently wrapped
    expect(output).toMatch(/_mergeClass\("a",\s*props\.class\)/)
    expect(output).toMatch(/_mergeClass\("b",\s*props\.class\)/)
  })

  it('17. arrow expression body: transform wraps inline (no extra braces)', () => {
    const output = transform(`const A = (props) => <div class="x">hi</div>`)
    // arrow body remains an expression — no block statement braces introduced
    expect(output).toMatch(/=>\s*<div/)
    expect(output).not.toMatch(/=>\s*\{/)
    expect(output).toMatch(/class=\{_mergeClass\("x",\s*props\.class\)\}/)
  })

  it('18. ternary: each branch class is independently wrapped', () => {
    const output = transform(`function T(props) { return props.show ? <div class="a">1</div> : <span class="b">2</span> }`)
    expect(output).toMatch(/_mergeClass\("a",\s*props\.class\)/)
    expect(output).toMatch(/_mergeClass\("b",\s*props\.class\)/)
    expect((output.match(/_mergeClass\s*\(/g) ?? []).length).toBe(2)
  })

  it('19. import uses as keyword: { mergeClass as _mergeClass, mergeStyle as _mergeStyle }', () => {
    const output = transform(`function Card(props) { return <div class="card">hi</div> }`)
    expect(output).toMatch(/import\s*\{\s*mergeClass\s+as\s+_mergeClass,\s*mergeStyle\s+as\s+_mergeStyle\s*\}\s*from/)
  })

  it('20. no import when nothing transformed: plain JS has no runtime import', () => {
    const output = transform(`const x = 1\nconst y = 2`)
    expect(output).not.toContain('mergeClass')
    expect(output).not.toContain('mergeStyle')
    expect(output).not.toContain('@liyang8246/solid-attr-forward/runtime')
  })
})

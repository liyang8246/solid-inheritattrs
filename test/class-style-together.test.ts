/* eslint-disable no-template-curly-in-string -- assertions intentionally match literal ${...} substrings in transformed code */
import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, transform } from './_helpers'

describe('batch1-fixer5: both class and style on the same root element', () => {
  it('forwards props.class and props.style when root has string class + object style', () => {
    const output = transform(`function Card(props) { return <div class="card" style={{ color: 'red' }}>{props.children}</div> }`)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('card')
    expect(output).toContain('red')
  })

  it('forwards props.class and props.style when root has string class + string style', () => {
    const output = transform(`function Card(props) { return <div class="card" style="color: red">{props.children}</div> }`)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('card')
    expect(output).toContain('color: red')
  })

  it('forwards props.class and props.style when root has dynamic class + object style', () => {
    const output = transform(`function Card(props) { return <div class={variant} style={{ padding: '8px' }}>{props.children}</div> }`)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('variant')
    expect(output).toContain('padding')
  })

  it('forwards props.class and props.style when root has template class + dynamic style (arrow)', () => {
    const output = transform(`const Card = (props) => <div class={\`base \${x}\`} style={themeStyle}>{props.children}</div>`)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('base')
    expect(output).toContain('themeStyle')
  })

  it('adds both props.class and props.style when root has neither attribute', () => {
    const output = transform(`function Card(props) { return <div>{props.children}</div> }`)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
  })

  it('forwards both props.class and props.style when only class is present and style is missing', () => {
    const output = transform(`function Card(props) { return <div class="card">{props.children}</div> }`)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('card')
  })

  it('forwards both props.class and props.style when only style is present and class is missing', () => {
    const output = transform(`function Card(props) { return <div style={{ color: 'red' }}>{props.children}</div> }`)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('red')
  })

  it('ensures both props.class and props.style appear together in output for arrow component with both attrs', () => {
    const output = transform(`const Card = (props) => <div class="card" style="color: red">{props.children}</div>`)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('card')
    expect(output).toContain('color: red')
    expect(output.indexOf('props.class')).toBeGreaterThan(-1)
    expect(output.indexOf('props.style')).toBeGreaterThan(-1)
  })
})

// This batch focuses on the case where BOTH `class` AND `style` sit on the same
// root DOM element. The plugin processes each attribute independently: each
// gets its own merge call. When both exist, both are wrapped. When only one
// exists, the other is injected with a `null` base. When neither exists, both
// are injected with `null` bases. The runtime import (`mergeClass as
// _mergeClass`, `mergeStyle as _mergeStyle`) is only emitted when at least one
// attribute was actually transformed.
//
// The count helpers below match only real call sites — the import line uses
// `_mergeClass,` / `_mergeStyle }` (no `(`), so it never inflates the count.

describe('class and style together on the same root element', () => {
  it('1. wraps both when both are plain string literals', () => {
    const output = transform(
      'function C(props){return <div class="c" style="color:red">{props.children}</div>}',
    )
    expect(output).toContain('_mergeClass("c", props.class)')
    expect(output).toContain('_mergeStyle("color:red", props.style)')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('"c"')
    expect(output).toContain('"color:red"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('2. wraps both when both are dynamic expressions', () => {
    const output = transform(
      'function C(props){return <div class={cls} style={st}>{props.children}</div>}',
    )
    expect(output).toContain('_mergeClass(cls, props.class)')
    expect(output).toContain('_mergeStyle(st, props.style)')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('3. wraps class string and style object literal', () => {
    const output = transform(
      'function C(props){return <div class="c" style={{color:"red"}}>{props.children}</div>}',
    )
    expect(output).toContain('_mergeClass("c", props.class)')
    expect(output).toContain('props.style')
    expect(output).toContain('color')
    expect(output).toContain('"red"')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('4. wraps class dynamic call and style string', () => {
    const output = transform(
      'function C(props){return <div class={fn()} style="x:y">{props.children}</div>}',
    )
    expect(output).toContain('_mergeClass(fn(), props.class)')
    expect(output).toContain('_mergeStyle("x:y", props.style)')
    expect(output).toContain('fn()')
    expect(output).toContain('"x:y"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('5. injects style with null base when only class exists', () => {
    const output = transform(
      'function C(props){return <div class="c">{props.children}</div>}',
    )
    expect(output).toContain('_mergeClass("c", props.class)')
    expect(output).toContain('_mergeStyle(null, props.style)')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('6. injects class with null base when only style exists', () => {
    const output = transform(
      'function C(props){return <div style="color:red">{props.children}</div>}',
    )
    expect(output).toContain('_mergeClass(null, props.class)')
    expect(output).toContain('_mergeStyle("color:red", props.style)')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('7. injects both with null base when neither class nor style exists', () => {
    const output = transform(
      'function C(props){return <div>{props.children}</div>}',
    )
    expect(output).toContain('_mergeClass(null, props.class)')
    expect(output).toContain('_mergeStyle(null, props.style)')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('8. wraps both boolean (value-less) attributes with true base', () => {
    const output = transform(
      'function C(props){return <div class style>{props.children}</div>}',
    )
    expect(output).toContain('_mergeClass(true, props.class)')
    expect(output).toContain('_mergeStyle(true, props.style)')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('9. wraps both when both are empty string literals', () => {
    const output = transform(
      'function C(props){return <div class="" style="">{props.children}</div>}',
    )
    expect(output).toContain('_mergeClass("", props.class)')
    expect(output).toContain('_mergeStyle("", props.style)')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('10. skips class when already forwarded but still wraps style', () => {
    const output = transform(
      'function C(props){return <div class={props.class} style="x:y">{props.children}</div>}',
    )
    // class already references props.class -> left untouched (no merge call)
    expect(output).toContain('class={props.class}')
    expect(output).not.toContain('_mergeClass(')
    // style is still forwarded
    expect(output).toContain('_mergeStyle("x:y", props.style)')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('11. skips style when already forwarded but still wraps class', () => {
    const output = transform(
      'function C(props){return <div class="c" style={props.style}>{props.children}</div>}',
    )
    // style already references props.style -> left untouched (no merge call)
    expect(output).toContain('style={props.style}')
    expect(output).not.toContain('_mergeStyle(')
    // class is still forwarded
    expect(output).toContain('_mergeClass("c", props.class)')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(0)
  })

  it('12. skips both when both are already forwarded (no transform, no import)', () => {
    const output = transform(
      'function C(props){return <div class={props.class} style={props.style}>{props.children}</div>}',
    )
    expect(output).toContain('class={props.class}')
    expect(output).toContain('style={props.style}')
    expect(output).not.toContain('_mergeClass(')
    expect(output).not.toContain('_mergeStyle(')
    // no transform happened -> no runtime import emitted
    expect(output).not.toContain('solid-inheritattrs/runtime')
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
  })

  it('13. skips both entirely when a spread attribute is present', () => {
    const output = transform(
      'function C(props){return <div {...props} class="c" style="x">{props.children}</div>}',
    )
    // spread -> user is managing props manually, plugin leaves class/style plain
    expect(output).toContain('class="c"')
    expect(output).toContain('style="x"')
    expect(output).not.toContain('_mergeClass(')
    expect(output).not.toContain('_mergeStyle(')
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
  })

  it('14. preserves a template-literal class and an object style', () => {
    const output = transform('function C(props){return <div class={`btn ${cls}`} style={{color:"red"}}>{props.children}</div>}')
    expect(output).toContain('props.style')
    expect(output).toContain('btn')
    expect(output).toContain('color')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('15. preserves both branches of a ternary class and a ternary style', () => {
    const output = transform(
      'function C(props){return <div class={a ? "x" : "y"} style={b ? {c:1} : {d:2}}>{props.children}</div>}',
    )
    expect(output).toContain('_mergeClass(a ? "x" : "y", props.class)')
    expect(output).toContain('props.style')
    expect(output).toContain('"x"')
    expect(output).toContain('"y"')
    expect(output).toContain('c: 1')
    expect(output).toContain('d: 2')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('16. wraps both on an arrow component with expression body', () => {
    const output = transform(
      'const C = (props) => <div class="c" style={{x:1}}>{props.children}</div>',
    )
    expect(output).toContain('const C = props')
    expect(output).toContain('_mergeClass("c", props.class)')
    expect(output).toContain('props.style')
    expect(output).toContain('x: 1')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('17. wraps both on each branch of a ternary root (2 merges each)', () => {
    const output = transform(
      'function C(props){return props.c ? <div class="a" style={{x:1}}/> : <div class="b" style={{y:2}}/>}',
    )
    expect(output).toContain('_mergeClass("a", props.class)')
    expect(output).toContain('_mergeClass("b", props.class)')
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('x: 1')
    expect(output).toContain('y: 2')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  it('18. preserves id, role, data-* and onClick alongside forwarded class+style', () => {
    const output = transform(
      'function C(props){return <div class="c" style="x:y" id="i" role="r" data-foo="bar" onClick={h}>{props.children}</div>}',
    )
    expect(output).toContain('_mergeClass("c", props.class)')
    expect(output).toContain('_mergeStyle("x:y", props.style)')
    expect(output).toContain('id="i"')
    expect(output).toContain('role="r"')
    expect(output).toContain('data-foo="bar"')
    expect(output).toContain('onClick={h}')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('19. wraps an object-valued class and a string-valued style', () => {
    const output = transform(
      'function C(props){return <div class={{a:true}} style="x:y">{props.children}</div>}',
    )
    expect(output).toContain('_mergeStyle("x:y", props.style)')
    expect(output).toContain('a: true')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('20. wraps class=undefined and style=null preserving both expressions', () => {
    const output = transform(
      'function C(props){return <div class={undefined} style={null}>{props.children}</div>}',
    )
    expect(output).toContain('_mergeClass(undefined, props.class)')
    expect(output).toContain('_mergeStyle(null, props.style)')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

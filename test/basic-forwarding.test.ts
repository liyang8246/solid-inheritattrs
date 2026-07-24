import { describe, expect, it } from 'vitest'
import {
  countMergeClassCalls,
  countMergeStyleCalls,
  countRuntimeImports,
  RUNTIME,
  transform,
} from './_helpers'

describe('basic class forwarding', () => {
  it('wraps existing class string literal', () => {
    const output = transform('const Card = (props) => <div class="base">x</div>')
    expect(output).toContain('_mergeClass("base')
  })

  it('wraps existing class in expression container', () => {
    const output = transform('const Card = (props) => <div class={"base"}>x</div>')
    expect(output).toContain('_mergeClass("base')
  })

  it('wraps existing class identifier expression', () => {
    const output = transform('const Card = (props) => <div class={someVar}>x</div>')
    expect(output).toContain('_mergeClass(someVar, props.class)')
  })

  it('wraps existing class boolean shorthand', () => {
    const output = transform('const Card = (props) => <div class>x</div>')
    expect(output).toContain('_mergeClass(true, props.class)')
  })

  it('adds class when missing', () => {
    const output = transform('const Card = (props) => <div>x</div>')
    expect(output).toContain('_mergeClass(null, props.class)')
  })

  it('adds class when missing: one merge call', () => {
    const output = transform('const Card = (props) => <div>x</div>')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('adds class when missing: references props.class', () => {
    const output = transform('const Card = (props) => <div>x</div>')
    expect(output).toContain('props.class')
  })

  it('adds class when missing: null first argument', () => {
    const output = transform('const Card = (props) => <div>x</div>')
    expect(output).toContain('_mergeClass(null')
  })

  it('wraps existing class: one merge call', () => {
    const output = transform('const Card = (props) => <div class="base">x</div>')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('wraps existing class: props.class as second argument', () => {
    const output = transform('const Card = (props) => <div class="base">x</div>')
    expect(output).toContain(', props.class)')
  })

  it('skips when no props param: zero merge calls', () => {
    const output = transform('const Card = () => <div>x</div>')
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('skips when no props param: no mergeClass substring', () => {
    const output = transform('const Card = () => <div>x</div>')
    expect(output).not.toContain('_mergeClass')
  })

  it('skips when no props param: no runtime import', () => {
    const output = transform('const Card = () => <div>x</div>')
    expect(countRuntimeImports(output)).toBe(0)
  })
})

describe('basic style forwarding', () => {
  it('wraps existing style object', () => {
    const output = transform('const Card = (props) => <div style={{ color: "red" }}>x</div>')
    expect(output).toContain('_mergeStyle(')
  })

  it('wraps existing style object: one merge call', () => {
    const output = transform('const Card = (props) => <div style={{ color: "red" }}>x</div>')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('wraps existing style object: references props.style', () => {
    const output = transform('const Card = (props) => <div style={{ color: "red" }}>x</div>')
    expect(output).toContain('props.style')
  })

  it('wraps existing style object: props.style as second argument', () => {
    const output = transform('const Card = (props) => <div style={{ color: "red" }}>x</div>')
    expect(output).toContain(', props.style)')
  })

  it('wraps existing style string literal', () => {
    const output = transform('const Card = (props) => <div style="color:red">x</div>')
    expect(output).toContain('_mergeStyle("color:red", props.style)')
  })

  it('wraps existing style string expression container', () => {
    const output = transform('const Card = (props) => <div style={"color:red"}>x</div>')
    expect(output).toContain('_mergeStyle("color:red", props.style)')
  })

  it('wraps existing style identifier expression', () => {
    const output = transform('const Card = (props) => <div style={someVar}>x</div>')
    expect(output).toContain('_mergeStyle(someVar, props.style)')
  })

  it('wraps existing style string: one merge call', () => {
    const output = transform('const Card = (props) => <div style="color:red">x</div>')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('adds style when missing', () => {
    const output = transform('const Card = (props) => <div>x</div>')
    expect(output).toContain('_mergeStyle(null, props.style)')
  })

  it('adds style when missing: one merge call', () => {
    const output = transform('const Card = (props) => <div>x</div>')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('adds style when missing: null first argument', () => {
    const output = transform('const Card = (props) => <div>x</div>')
    expect(output).toContain('_mergeStyle(null')
  })

  it('adds style when missing: references props.style', () => {
    const output = transform('const Card = (props) => <div>x</div>')
    expect(output).toContain('props.style')
  })
})

describe('both class and style together', () => {
  it('wraps both when both present', () => {
    const output = transform('const Card = (props) => <div class="base" style="color:red">x</div>')
    expect(output).toContain('_mergeClass("base')
    expect(output).toContain('_mergeStyle("color:red", props.style)')
  })

  it('both present: one mergeClass call', () => {
    const output = transform('const Card = (props) => <div class="base" style="color:red">x</div>')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('both present: one mergeStyle call', () => {
    const output = transform('const Card = (props) => <div class="base" style="color:red">x</div>')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('adds both when both missing', () => {
    const output = transform('const Card = (props) => <div>x</div>')
    expect(output).toContain('_mergeClass(null')
    expect(output).toContain('_mergeStyle(null')
  })

  it('both missing: one mergeClass call', () => {
    const output = transform('const Card = (props) => <div>x</div>')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('both missing: one mergeStyle call', () => {
    const output = transform('const Card = (props) => <div>x</div>')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('class present style missing: wraps class adds style', () => {
    const output = transform('const Card = (props) => <div class="base">x</div>')
    expect(output).toContain('_mergeClass("base')
    expect(output).toContain('_mergeStyle(null')
  })

  it('style present class missing: wraps style adds class', () => {
    const output = transform('const Card = (props) => <div style="color:red">x</div>')
    expect(output).toContain('_mergeStyle("color:red", props.style)')
    expect(output).toContain('_mergeClass(null')
  })

  it('both present with object style', () => {
    const output = transform('const Card = (props) => <div class="base" style={{ color: "red" }}>x</div>')
    expect(output).toContain('_mergeClass("base')
    expect(output).toContain('_mergeStyle(')
  })

  it('both present: references props.class and props.style', () => {
    const output = transform('const Card = (props) => <div class="base" style="color:red">x</div>')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
  })

  it('both present: one runtime import', () => {
    const output = transform('const Card = (props) => <div class="base" style="color:red">x</div>')
    expect(countRuntimeImports(output)).toBe(1)
  })
})

describe('import injection', () => {
  it('import is present after transform', () => {
    const output = transform('const Card = (props) => <div>x</div>')
    expect(output).toContain(RUNTIME)
  })

  it('import is the first statement', () => {
    const output = transform('const Card = (props) => <div>x</div>')
    expect(output).toMatch(/^import/)
  })

  it('imports mergeClass specifier', () => {
    const output = transform('const Card = (props) => <div>x</div>')
    expect(output).toContain('mergeClass as _mergeClass')
  })

  it('imports mergeStyle specifier', () => {
    const output = transform('const Card = (props) => <div>x</div>')
    expect(output).toContain('mergeStyle as _mergeStyle')
  })

  it('single import for one component', () => {
    const output = transform('const Card = (props) => <div>x</div>')
    expect(countRuntimeImports(output)).toBe(1)
  })

  it('single import for two components', () => {
    const output = transform('const A = (props) => <div>x</div>\nconst B = (props) => <span>y</span>')
    expect(countRuntimeImports(output)).toBe(1)
  })

  it('no import when no props param', () => {
    const output = transform('const Card = () => <div>x</div>')
    expect(countRuntimeImports(output)).toBe(0)
  })

  it('import present for function declaration', () => {
    const output = transform('function Card(props) { return <div>x</div> }')
    expect(output).toContain(RUNTIME)
  })

  it('import present for assignment pattern param', () => {
    const output = transform('const Card = (props = {}) => <div>x</div>')
    expect(output).toContain(RUNTIME)
  })

  it('import present for component with both attrs', () => {
    const output = transform('const Card = (props) => <div class="base" style="color:red">x</div>')
    expect(output).toContain(RUNTIME)
  })
})

describe('props param names', () => {
  it('props param: forwards props.class', () => {
    const output = transform('const Card = (props) => <div>x</div>')
    expect(output).toContain('props.class')
  })

  it('props param: forwards props.style', () => {
    const output = transform('const Card = (props) => <div>x</div>')
    expect(output).toContain('props.style')
  })

  it('p param: forwards p.class', () => {
    const output = transform('const Card = (p) => <div>x</div>')
    expect(output).toContain('p.class')
  })

  it('p param: forwards p.style', () => {
    const output = transform('const Card = (p) => <div>x</div>')
    expect(output).toContain('p.style')
  })

  it('config param: forwards config.class', () => {
    const output = transform('const Card = (config) => <div>x</div>')
    expect(output).toContain('config.class')
  })

  it('config param: forwards config.style', () => {
    const output = transform('const Card = (config) => <div>x</div>')
    expect(output).toContain('config.style')
  })

  it('data param: forwards data.class', () => {
    const output = transform('const Card = (data) => <div>x</div>')
    expect(output).toContain('data.class')
  })

  it('data param: forwards data.style', () => {
    const output = transform('const Card = (data) => <div>x</div>')
    expect(output).toContain('data.style')
  })
})

describe('skip when no props param', () => {
  it('function declaration without params: zero mergeClass calls', () => {
    const output = transform('function Card() { return <div>x</div> }')
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('function declaration without params: zero mergeStyle calls', () => {
    const output = transform('function Card() { return <div>x</div> }')
    expect(countMergeStyleCalls(output)).toBe(0)
  })

  it('function declaration without params: no runtime import', () => {
    const output = transform('function Card() { return <div>x</div> }')
    expect(countRuntimeImports(output)).toBe(0)
  })

  it('function declaration without params: no mergeStyle substring', () => {
    const output = transform('function Card() { return <div>x</div> }')
    expect(output).not.toContain('_mergeStyle')
  })
})

describe('skip when already references props.class', () => {
  it('does not wrap class: zero mergeClass calls', () => {
    const output = transform('const Card = (props) => <div class={props.class}>x</div>')
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('still wraps style: one mergeStyle call', () => {
    const output = transform('const Card = (props) => <div class={props.class}>x</div>')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('preserves original props.class reference', () => {
    const output = transform('const Card = (props) => <div class={props.class}>x</div>')
    expect(output).toContain('class={props.class}')
  })
})

describe('skip when already references props.style', () => {
  it('does not wrap style: zero mergeStyle calls', () => {
    const output = transform('const Card = (props) => <div style={props.style}>x</div>')
    expect(countMergeStyleCalls(output)).toBe(0)
  })

  it('still wraps class: one mergeClass call', () => {
    const output = transform('const Card = (props) => <div style={props.style}>x</div>')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('preserves original props.style reference', () => {
    const output = transform('const Card = (props) => <div style={props.style}>x</div>')
    expect(output).toContain('style={props.style}')
  })
})

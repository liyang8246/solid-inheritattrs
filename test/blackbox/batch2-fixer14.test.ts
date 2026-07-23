import { describe, expect, it } from 'vitest'
import { transform } from './_helpers'

function countMergeClassCalls(output: string): number {
  return (output.match(/_mergeClass\s*\(/g) ?? []).length
}

describe('nested functions and HOC patterns', () => {
  it('transforms the outer Card root but leaves an inner function declaration (no props) untouched', () => {
    const output = transform(
      `function Card(props) { function Inner() { return <div class="inner" /> }; return <div class="card"><Inner /></div> }`,
    )
    // Card has a props param + root <div class="card"> -> forwarded
    expect(output).toContain('_mergeClass("card"')
    expect(output).toContain('props.class')
    // Inner has no props parameter -> not a component -> its class stays a plain string
    expect(output).toContain('class="inner"')
    expect(output).not.toContain('_mergeClass("inner"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('transforms the outer Card root but leaves an inner arrow assigned to const (no props) untouched', () => {
    const output = transform(
      `function Card(props) { const Inner = () => <div class="inner" />; return <div class="card"><Inner /></div> }`,
    )
    expect(output).toContain('_mergeClass("card"')
    expect(output).toContain('props.class')
    // Inner takes no props -> not a component -> not forwarded
    expect(output).toContain('class="inner"')
    expect(output).not.toContain('_mergeClass("inner"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('transforms the root of the component returned from a HOC (function expression)', () => {
    const output = transform(
      `function withWrapper(Wrapped) { return function(props) { return <div class="wrapper"><Wrapped {...props} /></div> } }`,
    )
    // withWrapper returns a function (not JSX) -> not transformed itself
    // The returned function(props) is a real component -> its root <div class="wrapper"> is forwarded
    expect(output).toContain('_mergeClass("wrapper"')
    expect(output).toContain('props.class')
    expect(output).toContain('@liyang8246/solid-attr-forward/runtime')
    // The spread lives on the child <Wrapped>, not on the root <div>, so the root stays eligible
    expect(output).toContain('{...props}')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('transforms the root of the component returned from a HOC (arrow expression)', () => {
    const output = transform(
      `function withWrapper(Wrapped) { return (props) => <div class="wrapper"><Wrapped {...props} /></div> }`,
    )
    expect(output).toContain('_mergeClass("wrapper"')
    expect(output).toContain('props.class')
    expect(output).toContain('@liyang8246/solid-attr-forward/runtime')
    expect(output).toContain('{...props}')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('transforms only the outer Card root when multiple inner render functions exist', () => {
    const output = transform(
      `function Card(props) { const renderHeader = () => <div class="header">Header</div>; const renderBody = () => <div class="body">Body</div>; return <div class="card">{renderHeader()}{renderBody()}</div> }`,
    )
    expect(output).toContain('_mergeClass("card"')
    expect(output).toContain('props.class')
    // render helpers take no props -> not components -> classes stay plain strings
    expect(output).toContain('class="header"')
    expect(output).toContain('class="body"')
    expect(output).not.toContain('_mergeClass("header"')
    expect(output).not.toContain('_mergeClass("body"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('transforms the Card root but leaves a non-component event handler untouched', () => {
    const output = transform(
      `function Card(props) { const onClick = () => {}; return <div class="card" onClick={onClick}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass("card"')
    expect(output).toContain('props.class')
    // onClick returns no JSX and takes no props -> never a component
    expect(output).toContain('onClick={onClick}')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards props onto an inner function expression whose param is an identifier', () => {
    const output = transform(
      `function Card(props) { const helper = function(x) { return <span class="hl">{x}</span> }; return <div class="card">{helper(props.text)}</div> }`,
    )
    // Card has a props param + root <div class="card"> -> forwarded
    expect(output).toContain('_mergeClass("card"')
    expect(output).toContain('props.class')
    // helper has an identifier param `x` + root <span class="hl"> -> also forwarded
    expect(output).toContain('_mergeClass("hl"')
    expect(output).toContain('x.class')
    expect(countMergeClassCalls(output)).toBe(2)
  })

  it('forwards props onto a nested arrow component whose param is an identifier', () => {
    const output = transform(
      `const Card = (props) => { const Inner = (p) => <div class="inner">{p.children}</div>; return <div class="card"><Inner>{props.children}</Inner></div> }`,
    )
    // Card has a props param + root <div class="card"> -> forwarded
    expect(output).toContain('_mergeClass("card"')
    expect(output).toContain('props.class')
    // Inner has an identifier param `p` + root <div class="inner"> -> also forwarded
    expect(output).toContain('_mergeClass("inner"')
    expect(output).toContain('p.class')
    expect(countMergeClassCalls(output)).toBe(2)
  })

  it('transforms a map callback returning JSX but not Card whose return is a CallExpression', () => {
    const output = transform(
      `function Card(props) { return [1,2,3].map(i => <div class="item">{i}</div>) }`,
    )
    // Card returns a CallExpression (.map(...)), not a JSXElement/ternary/logical -> no root element -> not forwarded
    expect(output).not.toContain('props.class')
    // The map callback takes `i` (an identifier) + returns a root <div class="item"> -> forwarded
    expect(output).toContain('_mergeClass("item"')
    expect(output).toContain('i.class')
    expect(output).toContain('@liyang8246/solid-attr-forward/runtime')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('independently transforms a nested component that has its own props parameter', () => {
    const output = transform(
      `function Card() { function Inner(props) { return <div class="inner">{props.children}</div> }; return <div class="card"><Inner /></div> }`,
    )
    // Card has no props parameter -> its root is NOT forwarded (class stays a plain string)
    expect(output).toContain('class="card"')
    expect(output).not.toContain('_mergeClass("card"')
    // Inner is a nested component with its own props param -> forwarded on its own root
    expect(output).toContain('_mergeClass("inner"')
    expect(output).toContain('props.class')
    expect(output).toContain('@liyang8246/solid-attr-forward/runtime')
    expect(countMergeClassCalls(output)).toBe(1)
  })
})

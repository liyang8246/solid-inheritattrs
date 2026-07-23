import { describe, expect, it } from 'vitest'
import { transform } from './_helpers'

function countMergeClassCalls(output: string): number {
  return (output.match(/_mergeClass\s*\(/g) ?? []).length
}

function countMergeStyleCalls(output: string): number {
  return (output.match(/_mergeStyle\s*\(/g) ?? []).length
}

describe('only root element is affected, not nested children', () => {
  it('transforms the root div but leaves an inner div class untouched', () => {
    const output = transform(
      `function Card(props) { return <div class="root"><div class="inner">{props.children}</div></div> }`,
    )
    // Root class is forwarded via mergeClass, referencing props.class
    expect(output).toContain('_mergeClass("root"')
    expect(output).toContain('props.class')
    // The inner element keeps its class as a plain string attribute
    expect(output).toContain('class="inner"')
    expect(output).not.toContain('_mergeClass("inner"')
    // Exactly one mergeClass call (the root), not one per element
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('transforms only the outermost element across multiple nesting levels', () => {
    const output = transform(
      `function Card(props) { return <div class="a"><div class="b"><div class="c">{props.children}</div></div></div> }`,
    )
    expect(output).toContain('_mergeClass("a"')
    // Deeper levels remain untouched
    expect(output).toContain('class="b"')
    expect(output).toContain('class="c"')
    expect(output).not.toContain('_mergeClass("b"')
    expect(output).not.toContain('_mergeClass("c"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('leaves sibling elements inside the root untouched', () => {
    const output = transform(
      `function Card(props) { return <div class="root"><span class="label">Hi</span><span class="value">Bye</span></div> }`,
    )
    expect(output).toContain('_mergeClass("root"')
    expect(output).toContain('class="label"')
    expect(output).toContain('class="value"')
    expect(output).not.toContain('_mergeClass("label"')
    expect(output).not.toContain('_mergeClass("value"')
    // Three elements total, but only the single root is forwarded
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('does not forward props onto a nested child component', () => {
    const output = transform(
      `function Card(props) { return <div class="root"><Child class="child">{props.children}</Child></div> }`,
    )
    expect(output).toContain('_mergeClass("root"')
    // The nested <Child class="child"> keeps its own class verbatim
    expect(output).toContain('class="child"')
    expect(output).not.toContain('_mergeClass("child"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('handles deep nesting with mixed element types', () => {
    const output = transform(
      `function Card(props) { return <section class="root"><div class="wrapper"><p class="text">hi</p><span class="badge">x</span></div></section> }`,
    )
    expect(output).toContain('_mergeClass("root"')
    expect(output).toContain('class="wrapper"')
    expect(output).toContain('class="text"')
    expect(output).toContain('class="badge"')
    // None of the nested elements are wrapped in a mergeClass call
    expect(output).not.toContain('_mergeClass("wrapper"')
    expect(output).not.toContain('_mergeClass("text"')
    expect(output).not.toContain('_mergeClass("badge"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards one mergeClass per root element, not per total element', () => {
    // Ternary with two root branches, each containing a nested element.
    // Total elements = 4, but only the 2 roots should be forwarded.
    const output = transform(
      `function Card(props) { return props.cond ? <div class="a"><span class="x">1</span></div> : <div class="b"><span class="y">2</span></div> }`,
    )
    expect(output).toContain('_mergeClass("a"')
    expect(output).toContain('_mergeClass("b"')
    // Nested spans in each branch are preserved, not forwarded
    expect(output).toContain('class="x"')
    expect(output).toContain('class="y"')
    expect(output).not.toContain('_mergeClass("x"')
    expect(output).not.toContain('_mergeClass("y"')
    // Two roots => exactly two mergeClass calls, not four (total elements)
    expect(countMergeClassCalls(output)).toBe(2)
  })

  it('never wraps an inner element class value in mergeClass', () => {
    const output = transform(
      `function Card(props) { return <div class="root"><div class="inner"><div class="deep">x</div></div></div> }`,
    )
    // No inner class string ever appears as a mergeClass argument
    expect(output).not.toMatch(/_mergeClass\(\s*"inner"/)
    expect(output).not.toMatch(/_mergeClass\(\s*"deep"/)
    // Only the root "root" appears as a mergeClass argument
    expect(output).toMatch(/_mergeClass\(\s*"root"/)
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards style on the root only, leaving a nested style untouched', () => {
    const output = transform(
      `function Card(props) { return <div class="root"><div style={{ color: 'red' }}>{props.children}</div></div> }`,
    )
    // Root gets a mergeStyle call referencing props.style
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    // The nested style object expression is preserved, not wrapped in mergeStyle
    expect(output).toContain('color')
    expect(output).not.toMatch(/_mergeStyle\(\s*\{/)
    // Exactly one mergeStyle call — the root — not one per styled element
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('affects only the root in an arrow function with nested children', () => {
    const output = transform(
      `const Card = (props) => <div class="root"><div class="inner">{props.children}</div></div>`,
    )
    expect(output).toContain('_mergeClass("root"')
    expect(output).toContain('class="inner"')
    expect(output).not.toContain('_mergeClass("inner"')
    expect(countMergeClassCalls(output)).toBe(1)
  })
})

import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, transform } from './_helpers'

describe('solid-inheritattrs babel plugin', () => {
  it('wraps existing class with mergeClass', () => {
    const output = transform(
      `function Card(props) { return <div class="card">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('"card"')
    expect(output).toContain('props.class')
  })

  it('adds class attribute when missing', () => {
    const output = transform(
      `function Card(props) { return <div>{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
  })

  it('wraps existing style with mergeStyle', () => {
    const output = transform(
      `function Card(props) { return <div style={{ color: 'red' }}>{props.children}</div> }`,
    )
    expect(output).toContain('mergeStyle')
    expect(output).toContain('props.style')
  })

  it('skips components without props parameter', () => {
    const output = transform(`function Logo() { return <svg /> }`)
    expect(output).not.toContain('mergeClass')
    expect(output).not.toContain('mergeStyle')
  })

  it('skips when class already references props.class', () => {
    const output = transform(
      `function Card(props) { return <div class={\`card \${props.class ?? ''}\`}>{props.children}</div> }`,
    )
    // Original class expression preserved (not wrapped in mergeClass call)
    expect(output).toContain('${props.class')
    expect(output).not.toMatch(/mergeClass\s*\(/)
  })

  it('injects runtime import', () => {
    const output = transform(
      `function Card(props) { return <div class="card">{props.children}</div> }`,
    )
    expect(output).toContain('import')
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('mergeClass')
  })

  it('handles arrow functions with expression body', () => {
    const output = transform(
      `const Card = (props) => <div class="card">{props.children}</div>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
  })

  it('handles ternary return', () => {
    const output = transform(
      `function Card(props) { return props.cond ? <div class="a">A</div> : <div class="b">B</div> }`,
    )
    expect(output).toContain('mergeClass')
    // Both branches should have a mergeClass call (excludes import line)
    const callCount = (output.match(/mergeClass\s*\(/g) ?? []).length
    expect(callCount).toBe(2)
  })

  it('does not inject import when no components are transformed', () => {
    const output = transform(`const x = 42`)
    expect(output).not.toContain('@liyang8246/solid-inheritattrs')
  })

  it('skips elements with spread attributes', () => {
    const output = transform(
      `function Card(props) { return <div {...props} class="card">{props.children}</div> }`,
    )
    expect(output).not.toContain('mergeClass')
  })
})

describe('basic class string forwarding', () => {
  it('forwards props.class for a single class on Card', () => {
    const output = transform(
      `function Card(props) { return <div class="card">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"card"')
  })

  it('preserves original class and forwards props.class for Button', () => {
    const output = transform(
      `function Button(props) { return <button class="btn">{props.children}</button> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"btn"')
  })

  it('forwards props.class with multiple space-separated classes', () => {
    const output = transform(
      `function Button(props) { return <button class="btn primary active">{props.children}</button> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"btn primary active"')
  })

  it('handles hyphenated class name on Panel', () => {
    const output = transform(
      `function Panel(props) { return <section class="my-component">{props.children}</section> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"my-component"')
  })

  it('forwards props.class for a single class on List', () => {
    const output = transform(
      `function List(props) { return <ul class="list">{props.children}</ul> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"list"')
  })

  it('preserves multiple classes on Header and forwards props.class', () => {
    const output = transform(
      `function Header(props) { return <header class="header title">{props.children}</header> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"header title"')
  })

  it('handles hyphenated class on Sidebar', () => {
    const output = transform(
      `function Sidebar(props) { return <aside class="side-bar">{props.children}</aside> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"side-bar"')
  })

  it('forwards props.class for a single class on Modal', () => {
    const output = transform(
      `function Modal(props) { return <div class="modal">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"modal"')
  })

  it('handles mixed classes including hyphenated tokens on NavItem', () => {
    const output = transform(
      `function NavItem(props) { return <li class="nav-item active">{props.children}</li> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"nav-item active"')
  })

  it('preserves original class and forwards props.class for Avatar', () => {
    const output = transform(
      `function Avatar(props) { return <img class="avatar" /> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"avatar"')
  })
})

describe('solid-inheritattrs — no class attribute on root element', () => {
  it('forwards props.class when root has only children and no attributes', () => {
    const output = transform(
      `function Card(props) { return <div>{props.children}</div> }`,
    )
    expect(output).toContain('props.class')
    expect(output).toContain('mergeClass')
  })

  it('forwards props.class when root has id and role but no class', () => {
    const output = transform(
      `function Region(props) { return <div id="main" role="region">{props.children}</div> }`,
    )
    expect(output).toContain('props.class')
    expect(output).toContain('mergeClass')
    // other attributes are preserved untouched
    expect(output).toContain('id="main"')
    expect(output).toContain('role="region"')
  })

  it('forwards props.class when root has style but no class', () => {
    const output = transform(
      `function Card(props) { return <div style={{ color: 'red' }}>{props.children}</div> }`,
    )
    // no class attribute → class forwarding is added
    expect(output).toContain('props.class')
    expect(output).toContain('mergeClass')
    // existing style is merged with props.style (both preserved)
    expect(output).toContain('props.style')
    expect(output).toContain('mergeStyle')
    expect(output).toContain('color')
    expect(output).toContain('red')
  })

  it('forwards props.class when root has an event handler but no class', () => {
    const output = transform(
      `function Button(props) { return <button onClick={props.onClick}>{props.children}</button> }`,
    )
    expect(output).toContain('props.class')
    expect(output).toContain('mergeClass')
    // event handler is preserved
    expect(output).toContain('onClick')
    expect(output).toContain('props.onClick')
  })

  it('forwards props.class for arrow function root without class', () => {
    const output = transform(
      `const Badge = (props) => <span>{props.children}</span>`,
    )
    expect(output).toContain('props.class')
    expect(output).toContain('mergeClass')
    expect(output).toContain('<span')
  })

  it('forwards props.class when root has data attributes but no class', () => {
    const output = transform(
      `function Card(props) { return <div data-testid="card">{props.children}</div> }`,
    )
    expect(output).toContain('props.class')
    expect(output).toContain('mergeClass')
    expect(output).toContain('data-testid="card"')
  })

  it('forwards props.class for self-closing root with no attributes', () => {
    const output = transform(
      `function Field(props) { return <input /> }`,
    )
    expect(output).toContain('props.class')
    expect(output).toContain('mergeClass')
  })

  it('forwards props.class for logical expression root without class', () => {
    const output = transform(
      `function Card(props) { return props.cond && <div>{props.children}</div> }`,
    )
    expect(output).toContain('props.class')
    expect(output).toContain('mergeClass')
  })

  it('props.class appears in output even though no original class existed', () => {
    const output = transform(
      `function Card(props) { return <div id="x" aria-label="card">{props.children}</div> }`,
    )
    // explicitly: the forwarded reference must be present despite no class attr
    expect(output).toMatch(/props\.class/)
    expect(output).toContain('mergeClass')
    // original attributes remain
    expect(output).toContain('id="x"')
    expect(output).toContain('aria-label="card"')
  })

  it('forwards props.class to both branches of a ternary when neither has class', () => {
    const output = transform(
      `function Card(props) { return props.cond ? <div>A</div> : <span>B</span> }`,
    )
    expect(output).toContain('props.class')
    expect(output).toContain('mergeClass')
    // two root elements → two mergeClass calls
    const callCount = (output.match(/mergeClass\s*\(/g) ?? []).length
    expect(callCount).toBe(2)
  })
})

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

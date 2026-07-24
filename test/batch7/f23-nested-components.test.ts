import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, transform } from '../_helpers'

// These tests cover components that contain *nested* functions: helpers,
// render callbacks, slot/render-prop functions, factories, and recursive
// child components. In every case the nested function is deliberately
// written so it does NOT qualify for forwarding (no params, a destructured
// param, a non-JSX return, or a non-DOM root). The boundary is the point:
// mergeClass must be called exactly once — for the top-level component's
// DOM root — and never for the nested functions.

describe('nested component patterns — only the top-level DOM root is forwarded', () => {
  // 1. Inner function declaration with no params (helper returning JSX).
  it('skips a no-param inner helper function declaration (1 merge)', () => {
    const output = transform(
      `function Card(props) { function helper() { return <div class="h"/> }; return <div class="card">{helper()}</div> }`,
    )
    expect(output).toContain('_mergeClass("card"')
    expect(output).toContain('props.class')
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('class="h"')
    expect(output).not.toContain('_mergeClass("h"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  // 2. Inner function declaration with identifier param but no JSX return.
  it('skips an inner helper that returns a CallExpression instead of JSX (1 merge)', () => {
    const output = transform(
      `function Card(props) { function fmt(x) { return String(x) }; return <div class="card">{fmt(props.n)}</div> }`,
    )
    expect(output).toContain('_mergeClass("card"')
    expect(output).toContain('props.class')
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).not.toContain('x.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  // 3. Inner arrow assigned to const with no params, returning JSX.
  it('skips a no-param inner arrow const that returns JSX (1 merge)', () => {
    const output = transform(
      `function Card(props) { const badge = () => <span class="badge"/>; return <div class="card">{badge()}</div> }`,
    )
    expect(output).toContain('_mergeClass("card"')
    expect(output).toContain('props.class')
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('class="badge"')
    expect(output).not.toContain('_mergeClass("badge"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  // 4. Inner arrow with identifier param, returns a member access (no JSX).
  it('skips an inner arrow that returns a member access (1 merge)', () => {
    const output = transform(
      `function Card(props) { const getTitle = (x) => x.title; return <div class="card">{getTitle(props)}</div> }`,
    )
    expect(output).toContain('_mergeClass("card"')
    expect(output).toContain('props.class')
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).not.toContain('x.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  // 5. Inner arrow with identifier param, block body with no return statement.
  it('skips an inner arrow handler with a block body and no return (1 merge)', () => {
    const output = transform(
      `function Card(props) { const log = (x) => { console.log(x) }; return <div class="card" onMouseMove={log}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass("card"')
    expect(output).toContain('props.class')
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).not.toContain('x.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })
})

describe('map callbacks returning JSX but not qualifying for forwarding', () => {
  // 6. map callback with no params returning a DOM element.
  it('skips a no-param map callback that returns JSX (1 merge)', () => {
    const output = transform(
      `function List(props) { return <div class="list">{props.items.map(() => <li class="item"/>)}</div> }`,
    )
    expect(output).toContain('_mergeClass("list"')
    expect(output).toContain('props.class')
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('class="item"')
    expect(output).not.toContain('_mergeClass("item"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  // 7. map callback with a destructured param.
  it('skips a map callback with a destructured param (1 merge)', () => {
    const output = transform(
      `function List(props) { return <div class="list">{props.items.map(({id, name}) => <li class="item">{name}</li>)}</div> }`,
    )
    expect(output).toContain('_mergeClass("list"')
    expect(output).toContain('props.class')
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).not.toContain('name.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  // 8. map callback with identifier param returning a non-DOM component.
  it('skips a map callback returning a non-DOM component (1 merge)', () => {
    const output = transform(
      `function List(props) { return <div class="list">{props.items.map(i => <Row data={i}/>)}</div> }`,
    )
    expect(output).toContain('_mergeClass("list"')
    expect(output).toContain('props.class')
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).not.toContain('i.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  // 9. filter callback returning a boolean (no JSX at all).
  it('skips a filter callback returning a boolean (1 merge)', () => {
    const output = transform(
      `function List(props) { return <div class="list">{props.items.filter(i => i.active)}</div> }`,
    )
    expect(output).toContain('_mergeClass("list"')
    expect(output).toContain('props.class')
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).not.toContain('i.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  // 10. map callback with an AssignmentPattern whose left is an ObjectPattern.
  it('skips a map callback with a destructured default param (1 merge)', () => {
    const output = transform(
      `function List(props) { return <div class="list">{props.items.map(({id} = {}) => <li class="item">{id}</li>)}</div> }`,
    )
    expect(output).toContain('_mergeClass("list"')
    expect(output).toContain('props.class')
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).not.toContain('id.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })
})

describe('control-flow children (For / Show / Switch) inside the root', () => {
  // 11. For callback with no params.
  it('skips a no-param For callback (1 merge)', () => {
    const output = transform(
      `function Grid(props) { return <div class="grid"><For each={props.items}>{() => <li class="cell"/>}</For></div> }`,
    )
    expect(output).toContain('_mergeClass("grid"')
    expect(output).toContain('props.class')
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('class="cell"')
    expect(output).not.toContain('_mergeClass("cell"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  // 12. For callback with a destructured param.
  it('skips a For callback with a destructured param (1 merge)', () => {
    const output = transform(
      `function Grid(props) { return <div class="grid"><For each={props.items}>{({id}) => <li class="cell">{id}</li>}</For></div> }`,
    )
    expect(output).toContain('_mergeClass("grid"')
    expect(output).toContain('props.class')
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).not.toContain('id.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  // 13. For callback returning a non-DOM Show (silently skipped when nested).
  it('silently skips a For callback returning a non-DOM Show (1 merge)', () => {
    const output = transform(
      `function Grid(props) { return <div class="grid"><For each={props.items}>{(item) => <Show when={item.x}><li class="cell">{item.name}</li></Show>}</For></div> }`,
    )
    expect(output).toContain('_mergeClass("grid"')
    expect(output).toContain('props.class')
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('class="cell"')
    expect(output).not.toContain('item.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  // 14. Show as a child element (not the root) with no nested functions.
  it('forwards only the root when a Show is a child (1 merge)', () => {
    const output = transform(
      `function Panel(props) { return <div class="panel"><Show when={props.open}>{props.children}</Show></div> }`,
    )
    expect(output).toContain('_mergeClass("panel"')
    expect(output).toContain('props.class')
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  // 15. Show + Switch/Match children (control-flow components, no callbacks).
  it('forwards only the root with Show and Switch children (1 merge)', () => {
    const output = transform(
      `function Panel(props) { return <div class="panel"><Show when={props.open}>{props.children}</Show><Switch fallback="none"><Match when={props.x}>x</Match></Switch></div> }`,
    )
    expect(output).toContain('_mergeClass("panel"')
    expect(output).toContain('props.class')
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  // 16. Nested For inside For, both callbacks with no params.
  it('skips nested For callbacks with no params (1 merge)', () => {
    const output = transform(
      `function Grid(props) { return <div class="grid"><For each={props.rows}>{() => <tr class="row"><For each={props.cols}>{() => <td class="col"/>}</For></tr>}</For></div> }`,
    )
    expect(output).toContain('_mergeClass("grid"')
    expect(output).toContain('props.class')
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('class="row"')
    expect(output).toContain('class="col"')
    expect(output).not.toContain('_mergeClass("row"')
    expect(output).not.toContain('_mergeClass("col"')
    expect(countMergeClassCalls(output)).toBe(1)
  })
})

describe('nested component calls and inline render functions', () => {
  // 17. Component calls as children (Header/Main/Footer), no nested defs.
  it('forwards only the root when children are component calls (1 merge)', () => {
    const output = transform(
      `function App(props) { return <div class="app"><Header /><Main>{props.children}</Main><Footer /></div> }`,
    )
    expect(output).toContain('_mergeClass("app"')
    expect(output).toContain('props.class')
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  // 18. Child component with a spread — the spread is on the child, not root.
  it('forwards the root and leaves a spread on a child component alone (1 merge)', () => {
    const output = transform(
      `function App(props) { return <div class="app"><Header {...props} /></div> }`,
    )
    expect(output).toContain('_mergeClass("app"')
    expect(output).toContain('props.class')
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('{...props}')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  // 19. Inline render arrow with no params.
  it('skips a no-param inline render arrow (1 merge)', () => {
    const output = transform(
      `function Card(props) { const renderTitle = () => <h1 class="title">{props.title}</h1>; return <div class="card">{renderTitle()}</div> }`,
    )
    expect(output).toContain('_mergeClass("card"')
    expect(output).toContain('props.class')
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('class="title"')
    expect(output).not.toContain('_mergeClass("title"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  // 20. Inline render arrow with a destructured param.
  it('skips an inline render arrow with a destructured param (1 merge)', () => {
    const output = transform(
      `function Card(props) { const renderTitle = ({title}) => <h1 class="title">{title}</h1>; return <div class="card">{renderTitle(props)}</div> }`,
    )
    expect(output).toContain('_mergeClass("card"')
    expect(output).toContain('props.class')
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('class="title"')
    expect(output).not.toContain('title.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  // 21. Inline render function returning a non-DOM component.
  it('skips an inline render arrow returning a non-DOM component (1 merge)', () => {
    const output = transform(
      `function Card(props) { const renderIcon = (x) => <Icon name={x}/>; return <div class="card">{renderIcon(props.icon)}</div> }`,
    )
    expect(output).toContain('_mergeClass("card"')
    expect(output).toContain('props.class')
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).not.toContain('x.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  // 22. Inline render arrow with a block body and no return statement.
  it('skips an inline handler arrow with a block body and no return (1 merge)', () => {
    const output = transform(
      `function Card(props) { const track = (e) => { emit(e) }; return <div class="card" onClick={track}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass("card"')
    expect(output).toContain('props.class')
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).not.toContain('e.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })
})

describe('conditional rendering helpers', () => {
  // 23. Conditional helper with no params returning a ternary of DOM roots.
  it('skips a no-param conditional helper returning a ternary (1 merge)', () => {
    const output = transform(
      `function Card(props) { const renderBody = () => props.open ? <div class="open"/> : <div class="closed"/>; return <div class="card">{renderBody()}</div> }`,
    )
    expect(output).toContain('_mergeClass("card"')
    expect(output).toContain('props.class')
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('class="open"')
    expect(output).toContain('class="closed"')
    expect(output).not.toContain('_mergeClass("open"')
    expect(output).not.toContain('_mergeClass("closed"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  // 24. Conditional helper with a destructured param and a logical && DOM.
  it('skips a destructured conditional helper returning a logical (1 merge)', () => {
    const output = transform(
      `function Card(props) { const renderFooter = ({footer}) => footer && <footer class="ft">{footer}</footer>; return <div class="card">{renderFooter(props)}</div> }`,
    )
    expect(output).toContain('_mergeClass("card"')
    expect(output).toContain('props.class')
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('class="ft"')
    expect(output).not.toContain('footer.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  // 25. Conditional helper with identifier param, both branches non-DOM.
  it('silently skips a conditional helper whose branches are non-DOM (1 merge)', () => {
    const output = transform(
      `function Card(props) { const renderBody = (x) => x ? <Modal/> : <Dialog/>; return <div class="card">{renderBody(props)}</div> }`,
    )
    expect(output).toContain('_mergeClass("card"')
    expect(output).toContain('props.class')
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).not.toContain('x.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })
})

describe('list rendering without qualifying callbacks', () => {
  // 26. List built via a for-loop pushing JSX into an array.
  it('forwards only the root of a for-loop list builder (1 merge)', () => {
    const output = transform(
      `function List(props) { const items = []; for (let i = 0; i < props.n; i++) items.push(<li class="item">{i}</li>); return <ul class="list">{items}</ul> }`,
    )
    expect(output).toContain('_mergeClass("list"')
    expect(output).toContain('props.class')
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('class="item"')
    expect(output).not.toContain('_mergeClass("item"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  // 27. Array.from with a no-param callback returning JSX.
  it('skips an Array.from callback with no params (1 merge)', () => {
    const output = transform(
      `function List(props) { const arr = Array.from({length: props.n}, () => <li class="item"/>); return <ul class="list">{arr}</ul> }`,
    )
    expect(output).toContain('_mergeClass("list"')
    expect(output).toContain('props.class')
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('class="item"')
    expect(output).not.toContain('_mergeClass("item"')
    expect(countMergeClassCalls(output)).toBe(1)
  })
})

describe('recursive child components', () => {
  // 28. Recursive component: map callback renders <Tree> (non-DOM) children.
  it('skips a recursive map callback returning a self component call (1 merge)', () => {
    const output = transform(
      `function Tree(props) { return <div class="tree">{props.nodes.map(n => <Tree node={n}/>)}</div> }`,
    )
    expect(output).toContain('_mergeClass("tree"')
    expect(output).toContain('props.class')
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).not.toContain('n.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  // 29. Recursive component wrapped in Show (callback returns non-DOM).
  it('skips a recursive map callback returning a Show-wrapped self call (1 merge)', () => {
    const output = transform(
      `function Tree(props) { return <div class="tree">{props.nodes.map(n => <Show when={n}><Tree node={n}/></Show>)}</div> }`,
    )
    expect(output).toContain('_mergeClass("tree"')
    expect(output).toContain('props.class')
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).not.toContain('n.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })
})

describe('factory, render-prop, and slot patterns', () => {
  // 30. Factory: a function returning a function returning JSX (none qualify).
  it('skips a factory function and its returned arrow (1 merge)', () => {
    const output = transform(
      `function Field(props) { const makeInput = (type) => () => <input class={type}/>; return <div class="field">{makeInput(props.type)()}</div> }`,
    )
    expect(output).toContain('_mergeClass("field"')
    expect(output).toContain('props.class')
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).not.toContain('type.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  // 31. Render prop: component calls props.render(...) — no nested defs.
  it('forwards only the root of a render-prop consumer (1 merge)', () => {
    const output = transform(
      `function Container(props) { return <div class="container">{props.render(props.data)}</div> }`,
    )
    expect(output).toContain('_mergeClass("container"')
    expect(output).toContain('props.class')
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  // 32. Slot pattern: a no-param helper exposes props.children.
  it('skips a no-param slot helper exposing children (1 merge)', () => {
    const output = transform(
      `function Layout(props) { const slot = () => props.children; return <div class="layout">{slot()}</div> }`,
    )
    expect(output).toContain('_mergeClass("layout"')
    expect(output).toContain('props.class')
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).not.toContain('slot.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })
})

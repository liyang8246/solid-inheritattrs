import { describe, expect, it } from 'vitest'
import { transform } from '../blackbox/_helpers'

// Count mergeClass(...) calls in the transformed output. The babel plugin
// generates a uid identifier (`_mergeClass`) via generateUidIdentifier, so
// matching the bare `mergeClass(` substring catches it regardless of prefix.
function countMC(output: string): number {
  return (output.match(/mergeClass\s*\(/g) ?? []).length
}

// The plugin visits EVERY FunctionDeclaration | FunctionExpression |
// ArrowFunctionExpression and transforms each one independently. A function is
// forwarded when:
//   1. it has at least one parameter,
//   2. the first param is a plain Identifier (or an AssignmentPattern whose
//      left is an Identifier),
//   3. its trailing return (or expression body for arrows) yields at least one
//      DOM JSX root — direct element, ternary branch, or logical `&&` right.
// Nested functions use their OWN param name (e.g. `i.class`), never the outer
// component's. Functions returning CallExpressions, member access, booleans,
// or only non-DOM roots collect zero DOM elements and are silently skipped.

describe('nested functions inside components are independently transformed', () => {
  // 1. C returns a CallExpression (.map()), not JSX, so C is NOT forwarded.
  //    Only the map callback (identifier `i`) returning a DOM root is forwarded.
  it('map callback is forwarded but the wrapping component returning .map() is not (1 merge)', () => {
    const output = transform(`function C(props){return props.items.map(i => <div class="item">{i}</div>)}`)
    expect(countMC(output)).toBe(1)
    expect(output).toContain('i.class')
    expect(output).not.toContain('props.class')
  })

  // 2. C returns a DOM root; the map callback inside it also returns a DOM root.
  it('a DOM root wrapping a map callback forwards both roots (2 merges)', () => {
    const output = transform(`function C(props){return <div class="c">{props.items.map(i => <li class="item">{i}</li>)}</div>}`)
    expect(countMC(output)).toBe(2)
    expect(output).toContain('props.class')
    expect(output).toContain('i.class')
  })

  // 3. A nested function declaration with its own identifier param is forwarded.
  it('nested helper function declaration with identifier param is forwarded (2 merges)', () => {
    const output = transform(`function C(props){function Inner(p){return <div class="inner">{p.x}</div>};return <div class="c">{<Inner/>}</div>}`)
    expect(countMC(output)).toBe(2)
    expect(output).toContain('props.class')
    expect(output).toContain('p.class')
  })

  // 4. A nested arrow assigned to a const, with an identifier param, is forwarded.
  it('nested helper arrow with identifier param is forwarded (2 merges)', () => {
    const output = transform(`function C(props){const Inner = (p) => <div class="inner">{p.x}</div>;return <div class="c">{<Inner/>}</div>}`)
    expect(countMC(output)).toBe(2)
    expect(output).toContain('props.class')
    expect(output).toContain('p.class')
  })

  // 5. A nested arrow with NO params is never forwarded — only the root is.
  it('nested helper arrow without params is skipped (1 merge)', () => {
    const output = transform(`function C(props){const h = () => <div class="h"/>;return <div class="c">{h()}</div>}`)
    expect(countMC(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).not.toContain('h.class')
  })

  // 6. A nested function declaration with NO params is never forwarded.
  it('nested helper function declaration without params is skipped (1 merge)', () => {
    const output = transform(`function C(props){function h(){return <div class="h"/>};return <div class="c">{h()}</div>}`)
    expect(countMC(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).not.toContain('h.class')
  })

  // 7. An event handler with an identifier param but a non-JSX return (block
  //    body with no return statement) is skipped.
  it('event handler with no JSX return is skipped (1 merge)', () => {
    const output = transform(`function C(props){const fn = (e) => {e.preventDefault()};return <div class="c" onClick={fn}>{props.children}</div>}`)
    expect(countMC(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).not.toContain('e.class')
  })

  // 8. The handler returns JSX, but it is a non-DOM root (<Modal>). Nested
  //    functions silently skip non-DOM roots, collecting zero DOM elements, so
  //    the handler is NOT forwarded. Only the root div is.
  it('event handler returning a non-DOM root is silently skipped (1 merge)', () => {
    const output = transform(`function C(props){const fn = (e) => <Modal data={e}/>;return <div class="c" onClick={fn}>{props.children}</div>}`)
    expect(countMC(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).not.toContain('e.class')
  })

  // 9. Two nested helper arrows, each with an identifier param, plus the root.
  it('two nested helper arrows are both forwarded alongside the root (3 merges)', () => {
    const output = transform(`function C(props){const a = (p) => <div class="a"/>;const b = (p) => <div class="b"/>;return <div class="c">{a(props)}{b(props)}</div>}`)
    expect(countMC(output)).toBe(3)
    expect(output).toContain('props.class')
    expect(output).toContain('p.class')
  })

  // 10. Deeply nested arrows: the root, `a`, and the arrow declared inside `a`.
  it('deeply nested arrows are all independently forwarded (3 merges)', () => {
    const output = transform(`function C(props){const a = (p) => {const b = (q) => <div class="b">{q.x}</div>;return <div class="a">{b(p)}</div>};return <div class="c">{a(props)}</div>}`)
    expect(countMC(output)).toBe(3)
    expect(output).toContain('props.class')
    expect(output).toContain('p.class')
    expect(output).toContain('q.class')
  })

  // 11. A map callback with two params uses the FIRST param name (item.class).
  it('map callback with index param forwards on the first param name (2 merges)', () => {
    const output = transform(`function C(props){return <div class="c">{props.items.map((item, idx) => <li class="item">{idx}: {item}</li>)}</div>}`)
    expect(countMC(output)).toBe(2)
    expect(output).toContain('props.class')
    expect(output).toContain('item.class')
  })

  // 12. filter callback returns a boolean (no JSX) so it is skipped; only the
  //     map callback and the root are forwarded.
  it('filter callback returning boolean is skipped while map callback is forwarded (2 merges)', () => {
    const output = transform(`function C(props){return <div class="c">{props.items.filter(x => x.active).map(i => <li class="item">{i.name}</li>)}</div>}`)
    expect(countMC(output)).toBe(2)
    expect(output).toContain('props.class')
    expect(output).toContain('i.class')
    expect(output).not.toContain('x.class')
  })

  // 13. The map callback returns a ternary; BOTH branches are DOM roots, so
  //     both are forwarded, plus the root <ul>.
  it('ternary inside a map callback forwards both branches (3 merges)', () => {
    const output = transform(`function C(props){return <ul class="c">{props.items.map(i => i.active ? <li class="active">{i.name}</li> : <li class="inactive">{i.name}</li>)}</ul>}`)
    expect(countMC(output)).toBe(3)
    expect(output).toContain('props.class')
    expect(output).toContain('i.class')
  })

  // 14. The For callback returns <Show> (non-DOM). As a nested function it is
  //     silently skipped (zero DOM elements collected). Only the root survives.
  it('a For callback returning a non-DOM Show is silently skipped (1 merge)', () => {
    const output = transform(`function C(props){return <div class="c"><For each={props.items}>{(item) => <Show when={item.x}><li class="item">{item.name}</li></Show>}</For></div>}`)
    expect(countMC(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).not.toContain('item.class')
  })

  // 15. Two sibling <For> loops, each callback forwarded on its own param.
  it('two sibling For callbacks are both forwarded (3 merges)', () => {
    const output = transform(`function C(props){return <div class="c"><For each={a}>{(x) => <li class="x">{x}</li>}</For><For each={b}>{(y) => <li class="y">{y}</li>}</For></div>}`)
    expect(countMC(output)).toBe(3)
    expect(output).toContain('props.class')
    expect(output).toContain('x.class')
    expect(output).toContain('y.class')
  })

  // 16. A <For> nested inside another <For>'s callback: root + row + col.
  it('nested For inside For forwards root and both callbacks (3 merges)', () => {
    const output = transform(`function C(props){return <div class="c"><For each={rows}>{(row) => <tr class="row"><For each={cols}>{(col) => <td class="col">{col}</td>}</For></tr>}</For></div>}`)
    expect(countMC(output)).toBe(3)
    expect(output).toContain('props.class')
    expect(output).toContain('row.class')
    expect(output).toContain('col.class')
  })

  // 17. renderRow is referenced but not defined in this module; it is a
  //     separate function. Only C's root is forwarded.
  it('component calling an external renderRow only forwards its own root (1 merge)', () => {
    const output = transform(`function C(props){return <div class="c">{renderRow(props)}</div>}`)
    expect(countMC(output)).toBe(1)
    expect(output).toContain('props.class')
  })

  // 18. A callback with a destructured param (ObjectPattern) is not forwarded.
  it('a For callback with destructured param is skipped (1 merge)', () => {
    const output = transform(`function C(props){return <div class="c"><For each={items}>{({ id, name }) => <li class="item">{name}</li>}</For></div>}`)
    expect(countMC(output)).toBe(1)
    expect(output).toContain('props.class')
  })

  // 19. A callback with no params is not forwarded.
  it('a For callback with no param is skipped (1 merge)', () => {
    const output = transform(`function C(props){return <div class="c"><For each={items}>{() => <li class="item"/>}</For></div>}`)
    expect(countMC(output)).toBe(1)
    expect(output).toContain('props.class')
  })

  // 20. A callback whose param is an AssignmentPattern (item = {}) with an
  //     Identifier left is forwarded, using that identifier's name.
  it('a For callback with an AssignmentPattern default param is forwarded (2 merges)', () => {
    const output = transform(`function C(props){return <div class="c"><For each={items}>{(item = {}) => <li class="item">{item.name}</li>}</For></div>}`)
    expect(countMC(output)).toBe(2)
    expect(output).toContain('props.class')
    expect(output).toContain('item.class')
  })
})

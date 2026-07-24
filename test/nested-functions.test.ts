import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countRuntimeImports, transform } from './_helpers'

// Count mergeClass(...) call sites in the transformed output. The babel plugin
// generates a uid identifier (`_mergeClass`) via generateUidIdentifier, so
// matching the bare `mergeClass(` substring catches it regardless of the exact
// prefix. Each forwarded DOM root contributes exactly one call site.
function countMC(output: string): number {
  return (output.match(/mergeClass\s*\(/g) ?? []).length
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

describe('files containing multiple component functions', () => {
  // The visitor walks EVERY FunctionDeclaration | FunctionExpression |
  // ArrowFunctionExpression in the file. Each is independently checked for a
  // props param + root JSX, and forwarded when eligible. The runtime import is
  // injected exactly once for the whole file, no matter how many components
  // are transformed. A top-level function with a non-DOM root throws,
  // aborting the entire transform.

  // 1. 2 function declarations, both DOM root -> 2 mergeClass, 1 import.
  it('transforms two function declarations, both with DOM roots (2 mergeClass, 1 import)', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{props.children}</div> }
function Badge(props) { return <div class="b">{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(2)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
  })

  // 2. 3 function declarations, all DOM root -> 3 mergeClass, 1 import.
  it('transforms three function declarations, all with DOM roots (3 mergeClass, 1 import)', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{props.children}</div> }
function Badge(props) { return <div class="b">{props.children}</div> }
function Tag(props) { return <div class="t">{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(3)
    expect(countRuntimeImports(output)).toBe(1)
  })

  // 3. 5 function declarations, all DOM root -> 5 mergeClass, 1 import.
  it('transforms five function declarations, all with DOM roots (5 mergeClass, 1 import)', () => {
    const output = transform(
      `function A(props) { return <div class="a">{props.children}</div> }
function B(props) { return <div class="b">{props.children}</div> }
function C(props) { return <div class="c">{props.children}</div> }
function D(props) { return <div class="d">{props.children}</div> }
function E(props) { return <div class="e">{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(5)
    expect(countRuntimeImports(output)).toBe(1)
  })

  // 4. Mix of function decl + arrow const -> both forwarded, 1 import.
  it('transforms a function declaration and an arrow const together (2 mergeClass, 1 import)', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{props.children}</div> }
const Button = (props) => <button class="b">{props.children}</button>`,
    )
    expect(countMC(output)).toBe(2)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
  })

  // 5. 2 components with different param names -> uses correct param name each.
  it('uses each component own props parameter name when forwarding', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{props.children}</div> }
function Badge(attrs) { return <span class="b">{attrs.children}</span> }`,
    )
    expect(countMC(output)).toBe(2)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('attrs.class')
  })

  // 6. Component A forwarded + Component B no props -> only A forwarded.
  it('forwards the component with props and skips the component without params', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{props.children}</div> }
function Helper() { return <div>no props</div> }`,
    )
    expect(countMC(output)).toBe(1)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
    // Helper has no params -> its root is left untouched, no merge call.
    expect(output).toContain('no props')
  })

  // 7. Component A forwarded + Component B no return -> only A forwarded.
  it('forwards the component with a return and skips the component with no return', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{props.children}</div> }
function SideEffect(props) { console.log(props) }`,
    )
    expect(countMC(output)).toBe(1)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
    // SideEffect has no return statement -> no root JSX collected -> skipped.
    expect(output).toContain('console.log(props)')
  })

  // 8. Component A DOM root + Component B non-DOM root (top-level) -> THROWS.
  it('throws when a second top-level component returns a non-DOM root', () => {
    const code = `function Card(props) { return <div class="c">{props.children}</div> }
function Bad(props) { return <Show>{props.children}</Show> }`
    expect(() => transform(code)).toThrow(/non-DOM/)
    expect(() => transform(code)).toThrow(/Bad/)
  })

  // 9. 3 arrows, all DOM root -> 3 mergeClass.
  it('transforms three arrow consts, all with DOM roots (3 mergeClass, 1 import)', () => {
    const output = transform(
      `const A = (props) => <div class="a">{props.children}</div>
const B = (props) => <div class="b">{props.children}</div>
const C = (props) => <div class="c">{props.children}</div>`,
    )
    expect(countMC(output)).toBe(3)
    expect(countRuntimeImports(output)).toBe(1)
  })

  // 10. Component + helper function (no props) -> only component forwarded.
  it('forwards only the component, not a sibling helper without params', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{props.children}</div> }
function helper() { return 42 }`,
    )
    expect(countMC(output)).toBe(1)
    expect(countRuntimeImports(output)).toBe(1)
    // The non-component helper code is preserved verbatim.
    expect(output).toContain('function helper')
    expect(output).toContain('42')
  })

  // 11. 2 components with different root tags (div, span) -> both forwarded.
  it('forwards two components with different root tags (div and span)', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{props.children}</div> }
function Tag(props) { return <span class="t">{props.children}</span> }`,
    )
    expect(countMC(output)).toBe(2)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('<div')
    expect(output).toContain('<span')
  })

  // 12. Component with nested For callback -> both forwarded (2 mergeClass).
  it('forwards a component root and its nested For render callback (2 mergeClass, 1 import)', () => {
    const output = transform(
      `function List(props) {
  return <div class="list"><For each={props.items}>{(item) => <li class="item">{item.name}</li>}</For></div>
}`,
    )
    expect(countMC(output)).toBe(2)
    expect(countRuntimeImports(output)).toBe(1)
    // The outer component uses props.class; the nested callback uses item.class.
    expect(output).toContain('props.class')
    expect(output).toContain('item.class')
  })

  // 13. Two components each with nested For -> 4 mergeClass, 1 import.
  it('forwards two components each with a nested For callback (4 mergeClass, 1 import)', () => {
    const output = transform(
      `function ListA(props) {
  return <div class="a"><For each={props.items}>{(item) => <li class="ia">{item.name}</li>}</For></div>
}
function ListB(props) {
  return <div class="b"><For each={props.items}>{(item) => <li class="ib">{item.name}</li>}</For></div>
}`,
    )
    expect(countMC(output)).toBe(4)
    expect(countRuntimeImports(output)).toBe(1)
  })

  // 14. Three components with ternary returns (2 branches each) -> 6 mergeClass.
  it('forwards both branches of a ternary for three components (6 mergeClass, 1 import)', () => {
    const output = transform(
      `function A(props) { return props.cond ? <div class="a1"/> : <div class="a2"/> }
function B(props) { return props.cond ? <div class="b1"/> : <div class="b2"/> }
function C(props) { return props.cond ? <div class="c1"/> : <div class="c2"/> }`,
    )
    expect(countMC(output)).toBe(6)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('"a1"')
    expect(output).toContain('"c2"')
  })

  // 15. Component A + non-component code (const x = 42) -> 1 mergeClass, code preserved.
  it('preserves non-component top-level code alongside a single component', () => {
    const output = transform(
      `const x = 42
function Card(props) { return <div class="c">{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(1)
    expect(countRuntimeImports(output)).toBe(1)
    // The unrelated const declaration survives untouched.
    expect(output).toContain('const x = 42')
  })

  // 16. Two components with imports preserved -> both forwarded, imports intact.
  it('preserves user imports while forwarding two components (2 mergeClass, 1 import)', () => {
    const output = transform(
      `import { createSignal } from 'solid-js'
import { mergeProps } from 'solid-js'
function Card(props) { return <div class="c">{props.children}</div> }
function Button(props) { return <button class="b">{props.children}</button> }`,
    )
    expect(countMC(output)).toBe(2)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('createSignal')
    expect(output).toContain('mergeProps')
    expect(output).toContain('solid-js')
  })

  // 17. Component with default export + named export -> both forwarded, 1 import.
  it('forwards a default-exported and a named-exported component (2 mergeClass, 1 import)', () => {
    const output = transform(
      `export default function Card(props) { return <div class="c">{props.children}</div> }
export function Button(props) { return <button class="b">{props.children}</button> }`,
    )
    expect(countMC(output)).toBe(2)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('export default')
    expect(output).toContain('export function Button')
  })

  // 18. 10 components (stress test) -> 10 mergeClass, 1 import.
  it('transforms ten component function declarations (10 mergeClass, 1 import)', () => {
    const code = Array.from(
      { length: 10 },
      (_, i) => `function Comp${i}(props) { return <div class="c${i}">{props.children}</div> }`,
    ).join('\n')
    const output = transform(code)
    expect(countMC(output)).toBe(10)
    expect(countRuntimeImports(output)).toBe(1)
  })

  // 19. Two components, one with spread (skip) + one normal -> 1 mergeClass, 1 import.
  it('skips the component with a spread root and forwards the normal one (1 mergeClass, 1 import)', () => {
    const output = transform(
      `function Card(props) { return <div {...props}>x</div> }
function Button(props) { return <button class="b">{props.children}</button> }`,
    )
    expect(countMC(output)).toBe(1)
    expect(countRuntimeImports(output)).toBe(1)
    // The spread root is left untouched (user is manually managing props).
    expect(output).toContain('{...props}')
    expect(output).toContain('props.class')
  })

  // 20. Three components, middle one throws -> entire transform throws.
  it('aborts the whole transform when the middle of three components has a non-DOM root', () => {
    const code = `function A(props) { return <div class="a">{props.children}</div> }
function B(props) { return <Show>{props.children}</Show> }
function C(props) { return <div class="c">{props.children}</div> }`
    expect(() => transform(code)).toThrow(/non-DOM/)
    expect(() => transform(code)).toThrow(/B/)
  })
})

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

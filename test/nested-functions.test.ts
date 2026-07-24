import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, transform } from './_helpers'

const mc = countMergeClassCalls
const ms = countMergeStyleCalls

// The babel plugin visits FunctionDeclaration | FunctionExpression |
// ArrowFunctionExpression. For every function with a props-like identifier
// param (identifier or AssignmentPattern with identifier left), it collects
// root JSX from direct return statements (or an arrow expression body) and
// forwards class/style onto each DOM root element.
//
// Nested functions are visited too — the babel traversal descends into child
// nodes automatically. A nested function with an identifier param that
// returns JSX directly is forwarded as well; a nested function with no params,
// destructured params, or a non-JSX return (CallExpression, MemberExpression,
// array, object) is skipped. Only top-level functions throw on non-DOM roots;
// nested functions silently skip non-DOM roots.
//
// These 64 tests (16 patterns × 4) assert exact merge-call counts to verify
// how many forwards occur when functions are nested inside one another.

describe('pattern 1: helper function with no JSX return — only top-level forwarded', () => {
  it('helper returning a member expression — outer forwarded, helper skipped', () => {
    const out = transform(`const Comp = (props) => { const helper = (item) => item.value; return <div class="c">x</div> }`)
    expect(mc(out)).toBe(1)
    expect(ms(out)).toBe(1)
  })

  it('helper returning a binary expression — outer forwarded, helper skipped', () => {
    const out = transform(`const Comp = (props) => { const calc = (n) => n + 1; return <span class="s">y</span> }`)
    expect(mc(out)).toBe(1)
    expect(ms(out)).toBe(1)
  })

  it('named function with helper returning a call expression — outer forwarded, helper skipped', () => {
    const out = transform(`function Comp(props) { const fn = (x) => x.toString(); return <div class="c">z</div> }`)
    expect(mc(out)).toBe(1)
    expect(ms(out)).toBe(1)
  })

  it('helper returning a call expression — outer forwarded, helper skipped', () => {
    const out = transform(`const Comp = (props) => { const h = (item) => doStuff(item); return <div class="c">x</div> }`)
    expect(mc(out)).toBe(1)
    expect(ms(out)).toBe(1)
  })
})

describe('pattern 2: map callback returning JSX — callback forwarded too', () => {
  it('arrow expression-body map callback over items — both forwarded', () => {
    const out = transform(`const Comp = (props) => <div class="c">{props.items.map(item => <span class="s">{item.label}</span>)}</div>`)
    expect(mc(out)).toBe(2)
    expect(ms(out)).toBe(2)
  })

  it('map callback over a list with a different param name — both forwarded', () => {
    const out = transform(`const Comp = (props) => <ul class="u">{props.list.map(entry => <li class="l">{entry.t}</li>)}</ul>`)
    expect(mc(out)).toBe(2)
    expect(ms(out)).toBe(2)
  })

  it('named function wrapping a map callback — both forwarded', () => {
    const out = transform(`function Comp(props) { return <div class="c">{props.rows.map(row => <p class="p">{row.x}</p>)}</div> }`)
    expect(mc(out)).toBe(2)
    expect(ms(out)).toBe(2)
  })

  it('map callback with a block body returning JSX — both forwarded', () => {
    const out = transform(`const Comp = (props) => <div class="c">{props.items.map(item => { return <span class="s">{item.label}</span> })}</div>`)
    expect(mc(out)).toBe(2)
    expect(ms(out)).toBe(2)
  })
})

describe('pattern 3: For/Show children as plain JSX — not separately forwarded', () => {
  it('show child as plain JSX — only the outer div forwarded', () => {
    const out = transform(`const Comp = (props) => <div class="c"><Show when={props.show}><span class="s">x</span></Show></div>`)
    expect(mc(out)).toBe(1)
    expect(ms(out)).toBe(1)
  })

  it('show with two plain JSX children — only the outer div forwarded', () => {
    const out = transform(`const Comp = (props) => <div class="c"><Show when={props.show}><span class="s">a</span><b class="b">b</b></Show></div>`)
    expect(mc(out)).toBe(1)
    expect(ms(out)).toBe(1)
  })

  it('for with static (non-callback) JSX children — only the outer div forwarded', () => {
    const out = transform(`const Comp = (props) => <div class="c"><For each={props.items}><span class="s">static</span></For></div>`)
    expect(mc(out)).toBe(1)
    expect(ms(out)).toBe(1)
  })

  it('nested Show wrapping For with static children — only the outer div forwarded', () => {
    const out = transform(`const Comp = (props) => <div class="c"><Show when={props.a}><For each={props.items}><span class="s">s</span></For></Show></div>`)
    expect(mc(out)).toBe(1)
    expect(ms(out)).toBe(1)
  })
})

describe('pattern 4: inline render function — render fn forwarded too', () => {
  it('arrow render function returning an li — both forwarded', () => {
    const out = transform(`const Comp = (props) => { const renderRow = (entry) => <li class="row">{entry.text}</li>; return <ul class="list">{renderRow(props.row)}</ul> }`)
    expect(mc(out)).toBe(2)
    expect(ms(out)).toBe(2)
  })

  it('arrow render function returning a span — both forwarded', () => {
    const out = transform(`const Comp = (props) => { const r = (child) => <span class="s">{child.x}</span>; return <div class="d">{r(props.kid)}</div> }`)
    expect(mc(out)).toBe(2)
    expect(ms(out)).toBe(2)
  })

  it('named function with an arrow render helper — both forwarded', () => {
    const out = transform(`function Comp(props) { const r = (entry) => <b class="b">{entry.v}</b>; return <div class="root">{r(props.e)}</div> }`)
    expect(mc(out)).toBe(2)
    expect(ms(out)).toBe(2)
  })

  it('render function with a block body returning JSX — both forwarded', () => {
    const out = transform(`const Comp = (props) => { const r = (entry) => { return <i class="i">{entry.v}</i> }; return <div class="d">{r(props.e)}</div> }`)
    expect(mc(out)).toBe(2)
    expect(ms(out)).toBe(2)
  })
})

describe('pattern 5: nested component calls in JSX — only outer forwarded', () => {
  it('single child component — only the outer div forwarded', () => {
    const out = transform(`const Comp = (props) => <div class="c"><Child data={props.data} /></div>`)
    expect(mc(out)).toBe(1)
    expect(ms(out)).toBe(1)
  })

  it('child component with nested JSX children — only the outer div forwarded', () => {
    const out = transform(`const Comp = (props) => <div class="c"><Card x={props.x}><span class="s">y</span></Card></div>`)
    expect(mc(out)).toBe(1)
    expect(ms(out)).toBe(1)
  })

  it('child component with its own class attr — only the outer div forwarded', () => {
    const out = transform(`const Comp = (props) => <div class="c"><Panel title={props.title} class="p">body</Panel></div>`)
    expect(mc(out)).toBe(1)
    expect(ms(out)).toBe(1)
  })

  it('multiple sibling child components — only the outer div forwarded', () => {
    const out = transform(`const Comp = (props) => <div class="c"><Header data={props.h} /><Footer data={props.f} /></div>`)
    expect(mc(out)).toBe(1)
    expect(ms(out)).toBe(1)
  })
})

describe('pattern 6: conditional rendering helper — branches forwarded', () => {
  it('helper with a ternary — outer plus both branches forwarded', () => {
    const out = transform(`const Comp = (props) => { const m = (item) => item.show ? <span class="s">yes</span> : <div class="no">no</div>; return <section class="root">{m(props)}</section> }`)
    expect(mc(out)).toBe(3)
    expect(ms(out)).toBe(3)
  })

  it('helper with logical AND — outer plus right side forwarded', () => {
    const out = transform(`const Comp = (props) => { const m = (item) => item.on && <span class="s">on</span>; return <div class="c">{m(props)}</div> }`)
    expect(mc(out)).toBe(2)
    expect(ms(out)).toBe(2)
  })

  it('helper with a nested ternary — outer plus three branches forwarded', () => {
    const out = transform(`const Comp = (props) => { const m = (item) => item.a ? <div class="a">A</div> : item.b ? <span class="b">B</span> : <p class="c">C</p>; return <section class="root">{m(props)}</section> }`)
    expect(mc(out)).toBe(4)
    expect(ms(out)).toBe(4)
  })

  it('named function with a conditional helper — outer plus both branches forwarded', () => {
    const out = transform(`function Comp(props) { const m = (item) => item.x ? <b class="b1">1</b> : <i class="i1">2</i>; return <div class="root">{m(props)}</div> }`)
    expect(mc(out)).toBe(3)
    expect(ms(out)).toBe(3)
  })
})

describe('pattern 7: list rendering — row callback forwarded too', () => {
  it('ul with li map callback — both forwarded', () => {
    const out = transform(`const Comp = (props) => <ul class="list">{props.items.map(item => <li class="item">{item.name}</li>)}</ul>`)
    expect(mc(out)).toBe(2)
    expect(ms(out)).toBe(2)
  })

  it('ol with li map callback — both forwarded', () => {
    const out = transform(`const Comp = (props) => <ol class="o">{props.data.map(d => <li class="li">{d.v}</li>)}</ol>`)
    expect(mc(out)).toBe(2)
    expect(ms(out)).toBe(2)
  })

  it('nav with anchor map callback — both forwarded', () => {
    const out = transform(`const Comp = (props) => <nav class="n">{props.links.map(link => <a class="a">{link.url}</a>)}</nav>`)
    expect(mc(out)).toBe(2)
    expect(ms(out)).toBe(2)
  })

  it('named function with a list callback — both forwarded', () => {
    const out = transform(`function Comp(props) { return <ul class="u">{props.items.map(item => <li class="item">{item.name}</li>)}</ul> }`)
    expect(mc(out)).toBe(2)
    expect(ms(out)).toBe(2)
  })
})

describe('pattern 8: recursive child components — non-DOM roots silently skipped', () => {
  it('tree rendering itself via map — only outer forwarded (inner non-DOM skipped)', () => {
    const out = transform(`function Tree(props) { return <div class="node">{props.children}{props.items.map(item => <Tree data={item} />)}</div> }`)
    expect(mc(out)).toBe(1)
    expect(ms(out)).toBe(1)
  })

  it('arrow Comp rendering itself directly — only outer forwarded', () => {
    const out = transform(`const Comp = (props) => <div class="c"><Comp child={props.x} /></div>`)
    expect(mc(out)).toBe(1)
    expect(ms(out)).toBe(1)
  })

  it('list rendering itself via map — only outer forwarded (inner non-DOM skipped)', () => {
    const out = transform(`function List(props) { return <ul class="u">{props.items.map(item => <List item={item} />)}</ul> }`)
    expect(mc(out)).toBe(1)
    expect(ms(out)).toBe(1)
  })

  it('arrow Comp rendering itself via map callback — only outer forwarded', () => {
    const out = transform(`const Comp = (props) => <div class="c">{props.items.map(child => <Comp data={child} />)}</div>`)
    expect(mc(out)).toBe(1)
    expect(ms(out)).toBe(1)
  })
})

describe('pattern 9: factory pattern — produced inner function forwarded', () => {
  it('named factory returning an arrow — only the produced arrow forwarded', () => {
    const out = transform(`function createButton(props) { return (item) => <button class="btn">{item.label}{props.text}</button> }`)
    expect(mc(out)).toBe(1)
    expect(ms(out)).toBe(1)
  })

  it('arrow factory returning an arrow — only the produced arrow forwarded', () => {
    const out = transform(`const make = (props) => { return (entry) => <div class="card">{entry.title}{props.footer}</div> }`)
    expect(mc(out)).toBe(1)
    expect(ms(out)).toBe(1)
  })

  it('factory invoked inline — outer and produced element forwarded', () => {
    const out = transform(`const Field = (props) => { const factory = (item) => <input class="inp" value={item.val} />; return <div class="field">{factory(props)}{props.children}</div> }`)
    expect(mc(out)).toBe(2)
    expect(ms(out)).toBe(2)
  })

  it('named build with an inline make — outer and produced element forwarded', () => {
    const out = transform(`function build(props) { const make = (part) => <span class="part">{part.name}</span>; return <section class="sec">{make(props.part)}</section> }`)
    expect(mc(out)).toBe(2)
    expect(ms(out)).toBe(2)
  })
})

describe('pattern 10: render prop — render callback forwarded too', () => {
  it('render prop with an expression-body callback — both forwarded', () => {
    const out = transform(`const Comp = (props) => <div class="c">{props.render(item => <span class="s">{item}</span>)}</div>`)
    expect(mc(out)).toBe(2)
    expect(ms(out)).toBe(2)
  })

  it('render prop with a different param name — both forwarded', () => {
    const out = transform(`const Comp = (props) => <div class="c">{props.render(child => <b class="b">{child}</b>)}</div>`)
    expect(mc(out)).toBe(2)
    expect(ms(out)).toBe(2)
  })

  it('named function with a render prop — both forwarded', () => {
    const out = transform(`function Comp(props) { return <div class="c">{props.render(item => <span class="s">{item}</span>)}</div> }`)
    expect(mc(out)).toBe(2)
    expect(ms(out)).toBe(2)
  })

  it('render prop with a block-body callback — both forwarded', () => {
    const out = transform(`const Comp = (props) => <div class="c">{props.render(child => { return <b class="b">{child}</b> })}</div>`)
    expect(mc(out)).toBe(2)
    expect(ms(out)).toBe(2)
  })
})

describe('pattern 11: multiple nested functions with varying param types', () => {
  it('two JSX-returning helpers plus one object-returning helper — three forwarded', () => {
    const out = transform(`const Comp = (props) => { const a = (x) => <span class="a">{x}</span>; const b = (y) => ({ label: y }); const c = (z) => <li class="c">{z}</li>; return <div class="root">{a(1)}{c(2)}</div> }`)
    expect(mc(out)).toBe(3)
    expect(ms(out)).toBe(3)
  })

  it('two JSX-returning helpers — outer plus both forwarded', () => {
    const out = transform(`const Comp = (props) => { const f1 = (x) => <i class="i1">{x}</i>; const f2 = (y) => <i class="i2">{y}</i>; return <div class="r">{f1(1)}{f2(2)}</div> }`)
    expect(mc(out)).toBe(3)
    expect(ms(out)).toBe(3)
  })

  it('identifier-returning, JSX-returning, and call-returning helpers — two forwarded', () => {
    const out = transform(`const Comp = (props) => { const f1 = (x) => x; const f2 = (y) => <b class="b1">{y}</b>; const f3 = (z) => z.toString(); return <div class="r">{f2(1)}</div> }`)
    expect(mc(out)).toBe(2)
    expect(ms(out)).toBe(2)
  })

  it('named function with mixed helpers — outer plus two JSX-returning forwarded', () => {
    const out = transform(`function Comp(props) { const a = (x) => <div class="a1">{x}</div>; const b = (y) => y; const c = (z) => <span class="c1">{z}</span>; return <main class="m">{a(1)}{c(2)}</main> }`)
    expect(mc(out)).toBe(3)
    expect(ms(out)).toBe(3)
  })
})

describe('pattern 12: nested function with no params — skipped', () => {
  it('no-param helper returning a span — only outer forwarded', () => {
    const out = transform(`const Comp = (props) => { const helper = () => <span class="badge">x</span>; return <div class="c">{helper()}{props.children}</div> }`)
    expect(mc(out)).toBe(1)
    expect(ms(out)).toBe(1)
  })

  it('named function with a no-param helper — only outer forwarded', () => {
    const out = transform(`function Comp(props) { const h = () => <div class="h">y</div>; return <section class="s">z</section> }`)
    expect(mc(out)).toBe(1)
    expect(ms(out)).toBe(1)
  })

  it('two no-param helpers — only outer forwarded', () => {
    const out = transform(`const Comp = (props) => { const a = () => <span class="s">x</span>; const b = () => <i class="i">y</i>; return <div class="c">{a()}{b()}</div> }`)
    expect(mc(out)).toBe(1)
    expect(ms(out)).toBe(1)
  })

  it('no-param helper with a block body — only outer forwarded', () => {
    const out = transform(`const Comp = (props) => { const h = () => { return <span class="s">z</span> }; return <div class="c">{h()}</div> }`)
    expect(mc(out)).toBe(1)
    expect(ms(out)).toBe(1)
  })
})

describe('pattern 13: nested function with destructured params — skipped', () => {
  it('destructured single field — only outer forwarded', () => {
    const out = transform(`const Comp = (props) => { const row = ({ label }) => <li class="row">{label}</li>; return <ul class="list">{row(props)}</ul> }`)
    expect(mc(out)).toBe(1)
    expect(ms(out)).toBe(1)
  })

  it('destructured multiple fields — only outer forwarded', () => {
    const out = transform(`const Comp = (props) => { const r = ({ a, b }) => <span class="s">{a}{b}</span>; return <div class="d">{r(props)}</div> }`)
    expect(mc(out)).toBe(1)
    expect(ms(out)).toBe(1)
  })

  it('named function with a destructured helper — only outer forwarded', () => {
    const out = transform(`function Comp(props) { const r = ({ label }) => <li class="row">{label}</li>; return <ul class="list">{r(props)}</ul> }`)
    expect(mc(out)).toBe(1)
    expect(ms(out)).toBe(1)
  })

  it('destructured with a default value — only outer forwarded', () => {
    const out = transform(`const Comp = (props) => { const r = ({ a, b } = {}) => <span class="s">{a}{b}</span>; return <div class="d">{r(props)}</div> }`)
    expect(mc(out)).toBe(1)
    expect(ms(out)).toBe(1)
  })
})

describe('pattern 14: IIFE — inner arrow forwarded too', () => {
  it('arrow IIFE in expression body — both forwarded', () => {
    const out = transform(`const Comp = (props) => <div class="c">{((entry) => <span class="s">{entry}</span>)()}</div>`)
    expect(mc(out)).toBe(2)
    expect(ms(out)).toBe(2)
  })

  it('arrow IIFE in a block-body return — both forwarded', () => {
    const out = transform(`const Comp = (props) => { return <div class="c">{((child) => <b class="b">{child}</b>)()}</div> }`)
    expect(mc(out)).toBe(2)
    expect(ms(out)).toBe(2)
  })

  it('named function with an IIFE — both forwarded', () => {
    const out = transform(`function Comp(props) { return <div class="c">{((x) => <i class="i">{x}</i>)()}</div> }`)
    expect(mc(out)).toBe(2)
    expect(ms(out)).toBe(2)
  })

  it('two sibling IIFEs — outer plus both forwarded', () => {
    const out = transform(`const Comp = (props) => <div class="c">{((entry) => <span class="s">{entry}</span>)()}{((item) => <b class="b">{item}</b>)()}</div>`)
    expect(mc(out)).toBe(3)
    expect(ms(out)).toBe(3)
  })
})

describe('pattern 15: deeply nested functions (function inside function inside function)', () => {
  it('three levels — outer, middle-return, and inner forwarded', () => {
    const out = transform(`const Comp = (props) => { const outer = (a) => { const middle = (b) => { const inner = (c) => <span class="i">{c}</span>; return inner(a) }; return <div class="m">{middle(b)}</div> }; return <section class="root">{outer(props.x)}</section> }`)
    expect(mc(out)).toBe(3)
    expect(ms(out)).toBe(3)
  })

  it('three levels with reversed tag order — outer, middle-return, and inner forwarded', () => {
    const out = transform(`const Comp = (props) => { const l1 = (a) => { const l2 = (b) => { const l3 = (c) => <div class="d">{c}</div>; return l3(b) }; return <span class="s">{l2(a)}</span> }; return <section class="root">{l1(props.x)}</section> }`)
    expect(mc(out)).toBe(3)
    expect(ms(out)).toBe(3)
  })

  it('named function with three levels — outer, middle-return, and inner forwarded', () => {
    const out = transform(`function Comp(props) { const a = (x) => { const b = (y) => { const c = (z) => <p class="p">{z}</p>; return c(y) }; return <div class="d">{b(x)}</div> }; return <section class="s">{a(props.x)}</section> }`)
    expect(mc(out)).toBe(3)
    expect(ms(out)).toBe(3)
  })

  it('three levels returning to a main — outer, middle-return, and inner forwarded', () => {
    const out = transform(`const Comp = (props) => { const a = (x) => { const b = (y) => { const c = (z) => <i class="i">{z}</i>; return c(y) }; return <div class="o">{b(x)}</div> }; return <main class="m">{a(props.x)}</main> }`)
    expect(mc(out)).toBe(3)
    expect(ms(out)).toBe(3)
  })
})

describe('pattern 16: mix of forwarded and non-forwarded nested functions', () => {
  it('forwarded + no-param + member-return — two forwarded', () => {
    const out = transform(`const Comp = (props) => { const fwd = (item) => <span class="f">{item.t}</span>; const skip1 = () => <div class="sk1">x</div>; const skip2 = (entry) => entry.value; return <div class="root">{fwd(props)}{skip1()}{skip2()}</div> }`)
    expect(mc(out)).toBe(2)
    expect(ms(out)).toBe(2)
  })

  it('call-return + forwarded + destructured — two forwarded', () => {
    const out = transform(`const Comp = (props) => { const a = (x) => x.toString(); const b = (y) => <p class="p">{y}</p>; const c = ({ z }) => <i class="i">{z}</i>; return <div class="r">{b(1)}</div> }`)
    expect(mc(out)).toBe(2)
    expect(ms(out)).toBe(2)
  })

  it('forwarded + identifier-return + no-param — two forwarded', () => {
    const out = transform(`function Comp(props) { const a = (x) => <b class="b">x</b>; const b = (y) => y; const c = () => <i class="i">y</i>; return <div class="root">{a(1)}</div> }`)
    expect(mc(out)).toBe(2)
    expect(ms(out)).toBe(2)
  })

  it('two forwarded + one member-return — three forwarded', () => {
    const out = transform(`const Comp = (props) => { const fwd = (item) => <span class="f1">{item.a}</span>; const fwd2 = (entry) => <li class="f2">{entry.b}</li>; const skip = (child) => child.x; return <ul class="u">{fwd(props)}{fwd2(props)}</ul> }`)
    expect(mc(out)).toBe(3)
    expect(ms(out)).toBe(3)
  })
})

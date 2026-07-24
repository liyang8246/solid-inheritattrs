import { describe, expect, it } from 'vitest'
import { transform } from '../blackbox/_helpers'

/**
 * Counts the number of `_mergeClass(` call sites emitted by the plugin.
 */
function countMC(output: string): number {
  return (output.match(/_mergeClass\s*\(/g) ?? []).length
}

describe('f39: control-flow primitives as children (not root)', () => {
  // When a SolidJS control-flow primitive (<Show>, <For>, <Switch>, <Index>,
  // <ErrorBoundary>, <Dynamic>, <Portal>, <Suspense>) appears as a CHILD of a
  // DOM root element, the root is forwarded normally. The plugin only inspects
  // return-statement roots (direct JSXElement, or branches of a ternary /
  // logical expression) — it never traverses INTO JSX children. So a
  // `<Show>` nested inside a `<div>` is preserved untouched while the
  // surrounding `<div>` gets mergeClass / mergeStyle.
  //
  // `<For>` / `<Index>` callbacks are themselves arrow functions with an
  // identifier param, so the visitor reaches them too: if their returned
  // root is a DOM element, it is forwarded; if it is a non-DOM root (e.g.
  // `<Show>`), it is silently skipped (only top-level functions throw).

  it('<Show> as child of <div> root: root forwarded, Show preserved, 1 mergeClass', () => {
    const code = 'function C(props){return <div class="c"><Show when={props.x}>{props.x}</Show></div>}'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(countMC(output)).toBe(1)
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('props.class')
    expect(output).toContain('<Show')
  })

  it('<For> as child with callback (item) => <li class="item">: root + callback forwarded, 2 mergeClass', () => {
    const code = 'function C(props){return <div class="c"><For each={props.items}>{(item) => <li class="item">{item}</li>}</For></div>}'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(countMC(output)).toBe(2)
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('_mergeClass("item"')
    expect(output).toContain('props.class')
    expect(output).toContain('<For')
  })

  it('<Switch> + <Match> as children: root forwarded, primitives preserved', () => {
    const code = 'function C(props){return <div class="c"><Switch><Match when={props.a}>a</Match><Match when={props.b}>b</Match></Switch></div>}'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(countMC(output)).toBe(1)
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('props.class')
    expect(output).toContain('<Switch')
    expect(output).toContain('<Match')
  })

  it('<Index> as child with callback: root + callback forwarded, 2 mergeClass', () => {
    const code = 'function C(props){return <div class="c"><Index each={props.items}>{(item) => <li class="item">{item()}</li>}</Index></div>}'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(countMC(output)).toBe(2)
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('_mergeClass("item"')
    expect(output).toContain('<Index')
  })

  it('<ErrorBoundary> as child: root forwarded', () => {
    const code = 'function C(props){return <div class="c"><ErrorBoundary>{props.children}</ErrorBoundary></div>}'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(countMC(output)).toBe(1)
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('props.class')
    expect(output).toContain('<ErrorBoundary')
  })

  it('<Suspense> as child: root forwarded', () => {
    const code = 'function C(props){return <div class="c"><Suspense>{props.children}</Suspense></div>}'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(countMC(output)).toBe(1)
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('props.class')
    expect(output).toContain('<Suspense')
  })

  it('<Dynamic> as child: root forwarded', () => {
    const code = 'function C(props){return <div class="c"><Dynamic component={props.comp}/></div>}'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(countMC(output)).toBe(1)
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('props.class')
    expect(output).toContain('<Dynamic')
  })

  it('<Portal> as child: root forwarded, no throw (Portal is not the root)', () => {
    const code = 'function C(props){return <div class="c"><Portal mount={props.el}><p>hi</p></Portal></div>}'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(countMC(output)).toBe(1)
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('props.class')
    expect(output).toContain('<Portal')
  })

  it('nested <Show> inside <Show> as child: root forwarded, nested Show preserved', () => {
    const code = 'function C(props){return <div class="c"><Show when={props.a}><Show when={props.b}>both</Show></Show></div>}'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(countMC(output)).toBe(1)
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('props.class')
    // two <Show> tags preserved, neither forwarded
    expect(output.match(/<Show/g)!.length).toBe(2)
  })

  it('<For> with nested <For>: root + both callbacks forwarded, 3 mergeClass', () => {
    const code = 'function C(props){return <div class="c"><For each={props.rows}>{(row) => <ul class="row"><For each={row.items}>{(item) => <li class="item">{item}</li>}</For></ul>}</For></div>}'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(countMC(output)).toBe(3)
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('_mergeClass("row"')
    expect(output).toContain('_mergeClass("item"')
    expect(output).toContain('props.class')
  })

  it('<Show> with fallback JSX <div>: root forwarded, fallback div is a child (not forwarded)', () => {
    const code = 'function C(props){return <div class="c"><Show when={props.a} fallback={<div>fallback</div>}>content</Show></div>}'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(countMC(output)).toBe(1)
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('props.class')
    // fallback <div> lives inside a JSX attribute, never a return stmt root
    expect(output).toContain('fallback=')
    // the fallback div keeps a plain class-less form (no merge on it)
    expect(output).not.toContain('_mergeClass("fallback"')
  })

  it('<For> callback with ternary return: root + callback (2 branches) forwarded, 3 mergeClass', () => {
    const code = 'function C(props){return <div class="c"><For each={props.items}>{(item) => item.cond ? <li class="a">a</li> : <li class="b">b</li>}</For></div>}'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(countMC(output)).toBe(3)
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('_mergeClass("a"')
    expect(output).toContain('_mergeClass("b"')
    expect(output).toContain('props.class')
  })

  it('<Show> + <For> + <Switch> all as children: root forwarded, For callback forwarded', () => {
    const code = 'function C(props){return <div class="c"><Show when={props.a}>a</Show><For each={props.items}>{(item) => <li class="item">{item}</li>}</For><Switch><Match when={props.b}>b</Match></Switch></div>}'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(countMC(output)).toBe(2)
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('_mergeClass("item"')
    expect(output).toContain('props.class')
    expect(output).toContain('<Show')
    expect(output).toContain('<For')
    expect(output).toContain('<Switch')
  })

  it('<Show> as child of ternary root: both ternary branches forwarded, Show preserved', () => {
    const code = 'function C(props){return props.cond ? <div class="a"><Show when={props.x}>x</Show></div> : <div class="b"><Show when={props.y}>y</Show></div>}'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(countMC(output)).toBe(2)
    expect(output).toContain('_mergeClass("a"')
    expect(output).toContain('_mergeClass("b"')
    expect(output).toContain('props.class')
    expect(output).toContain('<Show')
  })

  it('<For> callback returning <Show> (nested non-DOM, silently skipped): root forwarded, callback Show skipped', () => {
    const code = 'function C(props){return <div class="c"><For each={props.items}>{(item) => <Show when={item}>x</Show>}</For></div>}'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(countMC(output)).toBe(1)
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('props.class')
    expect(output).toContain('<Show')
  })

  it('<Switch> with multiple <Match> children: root forwarded', () => {
    const code = 'function C(props){return <div class="c"><Switch><Match when={props.a}>A</Match><Match when={props.b}>B</Match><Match when={props.c}>C</Match></Switch></div>}'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(countMC(output)).toBe(1)
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('props.class')
    expect(output.match(/<Match/g)!.length).toBe(3)
  })

  it('<Suspense> with fallback: root forwarded, fallback preserved', () => {
    const code = 'function C(props){return <div class="c"><Suspense fallback={<p>loading</p>}>content</Suspense></div>}'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(countMC(output)).toBe(1)
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('props.class')
    expect(output).toContain('fallback=')
    expect(output).toContain('<p>loading</p>')
  })

  it('<For> callback with no params {() => <li/>}: callback NOT forwarded (no params)', () => {
    const code = 'function C(props){return <div class="c"><For each={props.items}>{() => <li class="item">x</li>}</For></div>}'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(countMC(output)).toBe(1)
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('props.class')
    // callback li keeps its plain class attribute (not wrapped)
    expect(output).toContain('class="item"')
  })

  it('<For> callback with destructured param {({ id }) => <li/>}: callback NOT forwarded', () => {
    const code = 'function C(props){return <div class="c"><For each={props.items}>{({ id }) => <li class="item">{id}</li>}</For></div>}'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(countMC(output)).toBe(1)
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('props.class')
    expect(output).toContain('class="item"')
  })

  it('<Show> as direct root (THROWS): function C(props){return <Show/>}', () => {
    const code = 'function C(props){return <Show/>}'
    expect(() => transform(code)).toThrow(/non-DOM/)
    expect(() => transform(code)).toThrow(/Show/)
    expect(() => transform(code)).toThrow(/C/)
  })
})

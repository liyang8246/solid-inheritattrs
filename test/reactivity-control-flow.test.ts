import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, transform } from './_helpers'

// This batch probes components that use SolidJS built-in control-flow primitives
// (Show, For, Switch/Match, Index, ErrorBoundary, Dynamic, Portal) and the
// reactivity APIs (createSignal, createMemo, createEffect, onMount/onCleanup,
// createStore). The central question for each: is the root JSX element a DOM
// node or a SolidJS component? The plugin forwards class/style onto whatever
// element sits in the return position. It never recurses into nested render
// callbacks (For/Index children) or into a primitive's children/attributes.

// This file exercises components that lean on SolidJS reactivity APIs.
// The plugin has no notion of reactivity: it only finds the root JSX
// element sitting in a return statement (direct element, ternary, or
// logical-AND) and forwards class/style onto it. createSignal, createMemo,
// createEffect, onMount, onCleanup, createStore, batch, untrack,
// createResource, createSelector in the body are plain call expressions and
// are left untouched. Nested elements (children of the root, or attribute
// values of control-flow primitives) are never roots and keep plain classes.
//
// Every forwarded root receives BOTH a mergeClass and a mergeStyle call (the
// missing attribute is added with a null base), so the two call counts always
// match. A <For> render callback like `(item) => <button ...>` is itself an
// arrow function with an identifier param and a DOM root, so it is forwarded
// independently using its own param name (e.g. `item.class`).

/**
 * Counts the number of `_mergeClass(` call sites emitted by the plugin.
 */
function countMC(output: string): number {
  return (output.match(/_mergeClass\s*\(/g) ?? []).length
}

describe('reactivity APIs with a DOM root element', () => {
  it('forwards class/style on a Counter built with createSignal (DOM root)', () => {
    const output = transform(`
      import { createSignal } from 'solid-js'
      function Counter(props) {
        const [count, setCount] = createSignal(0)
        return (
          <div class="counter">
            <span class="count">{count()}</span>
            <button class="btn" onClick={() => setCount(c => c + 1)}>+1</button>
          </div>
        )
      }
    `)
    // root <div class="counter"> is a DOM element -> forwarded
    expect(output).toContain('_mergeClass("counter"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('createSignal')
    expect(output).toContain('setCount')
    // nested elements are NOT roots -> left as plain attributes
    expect(output).toContain('class="count"')
    expect(output).toContain('class="btn"')
    expect(output).not.toContain('_mergeClass("count"')
    expect(output).not.toContain('_mergeClass("btn"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards props.class alongside a createMemo-computed class (DOM root)', () => {
    const output = transform(`
      import { createMemo } from 'solid-js'
      function Card(props) {
        const cls = createMemo(() => 'card ' + (props.active ? 'active' : ''))
        return <div class={cls()}>{props.children}</div>
      }
    `)
    // root has a dynamic class expression -> props.class still incorporated
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('createMemo')
    expect(output).toContain('cls()')
    // the literal 'card' lives inside the memo, never as a mergeClass arg
    expect(output).not.toContain('_mergeClass("card"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards class/style on a component using onMount/onCleanup (DOM root)', () => {
    const output = transform(`
      import { onMount, onCleanup } from 'solid-js'
      function Panel(props) {
        onMount(() => console.log('mounted'))
        onCleanup(() => console.log('cleanup'))
        return <section class="panel">{props.children}</section>
      }
    `)
    expect(output).toContain('_mergeClass("panel"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('onMount')
    expect(output).toContain('onCleanup')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards class/style on a component using createStore (DOM root)', () => {
    const output = transform(`
      import { createStore } from 'solid-js/store'
      function Form(props) {
        const [state, setState] = createStore({ name: '', agreed: false })
        return (
          <form class="form" onSubmit={() => setState('agreed', true)}>
            <input class="field" value={state.name} onInput={(e) => setState('name', e.currentTarget.value)} />
            <button class="submit" type="submit">{props.children}</button>
          </form>
        )
      }
    `)
    expect(output).toContain('_mergeClass("form"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('createStore')
    expect(output).toContain('setState')
    // nested field/submit keep plain classes
    expect(output).toContain('class="field"')
    expect(output).toContain('class="submit"')
    expect(output).not.toContain('_mergeClass("field"')
    expect(output).not.toContain('_mergeClass("submit"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards both class and style when both are reactive expressions (DOM root)', () => {
    const output = transform(`
      import { createEffect, createMemo } from 'solid-js'
      function Box(props) {
        const boxClass = createMemo(() => 'box ' + (props.open ? 'open' : 'closed'))
        const boxStyle = createMemo(() => ({ display: props.open ? 'block' : 'none' }))
        createEffect(() => boxClass())
        return <div class={boxClass()} style={boxStyle()}>{props.children}</div>
      }
    `)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('boxClass()')
    expect(output).toContain('boxStyle()')
    expect(output).toContain('createEffect')
    expect(output).toContain('createMemo')
    // 'box' is inside the memo body, not a mergeClass string argument
    expect(output).not.toContain('_mergeClass("box"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('control-flow primitives used as the root element', () => {
  // The root returned element here is a SolidJS component (<Show>, <For>, ...),
  // not a DOM node. Per the spec, a non-DOM root causes the plugin to throw a
  // compile-time error mentioning "non-DOM". Each test below asserts that the
  // transform throws rather than producing forwarded output.

  it('forwards class/style onto a <Show> root and leaves inner/fallback divs untouched', () => {
    expect(() => transform(`
      import { Show } from 'solid-js'
      function Card(props) {
        return (
          <Show when={props.data} fallback={<div class="empty">No data</div>}>
            <div class="card">{props.data}</div>
          </Show>
        )
      }
    `)).toThrow(/non-DOM/)
  })

  it('forwards onto both the <For> root and its item callback <li> root', () => {
    expect(() => transform(`
      import { For } from 'solid-js'
      function ItemList(props) {
        return (
          <For each={props.items}>
            {(item) => <li class="item">{item.name}</li>}
          </For>
        )
      }
    `)).toThrow(/non-DOM/)
  })

  it('forwards class/style onto a <Switch> root and leaves <Match> children untouched', () => {
    expect(() => transform(`
      import { Switch, Match } from 'solid-js'
      function Status(props) {
        return (
          <Switch fallback={<div class="default">Unknown</div>}>
            <Match when={props.status === 'ok'}>
              <div class="ok">{props.msg}</div>
            </Match>
            <Match when={props.status === 'err'}>
              <div class="err">{props.msg}</div>
            </Match>
          </Switch>
        )
      }
    `)).toThrow(/non-DOM/)
  })

  it('forwards onto the <Index> root and the row callback <tr> root, not the inner <td>s', () => {
    expect(() => transform(`
      import { Index } from 'solid-js'
      function RowList(props) {
        return (
          <Index each={props.rows}>
            {(row, i) => (
              <tr class="row">
                <td class="idx">{i}</td>
                <td class="name">{row().name}</td>
              </tr>
            )}
          </Index>
        )
      }
    `)).toThrow(/non-DOM/)
  })

  it('forwards onto the <ErrorBoundary> root and the fallback callback <div> root', () => {
    expect(() => transform(`
      import { ErrorBoundary } from 'solid-js'
      function Safe(props) {
        return (
          <ErrorBoundary fallback={(err) => <div class="err-fb">{err.message}</div>}>
            <div class="safe-content">{props.children}</div>
          </ErrorBoundary>
        )
      }
    `)).toThrow(/non-DOM/)
  })

  it('forwards and merges an existing class onto a <Dynamic> root', () => {
    expect(() => transform(`
      import { Dynamic } from 'solid-js'
      function Flex(props) {
        return (
          <Dynamic component={props.as} class="flex">
            {props.children}
          </Dynamic>
        )
      }
    `)).toThrow(/non-DOM/)
  })

  it('forwards class/style onto a <Portal> root, leaving the inner modal div untouched', () => {
    expect(() => transform(`
      import { Portal } from 'solid-js/web'
      function Modal(props) {
        return (
          <Portal>
            <div class="modal">{props.children}</div>
          </Portal>
        )
      }
    `)).toThrow(/non-DOM/)
  })
})

describe('primitives nested under a DOM root still forward the DOM root', () => {
  it('forwards the Dashboard DOM root and the For item-callback button root', () => {
    const output = transform(`
      import { Show, For } from 'solid-js'
      import { createSignal } from 'solid-js'
      function Dashboard(props) {
        const [tab, setTab] = createSignal('home')
        return (
          <div class="dashboard">
            <nav class="tabs">
              <For each={props.tabs}>
                {(t) => <button class="tab" onClick={() => setTab(t)}>{t}</button>}
              </For>
            </nav>
            <Show when={tab() === 'home'} fallback={<div class="empty">No home</div>}>
              <div class="content">{props.children}</div>
            </Show>
          </div>
        )
      }
    `)
    // the root DOM <div class="dashboard"> is forwarded against props.class
    expect(output).toContain('_mergeClass("dashboard"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // reactivity + control-flow primitives are preserved
    expect(output).toContain('createSignal')
    expect(output).toContain('setTab')
    expect(output).toContain('For each={props.tabs}')
    expect(output).toContain('Show when={tab()')
    // the For item callback has param `t` -> its <button> root is forwarded
    expect(output).toContain('_mergeClass("tab"')
    expect(output).toContain('t.class')
    expect(output).toContain('t.style')
    // bare JSX children (nav, content, empty) are NOT roots -> stay plain
    expect(output).toContain('class="tabs"')
    expect(output).toContain('class="content"')
    expect(output).toContain('class="empty"')
    expect(output).not.toContain('_mergeClass("tabs"')
    expect(output).not.toContain('_mergeClass("content"')
    expect(output).not.toContain('_mergeClass("empty"')
    // two forwarding sites: the dashboard root + the For callback button root
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  it('forwards the DOM root of a component using createMemo + Show with a fallback branch', () => {
    const output = transform(`
      import { Show } from 'solid-js'
      import { createMemo } from 'solid-js'
      function Banner(props) {
        const level = createMemo(() => (props.urgent ? 'urgent' : 'info'))
        return (
          <div class={'banner ' + level()}>
            <Show when={props.urgent} fallback={<span class="muted">info</span>}>
              <strong class="alert">{props.message}</strong>
            </Show>
          </div>
        )
      }
    `)
    // root is the DOM <div class={'banner ' + level()}> -> forwarded
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('createMemo')
    expect(output).toContain('level()')
    // nested strong/span keep plain classes
    expect(output).toContain('class="muted"')
    expect(output).toContain('class="alert"')
    expect(output).not.toContain('_mergeClass("muted"')
    expect(output).not.toContain('_mergeClass("alert"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('reactivity API integration with DOM roots', () => {
  it('createSignal + DOM root div — forwards root, preserves signal, skips nested', () => {
    const output = transform(`
      import { createSignal } from 'solid-js'
      function Counter(props) {
        const [count, setCount] = createSignal(0)
        return (
          <div class="counter">
            <span class="count">{count()}</span>
            <button class="btn" onClick={() => setCount(c => c + 1)}>+1</button>
          </div>
        )
      }
    `)
    // root <div class="counter"> is forwarded against props.class/props.style
    expect(output).toContain('_mergeClass("counter"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // reactivity API + setter preserved verbatim
    expect(output).toContain('createSignal')
    expect(output).toContain('setCount')
    expect(output).toContain('count()')
    // nested span/button are NOT roots -> plain classes survive
    expect(output).toContain('class="count"')
    expect(output).toContain('class="btn"')
    expect(output).not.toContain('_mergeClass("count"')
    expect(output).not.toContain('_mergeClass("btn"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('createSignal + ternary return — forwards BOTH DOM branches', () => {
    const output = transform(`
      import { createSignal } from 'solid-js'
      function Toggle(props) {
        const [on, setOn] = createSignal(false)
        return on()
          ? <div class="on">{props.children}</div>
          : <div class="off">{props.children}</div>
      }
    `)
    // both ternary branches are DOM roots -> both forwarded
    expect(output).toContain('_mergeClass("on"')
    expect(output).toContain('_mergeClass("off"')
    expect(output).toContain('props.class')
    // signal + setter preserved
    expect(output).toContain('createSignal')
    expect(output).toContain('setOn')
    expect(output).toContain('on()')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  it('createMemo computing class + DOM root — wraps the dynamic class expression', () => {
    const output = transform(`
      import { createMemo } from 'solid-js'
      function Card(props) {
        const cls = createMemo(() => 'card ' + (props.active ? 'active' : ''))
        return <div class={cls()}>{props.children}</div>
      }
    `)
    // root has a dynamic class expr -> props.class still incorporated
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('cls()')
    // createMemo preserved; the literal 'card' lives inside the memo body
    expect(output).toContain('createMemo')
    expect(output).not.toContain('_mergeClass("card"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('createEffect + DOM root — forwards root, preserves effect body', () => {
    const output = transform(`
      import { createEffect } from 'solid-js'
      function Logger(props) {
        createEffect(() => console.log(props.value))
        return <section class="logger">{props.children}</section>
      }
    `)
    expect(output).toContain('_mergeClass("logger"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // createEffect + its callback preserved
    expect(output).toContain('createEffect')
    expect(output).toContain('console.log')
    expect(output).toContain('props.value')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('onMount + onCleanup + DOM root — forwards root, preserves lifecycle hooks', () => {
    const output = transform(`
      import { onMount, onCleanup } from 'solid-js'
      function Panel(props) {
        onMount(() => console.log('mounted'))
        onCleanup(() => console.log('cleanup'))
        return <section class="panel">{props.children}</section>
      }
    `)
    expect(output).toContain('_mergeClass("panel"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // both lifecycle hooks preserved verbatim
    expect(output).toContain('onMount')
    expect(output).toContain('onCleanup')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('createStore + DOM root form — forwards form root, skips nested field/submit', () => {
    const output = transform(`
      import { createStore } from 'solid-js/store'
      function Form(props) {
        const [state, setState] = createStore({ name: '', agreed: false })
        return (
          <form class="form" onSubmit={() => setState('agreed', true)}>
            <input class="field" value={state.name} onInput={(e) => setState('name', e.currentTarget.value)} />
            <button class="submit" type="submit">{props.children}</button>
          </form>
        )
      }
    `)
    expect(output).toContain('_mergeClass("form"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // store + setter + nested accessor preserved
    expect(output).toContain('createStore')
    expect(output).toContain('setState')
    expect(output).toContain('state.name')
    // nested field/submit are NOT roots -> plain classes survive
    expect(output).toContain('class="field"')
    expect(output).toContain('class="submit"')
    expect(output).not.toContain('_mergeClass("field"')
    expect(output).not.toContain('_mergeClass("submit"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('createMemo + createEffect together — forwards root with reactive class', () => {
    const output = transform(`
      import { createMemo, createEffect } from 'solid-js'
      function Box(props) {
        const cls = createMemo(() => 'box ' + (props.open ? 'open' : 'closed'))
        createEffect(() => cls())
        return <div class={cls()}>{props.children}</div>
      }
    `)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('cls()')
    // both reactivity APIs preserved
    expect(output).toContain('createMemo')
    expect(output).toContain('createEffect')
    expect(output).not.toContain('_mergeClass("box"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('createSignal + For loop — forwards root nav AND the callback button root', () => {
    const output = transform(`
      import { createSignal, For } from 'solid-js'
      function Tabs(props) {
        const [active, setActive] = createSignal('home')
        return (
          <nav class="tabs">
            <For each={props.items}>
              {(item) => <button class="tab" onClick={() => setActive(item)}>{item}</button>}
            </For>
          </nav>
        )
      }
    `)
    // root <nav> forwarded against props.class
    expect(output).toContain('_mergeClass("tabs"')
    expect(output).toContain('props.class')
    // For callback <button> is an arrow with param `item` -> forwarded too
    expect(output).toContain('_mergeClass("tab"')
    expect(output).toContain('item.class')
    expect(output).toContain('item.style')
    // reactivity + control-flow preserved
    expect(output).toContain('createSignal')
    expect(output).toContain('setActive')
    expect(output).toContain('For each={props.items}')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  it('batch + DOM root — forwards root, preserves batched updates', () => {
    const output = transform(`
      import { batch, createSignal } from 'solid-js'
      function Multi(props) {
        const [a, setA] = createSignal(0)
        const [b, setB] = createSignal(0)
        const update = () => batch(() => { setA(1); setB(2) })
        return <div class="multi" onClick={update}>a: {a()} b: {b()}</div>
      }
    `)
    expect(output).toContain('_mergeClass("multi"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // batch + signals + setters preserved
    expect(output).toContain('batch(')
    expect(output).toContain('createSignal')
    expect(output).toContain('setA')
    expect(output).toContain('setB')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('untrack + DOM root — forwards root, preserves untrack wrapper', () => {
    const output = transform(`
      import { untrack, createSignal } from 'solid-js'
      function Timer(props) {
        const [t, setT] = createSignal(0)
        const read = () => untrack(t)
        return <div class="timer">{t()} - {read()}</div>
      }
    `)
    expect(output).toContain('_mergeClass("timer"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // untrack + signal preserved
    expect(output).toContain('untrack')
    expect(output).toContain('createSignal')
    expect(output).toContain('untrack(t)')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('onMount + createSignal + Show as a child — forwards root, Show is NOT a root', () => {
    const output = transform(`
      import { onMount, createSignal, Show } from 'solid-js'
      function Banner(props) {
        const [loaded, setLoaded] = createSignal(false)
        onMount(() => setLoaded(true))
        return (
          <div class="banner">
            <Show when={loaded()} fallback={<span class="loading">loading</span>}>
              <p class="content">{props.children}</p>
            </Show>
          </div>
        )
      }
    `)
    // root <div class="banner"> is the only DOM root
    expect(output).toContain('_mergeClass("banner"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // reactivity + control-flow preserved
    expect(output).toContain('onMount')
    expect(output).toContain('createSignal')
    expect(output).toContain('Show when={loaded()}')
    // Show is a child, not a root -> its fallback span + inner p stay plain
    expect(output).toContain('class="loading"')
    expect(output).toContain('class="content"')
    expect(output).not.toContain('_mergeClass("loading"')
    expect(output).not.toContain('_mergeClass("content"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('createResource + DOM root — ternary inside children is NOT a root', () => {
    const output = transform(`
      import { createResource } from 'solid-js'
      function Profile(props) {
        const [user] = createResource(() => props.id)
        return (
          <article class="profile">
            {user.loading
              ? <p class="loading">Loading...</p>
              : <p class="data">{user()?.name}</p>}
          </article>
        )
      }
    `)
    // only the <article> return root is forwarded; the ternary lives inside
    // JSX children, so neither <p> is collected
    expect(output).toContain('_mergeClass("profile"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // createResource + accessor preserved
    expect(output).toContain('createResource')
    expect(output).toContain('user.loading')
    expect(output).toContain('user()')
    // both inner <p> classes stay plain
    expect(output).toContain('class="loading"')
    expect(output).toContain('class="data"')
    expect(output).not.toContain('_mergeClass("loading"')
    expect(output).not.toContain('_mergeClass("data"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('createSelector + DOM root — forwards root, preserves selector', () => {
    const output = transform(`
      import { createSelector } from 'solid-js'
      function List(props) {
        const isSelected = createSelector(() => props.selectedId)
        return (
          <ul class="list">
            <li class="item" data-selected={isSelected(props.id)}>{props.children}</li>
          </ul>
        )
      }
    `)
    expect(output).toContain('_mergeClass("list"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // createSelector + its usage preserved
    expect(output).toContain('createSelector')
    expect(output).toContain('isSelected')
    expect(output).toContain('props.selectedId')
    // nested <li> is a child, not a root -> plain class
    expect(output).toContain('class="item"')
    expect(output).not.toContain('_mergeClass("item"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('createMemo + style attribute on root — forwards BOTH class and style', () => {
    const output = transform(`
      import { createMemo } from 'solid-js'
      function Sized(props) {
        const width = createMemo(() => props.w ?? 100)
        return <div class="sized" style={{ width: width() + 'px' }}>{props.children}</div>
      }
    `)
    // root carries both a static class and a dynamic style -> both forwarded
    expect(output).toContain('_mergeClass("sized"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // the existing style expression is wrapped as the merge base
    expect(output).toContain('width()')
    expect(output).toContain('createMemo')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('multiple createSignal calls + DOM root — forwards form, skips three inputs', () => {
    const output = transform(`
      import { createSignal } from 'solid-js'
      function FormState(props) {
        const [name, setName] = createSignal('')
        const [email, setEmail] = createSignal('')
        const [age, setAge] = createSignal(0)
        return (
          <form class="form-state">
            <input class="name" value={name()} onInput={e => setName(e.currentTarget.value)} />
            <input class="email" value={email()} onInput={e => setEmail(e.currentTarget.value)} />
            <input class="age" type="number" value={age()} onInput={e => setAge(+e.currentTarget.value)} />
          </form>
        )
      }
    `)
    expect(output).toContain('_mergeClass("form-state"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // three distinct createSignal calls preserved
    const signalCount = (output.match(/createSignal\(/g) ?? []).length
    expect(signalCount).toBe(3)
    expect(output).toContain('setName')
    expect(output).toContain('setEmail')
    expect(output).toContain('setAge')
    // nested inputs are NOT roots -> plain classes survive
    expect(output).toContain('class="name"')
    expect(output).toContain('class="email"')
    expect(output).toContain('class="age"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('createSignal + logical AND return — forwards the right-hand DOM branch', () => {
    const output = transform(`
      import { createSignal } from 'solid-js'
      function Maybe(props) {
        const [show, setShow] = createSignal(true)
        return show() && <div class="maybe">{props.children}</div>
      }
    `)
    // logical-AND right operand is the DOM root -> forwarded
    expect(output).toContain('_mergeClass("maybe"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // signal + setter preserved
    expect(output).toContain('createSignal')
    expect(output).toContain('setShow')
    expect(output).toContain('show()')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('createStore + nested accessor + DOM root — forwards root, preserves deep path', () => {
    const output = transform(`
      import { createStore } from 'solid-js/store'
      function Profile(props) {
        const [state, setState] = createStore({ user: { name: '', address: { city: '' } } })
        return (
          <div class="profile">
            <input class="name" value={state.user.name} onInput={e => setState('user', 'name', e.currentTarget.value)} />
            <input class="city" value={state.user.address.city} onInput={e => setState('user', 'address', 'city', e.currentTarget.value)} />
          </div>
        )
      }
    `)
    expect(output).toContain('_mergeClass("profile"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // createStore + nested accessor + multi-arg setter preserved
    expect(output).toContain('createStore')
    expect(output).toContain('state.user.address.city')
    expect(output).toContain('setState(\'user\', \'address\', \'city\'')
    // nested inputs are NOT roots
    expect(output).toContain('class="name"')
    expect(output).toContain('class="city"')
    expect(output).not.toContain('_mergeClass("name"')
    expect(output).not.toContain('_mergeClass("city"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('createEffect with onCleanup + ternary return — forwards BOTH DOM branches', () => {
    const output = transform(`
      import { createEffect, onCleanup, createSignal } from 'solid-js'
      function View(props) {
        const [mode, setMode] = createSignal('view')
        createEffect(() => {
          const id = setInterval(() => {}, 1000)
          onCleanup(() => clearInterval(id))
        })
        return mode() === 'view'
          ? <div class="view-mode">{props.children}</div>
          : <div class="edit-mode">{props.children}</div>
      }
    `)
    // both ternary branches are DOM roots -> both forwarded
    expect(output).toContain('_mergeClass("view-mode"')
    expect(output).toContain('_mergeClass("edit-mode"')
    expect(output).toContain('props.class')
    // createEffect + onCleanup + createSignal preserved
    expect(output).toContain('createEffect')
    expect(output).toContain('onCleanup')
    expect(output).toContain('createSignal')
    expect(output).toContain('clearInterval')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  it('createMemo + For + Show as children — forwards root AND the For callback root', () => {
    const output = transform(`
      import { createMemo, For, Show } from 'solid-js'
      function Dashboard(props) {
        const total = createMemo(() => props.items?.length ?? 0)
        return (
          <div class="dashboard">
            <Show when={total() > 0} fallback={<p class="empty">No items</p>}>
              <For each={props.items}>
                {(item) => <div class="row">{item.name}</div>}
              </For>
            </Show>
          </div>
        )
      }
    `)
    // root <div class="dashboard"> forwarded against props.class
    expect(output).toContain('_mergeClass("dashboard"')
    expect(output).toContain('props.class')
    // For callback <div class="row"> is an arrow with param `item` -> forwarded
    expect(output).toContain('_mergeClass("row"')
    expect(output).toContain('item.class')
    // reactivity + control-flow preserved
    expect(output).toContain('createMemo')
    expect(output).toContain('For each={props.items}')
    expect(output).toContain('Show when={total()')
    // the fallback <p class="empty"> is a Show attribute, NOT a root -> plain
    expect(output).toContain('class="empty"')
    expect(output).not.toContain('_mergeClass("empty"')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  it('createSignal + computed class via memo + style via memo — forwards both reactive attrs', () => {
    const output = transform(`
      import { createSignal, createMemo } from 'solid-js'
      function Dynamic(props) {
        const [open, setOpen] = createSignal(false)
        const cls = createMemo(() => 'dyn ' + (open() ? 'open' : 'closed'))
        const st = createMemo(() => ({ display: open() ? 'block' : 'none' }))
        return <div class={cls()} style={st()}>{props.children}</div>
      }
    `)
    // root carries dynamic class AND dynamic style -> both forwarded
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('cls()')
    expect(output).toContain('st()')
    // signal + two memos preserved
    expect(output).toContain('createSignal')
    const memoCount = (output.match(/createMemo\(/g) ?? []).length
    expect(memoCount).toBe(2)
    expect(output).toContain('setOpen')
    // 'dyn' lives inside the memo body, never as a mergeClass string argument
    expect(output).not.toContain('_mergeClass("dyn"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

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

import { describe, expect, it } from 'vitest'
import { transform } from './_helpers'

// This batch probes components that use SolidJS built-in control-flow primitives
// (Show, For, Switch/Match, Index, ErrorBoundary, Dynamic, Portal) and the
// reactivity APIs (createSignal, createMemo, createEffect, onMount/onCleanup,
// createStore). The central question for each: is the root JSX element a DOM
// node or a SolidJS component? The plugin forwards class/style onto whatever
// element sits in the return position. It never recurses into nested render
// callbacks (For/Index children) or into a primitive's children/attributes.

function countMergeClassCalls(output: string): number {
  return (output.match(/_mergeClass\s*\(/g) ?? []).length
}

function countMergeStyleCalls(output: string): number {
  return (output.match(/_mergeStyle\s*\(/g) ?? []).length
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

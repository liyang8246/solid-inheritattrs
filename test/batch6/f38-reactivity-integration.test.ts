import { describe, expect, it } from 'vitest'
import { transform } from '../blackbox/_helpers'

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

function countMergeClassCalls(output: string): number {
  return (output.match(/_mergeClass\s*\(/g) ?? []).length
}

function countMergeStyleCalls(output: string): number {
  return (output.match(/_mergeStyle\s*\(/g) ?? []).length
}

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

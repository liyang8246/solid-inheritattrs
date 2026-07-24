import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, transform } from '../_helpers'

// Realistic layout-component coverage. Each layout primitive is a believable
// SolidJS component (imports from solid-js, createSignal/createMemo, nested
// header/main/aside/nav children, inline style attributes, computed style
// memos, <Show> fallbacks as inline JSX, and <For> render callbacks).
//
// Confirmed plugin behavior (blackbox): every function with a first identifier
// parameter is visited. Each forwarded DOM root gets BOTH a mergeClass and a
// mergeStyle call — even when no style attribute exists (mergeStyle(null,
// <param>.style) is injected). <For> render callbacks are arrow functions with
// identifier params, so they forward independently using their own param name
// (e.g. `item.class`). <Show> children/fallbacks passed as inline JSX are NOT
// visited, so they keep plain class strings. Nested (non-root) elements are
// never wrapped. A ternary root forwards both branches; a logical `&&` root
// forwards its right-hand JSX.

describe('app shell layout', () => {
  // Single <div> root. The <Show> fallback + child are inline JSX (not arrow
  // functions), so they keep plain classes. Nested header/main stay plain.
  // Forwarded roots: <div> => 1 each.
  it('appShell single root: forwards class+style onto <div>, Show fallback/child untouched', () => {
    const output = transform(`
import { createSignal, Show } from 'solid-js'
function AppShell(props) {
  const [sidebarOpen, setSidebarOpen] = createSignal(false)
  const title = props.title ?? 'App'
  return (
    <div class="app-shell min-h-screen flex flex-col bg-gray-100" style={{ minHeight: '100vh' }}>
      <header class="app-shell-header flex items-center justify-between px-6 py-4 bg-white shadow-sm">
        <button class="app-shell-menu-btn text-gray-600 text-xl" onClick={() => setSidebarOpen(o => !o)}>≡</button>
        <h1 class="app-shell-title text-lg font-semibold text-gray-900">{title}</h1>
        <Show when={props.user} fallback={<span class="app-shell-guest text-sm text-gray-400">Guest</span>}>
          <span class="app-shell-user text-sm text-blue-600">{props.user}</span>
        </Show>
      </header>
      <main class="app-shell-main flex-1 overflow-y-auto p-6">{props.children}</main>
    </div>
  )
}
    `)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("app-shell min-h-screen')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // Show fallback/child are inline JSX -> not forwarded
    expect(output).toContain('class="app-shell-guest')
    expect(output).not.toContain('_mergeClass("app-shell-guest')
    expect(output).toContain('class="app-shell-user')
    expect(output).not.toContain('_mergeClass("app-shell-user')
    // nested header/main preserved verbatim
    expect(output).toContain('class="app-shell-header')
    expect(output).not.toContain('_mergeClass("app-shell-header')
    expect(output).toContain('class="app-shell-main')
    expect(output).not.toContain('_mergeClass("app-shell-main')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  // Ternary root: mobile <div> + desktop <div>. Both branches forwarded.
  // Nested aside/main/header stay plain. Forwarded roots: 2 each.
  it('appShell ternary root: mobile/desktop <div> both forwarded', () => {
    const output = transform(`
import { createSignal } from 'solid-js'
function AppShell(props) {
  const [isMobile, setIsMobile] = createSignal(props.mobile ?? false)
  return isMobile() ? (
    <div class="app-shell-mobile flex flex-col min-h-screen bg-gray-50" style={{ minHeight: '100vh' }}>
      <header class="app-shell-mobile-header flex items-center px-4 py-3 bg-blue-600 text-white">{props.title}</header>
      <main class="app-shell-mobile-main flex-1 p-4">{props.children}</main>
    </div>
  ) : (
    <div class="app-shell-desktop flex min-h-screen bg-gray-100" style={{ minHeight: '100vh' }}>
      <aside class="app-shell-desktop-sidebar w-64 bg-gray-900 text-white">{props.sidebar}</aside>
      <main class="app-shell-desktop-main flex-1 overflow-y-auto p-6">{props.children}</main>
    </div>
  )
}
    `)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("app-shell-mobile')
    expect(output).toContain('_mergeClass("app-shell-desktop')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // nested sidebar/main/header preserved verbatim
    expect(output).toContain('class="app-shell-desktop-sidebar')
    expect(output).not.toContain('_mergeClass("app-shell-desktop-sidebar')
    expect(output).toContain('class="app-shell-mobile-header')
    expect(output).not.toContain('_mergeClass("app-shell-mobile-header')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })
})

describe('page container layout', () => {
  // Single <main> root with a computed style memo. The memo call is wrapped:
  // mergeStyle(containerStyle(), props.style). Nested <section> stays plain.
  // Forwarded roots: <main> => 1 each.
  it('pageContainer single root: computed style memo wrapped with props.style', () => {
    const output = transform(`
import { createMemo } from 'solid-js'
function PageContainer(props) {
  const maxWidth = props.maxWidth ?? '1200px'
  const containerStyle = createMemo(() => ({ maxWidth, margin: '0 auto', padding: '24px' }))
  return (
    <main class="page-container mx-auto w-full bg-white" style={containerStyle()}>
      <section class="page-container-body prose max-w-none">{props.children}</section>
    </main>
  )
}
    `)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("page-container mx-auto')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // computed style memo wrapped, not left bare
    expect(output).toContain('_mergeStyle(containerStyle()')
    // nested section preserved verbatim
    expect(output).toContain('class="page-container-body')
    expect(output).not.toContain('_mergeClass("page-container-body')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  // Ternary root: fluid <main> + boxed <main>. Both forwarded.
  // Forwarded roots: fluid <main>, boxed <main> => 2 each.
  it('pageContainer ternary root: fluid/boxed <main> both forwarded', () => {
    const output = transform(`
function PageContainer(props) {
  const variant = props.variant ?? 'fluid'
  return variant === 'fluid' ? (
    <main class="page-container-fluid w-full px-6 py-4" style={{ minHeight: '100vh' }}>{props.children}</main>
  ) : (
    <main class="page-container-boxed mx-auto max-w-5xl px-6 py-8" style={{ minHeight: '100vh' }}>{props.children}</main>
  )
}
    `)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("page-container-fluid')
    expect(output).toContain('_mergeClass("page-container-boxed')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })
})

describe('grid layout', () => {
  // Single <div> root with computed grid style memo + a <For> cell callback.
  // The For callback <div> forwards with `item.class`; its inline style object
  // is wrapped with item.style. Nested cell title stays plain.
  // Forwarded roots: root <div>, For <div> => 2 each.
  it('gridLayout single root + For cell callback: both forwarded, computed style wrapped', () => {
    const output = transform(`
import { createMemo, For } from 'solid-js'
function GridLayout(props) {
  const cols = props.cols ?? 3
  const gap = props.gap ?? '16px'
  const template = createMemo(() => 'repeat(' + cols + ', minmax(0, 1fr))')
  const gridStyle = createMemo(() => ({ display: 'grid', 'grid-template-columns': template(), gap }))
  return (
    <div class="grid-layout w-full" style={gridStyle()}>
      <For each={props.items ?? []}>{(item) => (
        <div class="grid-layout-cell border border-gray-200 rounded-lg p-4 bg-white" style={{ minHeight: '120px' }}>
          <h3 class="grid-layout-cell-title text-sm font-semibold text-gray-900">{item.title}</h3>
        </div>
      )}</For>
    </div>
  )
}
    `)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("grid-layout w-full')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // root computed style wrapped
    expect(output).toContain('_mergeStyle(gridStyle()')
    // For callback cell forwarded with item.class/item.style
    expect(output).toContain('_mergeClass("grid-layout-cell border')
    expect(output).toContain('item.class')
    expect(output).toContain('item.style')
    // For callback inline style object wrapped with item.style
    expect(output).toContain('_mergeStyle({')
    // nested cell title preserved verbatim
    expect(output).toContain('class="grid-layout-cell-title')
    expect(output).not.toContain('_mergeClass("grid-layout-cell-title')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  // Ternary root: auto-fit <div> + fixed <div>, both with inline style objects.
  // Forwarded roots: auto-fit <div>, fixed <div> => 2 each.
  it('gridLayout ternary root: auto-fit/fixed <div> both forwarded', () => {
    const output = transform(`
import { createMemo } from 'solid-js'
function GridLayout(props) {
  const autoFit = props.autoFit ?? false
  const gap = props.gap ?? '16px'
  return autoFit ? (
    <div class="grid-layout-auto w-full" style={{ display: 'grid', 'grid-template-columns': 'repeat(auto-fit, minmax(200px, 1fr))', gap }}>{props.children}</div>
  ) : (
    <div class="grid-layout-fixed w-full" style={{ display: 'grid', 'grid-template-columns': 'repeat(3, 1fr)', gap }}>{props.children}</div>
  )
}
    `)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("grid-layout-auto')
    expect(output).toContain('_mergeClass("grid-layout-fixed')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })
})

describe('flex layout', () => {
  // Single <div> root with computed flex style memo. The memo is wrapped.
  // Forwarded roots: <div> => 1 each.
  it('flexLayout single root: computed style memo wrapped with props.style', () => {
    const output = transform(`
import { createMemo } from 'solid-js'
function FlexLayout(props) {
  const direction = props.direction ?? 'row'
  const justify = props.justify ?? 'start'
  const align = props.align ?? 'stretch'
  const flexStyle = createMemo(() => ({ display: 'flex', 'flex-direction': direction, 'justify-content': justify, 'align-items': align }))
  return (
    <div class="flex-layout w-full" style={flexStyle()}>{props.children}</div>
  )
}
    `)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("flex-layout w-full')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('_mergeStyle(flexStyle()')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  // Ternary root: column <div> + row <div>. Both forwarded.
  // Forwarded roots: column <div>, row <div> => 2 each.
  it('flexLayout ternary root: column/row <div> both forwarded', () => {
    const output = transform(`
function FlexLayout(props) {
  const vertical = props.vertical ?? false
  return vertical ? (
    <div class="flex-layout-col flex flex-col gap-4" style={{ minHeight: '100px' }}>{props.children}</div>
  ) : (
    <div class="flex-layout-row flex flex-row items-center gap-4" style={{ minWidth: '100px' }}>{props.children}</div>
  )
}
    `)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("flex-layout-col')
    expect(output).toContain('_mergeClass("flex-layout-row')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })
})

describe('split pane layout', () => {
  // Single <div> root. Nested panes/divider are children -> not forwarded; their
  // inline styles stay plain. Forwarded roots: <div> => 1 each.
  it('splitPane single root: forwards onto <div>, nested pane styles untouched', () => {
    const output = transform(`
import { createSignal } from 'solid-js'
function SplitPane(props) {
  const [size, setSize] = createSignal(props.size ?? 50)
  const orientation = props.orientation ?? 'horizontal'
  return (
    <div class="split-pane flex w-full h-full" style={{ 'flex-direction': orientation === 'vertical' ? 'column' : 'row' }}>
      <div class="split-pane-first overflow-auto" style={{ flex: size() + ' 1 0%' }}>{props.first}</div>
      <div class="split-pane-divider bg-gray-300 cursor-col-resize" style={{ width: '4px' }}></div>
      <div class="split-pane-second overflow-auto" style={{ flex: (100 - size()) + ' 1 0%' }}>{props.second}</div>
    </div>
  )
}
    `)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("split-pane flex w-full')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // nested panes/divider classes preserved verbatim, NOT wrapped
    expect(output).toContain('class="split-pane-first')
    expect(output).not.toContain('_mergeClass("split-pane-first')
    expect(output).toContain('class="split-pane-divider')
    expect(output).not.toContain('_mergeClass("split-pane-divider')
    expect(output).toContain('class="split-pane-second')
    expect(output).not.toContain('_mergeClass("split-pane-second')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  // Ternary root: vertical <div> + horizontal <div>. Both forwarded; nested
  // panes stay plain. Forwarded roots: vertical <div>, horizontal <div> => 2 each.
  it('splitPane ternary root: vertical/horizontal <div> both forwarded', () => {
    const output = transform(`
import { createSignal } from 'solid-js'
function SplitPane(props) {
  const [size, setSize] = createSignal(props.size ?? 50)
  const orientation = props.orientation ?? 'horizontal'
  return orientation === 'vertical' ? (
    <div class="split-pane-vertical flex flex-col w-full h-full" style={{ height: '100%' }}>
      <div class="split-pane-vertical-top overflow-auto" style={{ flex: size() + ' 1 0%' }}>{props.first}</div>
      <div class="split-pane-vertical-divider bg-gray-300 h-1 cursor-row-resize"></div>
      <div class="split-pane-vertical-bottom overflow-auto" style={{ flex: (100 - size()) + ' 1 0%' }}>{props.second}</div>
    </div>
  ) : (
    <div class="split-pane-horizontal flex flex-row w-full h-full" style={{ width: '100%' }}>
      <div class="split-pane-horizontal-left overflow-auto" style={{ flex: size() + ' 1 0%' }}>{props.first}</div>
      <div class="split-pane-horizontal-divider bg-gray-300 w-1 cursor-col-resize"></div>
      <div class="split-pane-horizontal-right overflow-auto" style={{ flex: (100 - size()) + ' 1 0%' }}>{props.second}</div>
    </div>
  )
}
    `)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("split-pane-vertical')
    expect(output).toContain('_mergeClass("split-pane-horizontal')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // nested panes preserved verbatim
    expect(output).toContain('class="split-pane-vertical-top')
    expect(output).not.toContain('_mergeClass("split-pane-vertical-top')
    expect(output).toContain('class="split-pane-horizontal-right')
    expect(output).not.toContain('_mergeClass("split-pane-horizontal-right')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })
})

describe('stack layout', () => {
  // Single <div> root + <For> item callback. The For <div> forwards with
  // `item.class`; its inline style wrapped with item.style. Nested label plain.
  // Forwarded roots: root <div>, For <div> => 2 each.
  it('stackLayout single root + For item callback: both forwarded', () => {
    const output = transform(`
import { For } from 'solid-js'
function StackLayout(props) {
  const gap = props.gap ?? '16px'
  const items = props.items ?? []
  return (
    <div class="stack-layout flex flex-col" style={{ gap }}>
      <For each={items}>{(item) => (
        <div class="stack-layout-item w-full" style={{ padding: '12px' }}>
          <span class="stack-layout-item-label text-sm text-gray-700">{item.label}</span>
        </div>
      )}</For>
    </div>
  )
}
    `)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("stack-layout flex')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // For callback item forwarded with item.class/item.style
    expect(output).toContain('_mergeClass("stack-layout-item w-full')
    expect(output).toContain('item.class')
    expect(output).toContain('item.style')
    // nested label preserved verbatim
    expect(output).toContain('class="stack-layout-item-label')
    expect(output).not.toContain('_mergeClass("stack-layout-item-label')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  // Single <div> root only, no callbacks. Forwarded roots: <div> => 1 each.
  it('stackLayout single root: forwards class+style onto <div>', () => {
    const output = transform(`
function StackLayout(props) {
  const gap = props.gap ?? '16px'
  const align = props.align ?? 'stretch'
  return (
    <div class="stack-layout flex flex-col" style={{ gap, 'align-items': align }}>{props.children}</div>
  )
}
    `)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("stack-layout flex')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('card container layout', () => {
  // Single <article> root. <Show> fallback + children are inline JSX, so not
  // forwarded. Nested body/footer stay plain. Forwarded roots: <article> => 1 each.
  it('cardContainer single root: forwards onto <article>, Show fallback/child untouched', () => {
    const output = transform(`
import { Show } from 'solid-js'
function CardContainer(props) {
  const elevation = props.elevation ?? 1
  return (
    <article class="card-container rounded-xl bg-white overflow-hidden" style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
      <Show when={props.header} fallback={<div class="card-container-header-fallback h-2 bg-gray-100"></div>}>
        <header class="card-container-header px-6 py-4 border-b border-gray-100">{props.header}</header>
      </Show>
      <div class="card-container-body p-6">{props.children}</div>
      <Show when={props.footer}>
        <footer class="card-container-footer px-6 py-3 border-t border-gray-100 bg-gray-50">{props.footer}</footer>
      </Show>
    </article>
  )
}
    `)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("card-container rounded-xl')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // Show fallback/children inline JSX -> not forwarded
    expect(output).toContain('class="card-container-header-fallback')
    expect(output).not.toContain('_mergeClass("card-container-header-fallback')
    expect(output).toContain('class="card-container-header')
    expect(output).not.toContain('_mergeClass("card-container-header')
    expect(output).toContain('class="card-container-footer')
    expect(output).not.toContain('_mergeClass("card-container-footer')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  // Arrow-function component (expression body). Single <article> root.
  // Nested media/content stay plain. Forwarded roots: <article> => 1 each.
  it('cardContainer arrow root: forwards class+style onto <article>', () => {
    const output = transform(`
const CardContainer = (props) => (
  <article class="card-container rounded-xl bg-white border border-gray-200 overflow-hidden" style={{ borderRadius: '12px' }}>
    <div class="card-container-media w-full h-40 bg-gray-100">{props.media}</div>
    <div class="card-container-content p-5">{props.children}</div>
  </article>
)
    `)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("card-container rounded-xl')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // nested media/content preserved verbatim
    expect(output).toContain('class="card-container-media')
    expect(output).not.toContain('_mergeClass("card-container-media')
    expect(output).toContain('class="card-container-content')
    expect(output).not.toContain('_mergeClass("card-container-content')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('panel section layout', () => {
  // Single <section> root. <Show> action is inline JSX -> not forwarded.
  // Nested header/body stay plain. Forwarded roots: <section> => 1 each.
  it('panelSection single root: forwards onto <section>, Show action untouched', () => {
    const output = transform(`
import { Show } from 'solid-js'
function PanelSection(props) {
  const title = props.title ?? 'Panel'
  return (
    <section class="panel-section rounded-lg border border-gray-200 bg-white" style={{ overflow: 'hidden' }}>
      <header class="panel-section-header flex items-center justify-between px-5 py-3 bg-gray-50 border-b border-gray-200">
        <h2 class="panel-section-title text-sm font-semibold text-gray-800">{title}</h2>
        <Show when={props.action}>
          <button class="panel-section-action text-xs text-blue-600 hover:underline">{props.action}</button>
        </Show>
      </header>
      <div class="panel-section-body p-5">{props.children}</div>
    </section>
  )
}
    `)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("panel-section rounded-lg')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // Show action inline JSX -> not forwarded
    expect(output).toContain('class="panel-section-action')
    expect(output).not.toContain('_mergeClass("panel-section-action')
    // nested header/body/title preserved verbatim
    expect(output).toContain('class="panel-section-header')
    expect(output).not.toContain('_mergeClass("panel-section-header')
    expect(output).toContain('class="panel-section-body')
    expect(output).not.toContain('_mergeClass("panel-section-body')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  // Ternary root: static <section> + collapsible <section>. Both forwarded.
  // Nested toggle/body stay plain. Forwarded roots: 2 each.
  it('panelSection ternary root: static/collapsible <section> both forwarded', () => {
    const output = transform(`
function PanelSection(props) {
  const collapsible = props.collapsible ?? false
  const open = props.open ?? true
  return !collapsible ? (
    <section class="panel-section-static rounded-lg border border-gray-200 bg-white" style={{ overflow: 'hidden' }}>
      <header class="panel-section-static-header px-5 py-3 border-b border-gray-200">{props.title}</header>
      <div class="panel-section-static-body p-5">{props.children}</div>
    </section>
  ) : (
    <section class="panel-section-collapse rounded-lg border border-gray-200 bg-white" style={{ overflow: 'hidden' }}>
      <button class="panel-section-collapse-toggle w-full flex items-center justify-between px-5 py-3">
        <span class="panel-section-collapse-title text-sm font-semibold">{props.title}</span>
        <span class="panel-section-collapse-icon text-gray-400">{open ? '−' : '+'}</span>
      </button>
      <div class="panel-section-collapse-body p-5">{props.children}</div>
    </section>
  )
}
    `)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("panel-section-static')
    expect(output).toContain('_mergeClass("panel-section-collapse')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // nested toggle/body preserved verbatim
    expect(output).toContain('class="panel-section-collapse-toggle')
    expect(output).not.toContain('_mergeClass("panel-section-collapse-toggle')
    expect(output).toContain('class="panel-section-static-body')
    expect(output).not.toContain('_mergeClass("panel-section-static-body')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })
})

describe('hero section layout', () => {
  // Single <section> root. <Show> eyebrow + cta are inline JSX -> not forwarded.
  // Nested title/subtitle stay plain. Forwarded roots: <section> => 1 each.
  it('heroSection single root: forwards onto <section>, Show eyebrow/cta untouched', () => {
    const output = transform(`
import { Show } from 'solid-js'
function HeroSection(props) {
  const height = props.height ?? '400px'
  return (
    <section class="hero-section relative flex flex-col items-center justify-center text-center" style={{ minHeight: height, background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
      <Show when={props.eyebrow} fallback={<span class="hero-section-eyebrow-fallback text-xs text-white/70 uppercase tracking-widest">Featured</span>}>
        <span class="hero-section-eyebrow text-xs text-white/80 uppercase tracking-widest">{props.eyebrow}</span>
      </Show>
      <h1 class="hero-section-title text-4xl font-bold text-white mt-4">{props.title}</h1>
      <p class="hero-section-subtitle text-lg text-white/90 mt-3 max-w-2xl">{props.subtitle}</p>
      <Show when={props.cta}>
        <button class="hero-section-cta mt-6 px-6 py-3 bg-white text-purple-700 rounded-lg font-semibold hover:bg-gray-100">{props.cta}</button>
      </Show>
    </section>
  )
}
    `)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("hero-section relative')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // Show eyebrow/cta inline JSX -> not forwarded
    expect(output).toContain('class="hero-section-eyebrow-fallback')
    expect(output).not.toContain('_mergeClass("hero-section-eyebrow-fallback')
    expect(output).toContain('class="hero-section-cta')
    expect(output).not.toContain('_mergeClass("hero-section-cta')
    // nested title/subtitle preserved verbatim
    expect(output).toContain('class="hero-section-title')
    expect(output).not.toContain('_mergeClass("hero-section-title')
    expect(output).toContain('class="hero-section-subtitle')
    expect(output).not.toContain('_mergeClass("hero-section-subtitle')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  // Logical && root: only renders when visible. The right-hand <section> is
  // forwarded. Nested title/subtitle stay plain. Forwarded roots: <section> => 1 each.
  it('heroSection logical root: forwards onto conditional <section>', () => {
    const output = transform(`
function HeroSection(props) {
  const height = props.height ?? '400px'
  return props.visible && (
    <section class="hero-section-conditional relative flex flex-col items-center justify-center" style={{ minHeight: height }}>
      <h1 class="hero-section-conditional-title text-3xl font-bold text-gray-900">{props.title}</h1>
      <p class="hero-section-conditional-subtitle text-base text-gray-600 mt-2">{props.subtitle}</p>
    </section>
  )
}
    `)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("hero-section-conditional')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // nested title/subtitle preserved verbatim
    expect(output).toContain('class="hero-section-conditional-title')
    expect(output).not.toContain('_mergeClass("hero-section-conditional-title')
    expect(output).toContain('class="hero-section-conditional-subtitle')
    expect(output).not.toContain('_mergeClass("hero-section-conditional-subtitle')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('footer section layout', () => {
  // Single <footer> root + two nested <For> loops. Outer callback <div>
  // forwards with `group.class`; inner callback <a> forwards with `link.class`.
  // Nested group title / bottom bar stay plain. Forwarded roots: <footer>,
  // outer For <div>, inner For <a> => 3 each.
  it('footerSection single root + nested For callbacks: all three forwarded', () => {
    const output = transform(`
import { For } from 'solid-js'
function FooterSection(props) {
  const year = new Date().getFullYear()
  const groups = props.linkGroups ?? []
  return (
    <footer class="footer-section bg-gray-900 text-gray-300" style={{ minHeight: '180px' }}>
      <div class="footer-section-container mx-auto max-w-6xl px-6 py-6 grid grid-cols-3 gap-6">
        <For each={groups}>{(group) => (
          <div class="footer-section-group flex flex-col gap-2">
            <h3 class="footer-section-group-title text-xs font-semibold text-white uppercase mb-1">{group.title}</h3>
            <For each={group.links ?? []}>{(link) => (
              <a class="footer-section-link text-sm text-gray-400 hover:text-white" href={link.href}>{link.label}</a>
            )}</For>
          </div>
        )}</For>
      </div>
      <div class="footer-section-bottom border-t border-gray-700 mt-4 pt-3 text-center text-xs text-gray-500">
        © {year} {props.company}. All rights reserved.
      </div>
    </footer>
  )
}
    `)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("footer-section bg-gray-900')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // outer For <div> forwarded with group.class/group.style
    expect(output).toContain('_mergeClass("footer-section-group')
    expect(output).toContain('group.class')
    expect(output).toContain('group.style')
    // inner For <a> forwarded with link.class/link.style
    expect(output).toContain('_mergeClass("footer-section-link')
    expect(output).toContain('link.class')
    expect(output).toContain('link.style')
    // nested group title / container / bottom preserved verbatim
    expect(output).toContain('class="footer-section-group-title')
    expect(output).not.toContain('_mergeClass("footer-section-group-title')
    expect(output).toContain('class="footer-section-container')
    expect(output).not.toContain('_mergeClass("footer-section-container')
    expect(output).toContain('class="footer-section-bottom')
    expect(output).not.toContain('_mergeClass("footer-section-bottom')
    expect(countMergeClassCalls(output)).toBe(3)
    expect(countMergeStyleCalls(output)).toBe(3)
  })

  // Single <footer> root only, no callbacks. Nested content stays plain.
  // Forwarded roots: <footer> => 1 each.
  it('footerSection single root: forwards class+style onto <footer>', () => {
    const output = transform(`
function FooterSection(props) {
  const year = new Date().getFullYear()
  return (
    <footer class="footer-section-simple bg-gray-100 text-gray-600" style={{ minHeight: '80px' }}>
      <div class="footer-section-simple-content mx-auto max-w-5xl px-6 py-4 text-center text-sm">
        © {year} {props.company}. All rights reserved.
      </div>
    </footer>
  )
}
    `)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("footer-section-simple')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // nested content preserved verbatim
    expect(output).toContain('class="footer-section-simple-content')
    expect(output).not.toContain('_mergeClass("footer-section-simple-content')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('header bar layout', () => {
  // Single <header> root. <Show> search fallback + input are inline JSX ->
  // not forwarded. Nested logo/avatar stay plain. Forwarded roots: <header> => 1 each.
  it('headerBar single root: forwards onto <header>, Show search untouched', () => {
    const output = transform(`
import { Show } from 'solid-js'
function HeaderBar(props) {
  const sticky = props.sticky ?? true
  return (
    <header class="header-bar flex items-center justify-between px-6 py-4 bg-white border-b border-gray-200" style={{ position: sticky ? 'sticky' : 'relative', top: '0px', zIndex: 30 }}>
      <div class="header-bar-left flex items-center gap-3">
        <div class="header-bar-logo text-xl font-bold text-gray-900">{props.logo}</div>
      </div>
      <div class="header-bar-right flex items-center gap-2">
        <Show when={props.search} fallback={<div class="header-bar-search-fallback w-8"></div>}>
          <input class="header-bar-search-input w-48 px-3 py-1.5 text-sm border border-gray-200 rounded-md" type="search" placeholder={props.search} />
        </Show>
        <div class="header-bar-avatar w-8 h-8 rounded-full bg-blue-500 text-white flex items-center justify-center text-xs font-semibold">{props.initials}</div>
      </div>
    </header>
  )
}
    `)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("header-bar flex')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // Show search fallback/input inline JSX -> not forwarded
    expect(output).toContain('class="header-bar-search-fallback')
    expect(output).not.toContain('_mergeClass("header-bar-search-fallback')
    expect(output).toContain('class="header-bar-search-input')
    expect(output).not.toContain('_mergeClass("header-bar-search-input')
    // nested logo/avatar preserved verbatim
    expect(output).toContain('class="header-bar-logo')
    expect(output).not.toContain('_mergeClass("header-bar-logo')
    expect(output).toContain('class="header-bar-avatar')
    expect(output).not.toContain('_mergeClass("header-bar-avatar')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  // Ternary root: compact <header> + full <header> containing a <For> nav. The
  // For callback <a> forwards with `item.class`. Nested logo/nav preserved.
  // Forwarded roots: compact <header>, full <header>, For <a> => 3 each.
  it('headerBar ternary root + For nav callback: all three forwarded', () => {
    const output = transform(`
import { For } from 'solid-js'
function HeaderBar(props) {
  const compact = props.compact ?? false
  const nav = props.nav ?? []
  return compact ? (
    <header class="header-bar-compact flex items-center justify-between px-4 py-2 bg-white" style={{ height: '48px' }}>
      <span class="header-bar-compact-logo font-bold text-gray-900">{props.logo}</span>
      <button class="header-bar-compact-menu text-gray-600">☰</button>
    </header>
  ) : (
    <header class="header-bar-full flex items-center justify-between px-6 py-4 bg-white shadow-sm" style={{ height: '64px' }}>
      <div class="header-bar-full-brand flex items-center gap-2">
        <span class="header-bar-full-logo text-xl font-bold text-gray-900">{props.logo}</span>
      </div>
      <nav class="header-bar-full-nav flex items-center gap-1">
        <For each={nav}>{(item) => (
          <a class="header-bar-full-nav-link px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded-md" href={item.href}>{item.label}</a>
        )}</For>
      </nav>
    </header>
  )
}
    `)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("header-bar-compact')
    expect(output).toContain('_mergeClass("header-bar-full')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // For callback nav link forwarded with item.class/item.style
    expect(output).toContain('_mergeClass("header-bar-full-nav-link')
    expect(output).toContain('item.class')
    expect(output).toContain('item.style')
    // nested logo/nav preserved verbatim (the <nav> container is plain; the
    // forwarded <a> link is `header-bar-full-nav-link`, a different class)
    expect(output).toContain('class="header-bar-compact-logo')
    expect(output).not.toContain('_mergeClass("header-bar-compact-logo')
    expect(output).toContain('class="header-bar-full-nav flex')
    expect(output).not.toContain('_mergeClass("header-bar-full-nav flex')
    expect(countMergeClassCalls(output)).toBe(3)
    expect(countMergeStyleCalls(output)).toBe(3)
  })
})

describe('sidebar layout', () => {
  // Single <aside> root + <For> nav callback. The For <a> forwards with
  // `item.class`. <Show> footer fallback/child are inline JSX -> not forwarded.
  // Nested header/icon/label stay plain. Forwarded roots: <aside>, For <a> => 2 each.
  it('sidebarLayout single root + For nav callback: both forwarded, Show footer untouched', () => {
    const output = transform(`
import { For, Show } from 'solid-js'
function SidebarLayout(props) {
  const collapsed = props.collapsed ?? false
  const items = props.items ?? []
  return (
    <aside class="sidebar-layout flex flex-col h-full bg-gray-900 text-gray-200 transition-all" style={{ width: collapsed ? '64px' : '240px' }}>
      <div class="sidebar-layout-header flex items-center px-4 py-3 border-b border-gray-700">
        <span class="sidebar-layout-title font-bold text-sm truncate">{props.title}</span>
      </div>
      <nav class="sidebar-layout-nav flex-1 overflow-y-auto py-2">
        <For each={items}>{(item) => (
          <a class="sidebar-layout-item flex items-center gap-3 px-4 py-2 hover:bg-gray-800" href={item.href}>
            <span class="sidebar-layout-item-icon w-5 text-center">{item.icon}</span>
            <span class="sidebar-layout-item-label text-sm flex-1 truncate">{item.label}</span>
          </a>
        )}</For>
      </nav>
      <Show when={props.footer} fallback={<div class="sidebar-layout-footer-fallback py-2 text-center text-xs text-gray-600">—</div>}>
        <div class="sidebar-layout-footer py-2 text-center text-xs text-gray-500 border-t border-gray-700">{props.footer}</div>
      </Show>
    </aside>
  )
}
    `)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("sidebar-layout flex')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // For callback item forwarded with item.class/item.style
    expect(output).toContain('_mergeClass("sidebar-layout-item')
    expect(output).toContain('item.class')
    expect(output).toContain('item.style')
    // Show footer fallback/child inline JSX -> not forwarded
    expect(output).toContain('class="sidebar-layout-footer-fallback')
    expect(output).not.toContain('_mergeClass("sidebar-layout-footer-fallback')
    expect(output).toContain('class="sidebar-layout-footer')
    expect(output).not.toContain('_mergeClass("sidebar-layout-footer')
    // nested header/nav/icon/label preserved verbatim
    expect(output).toContain('class="sidebar-layout-header')
    expect(output).not.toContain('_mergeClass("sidebar-layout-header')
    expect(output).toContain('class="sidebar-layout-nav')
    expect(output).not.toContain('_mergeClass("sidebar-layout-nav')
    expect(output).toContain('class="sidebar-layout-item-icon')
    expect(output).not.toContain('_mergeClass("sidebar-layout-item-icon')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  // Single <aside> root only, no callbacks. Nested header/body stay plain.
  // Forwarded roots: <aside> => 1 each.
  it('sidebarLayout single root: forwards class+style onto <aside>', () => {
    const output = transform(`
function SidebarLayout(props) {
  const width = props.width ?? '240px'
  return (
    <aside class="sidebar-layout-simple flex flex-col h-full bg-white border-r border-gray-200" style={{ width }}>
      <div class="sidebar-layout-simple-header px-4 py-3 font-bold text-gray-900">{props.title}</div>
      <div class="sidebar-layout-simple-body flex-1 overflow-y-auto p-2">{props.children}</div>
    </aside>
  )
}
    `)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("sidebar-layout-simple')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // nested header/body preserved verbatim
    expect(output).toContain('class="sidebar-layout-simple-header')
    expect(output).not.toContain('_mergeClass("sidebar-layout-simple-header')
    expect(output).toContain('class="sidebar-layout-simple-body')
    expect(output).not.toContain('_mergeClass("sidebar-layout-simple-body')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('responsive container layout', () => {
  // Single <div> root with computed style memo (breakpoint lookup). The memo is
  // wrapped: mergeStyle(containerStyle(), props.style). Forwarded roots: 1 each.
  it('responsiveContainer single root: computed style memo wrapped with props.style', () => {
    const output = transform(`
import { createMemo } from 'solid-js'
function ResponsiveContainer(props) {
  const breakpoint = props.breakpoint ?? 'md'
  const maxWidth = createMemo(() => {
    const map = { sm: '640px', md: '768px', lg: '1024px', xl: '1280px' }
    return map[breakpoint] ?? '100%'
  })
  const containerStyle = createMemo(() => ({ maxWidth: maxWidth(), margin: '0 auto', padding: '0 16px' }))
  return (
    <div class="responsive-container w-full" style={containerStyle()}>{props.children}</div>
  )
}
    `)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("responsive-container w-full')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // computed style memo wrapped, not left bare
    expect(output).toContain('_mergeStyle(containerStyle()')
    // the createMemo + breakpoint lookup survives untouched
    expect(output).toContain('createMemo')
    expect(output).toContain('breakpoint')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  // Ternary root: mobile <div> + desktop <div>. Both forwarded.
  // Forwarded roots: mobile <div>, desktop <div> => 2 each.
  it('responsiveContainer ternary root: mobile/desktop <div> both forwarded', () => {
    const output = transform(`
import { createSignal } from 'solid-js'
function ResponsiveContainer(props) {
  const [isMobile, setIsMobile] = createSignal(props.mobile ?? false)
  return isMobile() ? (
    <div class="responsive-container-mobile w-full px-3" style={{ maxWidth: '100%' }}>{props.children}</div>
  ) : (
    <div class="responsive-container-desktop mx-auto px-6" style={{ maxWidth: '1200px' }}>{props.children}</div>
  )
}
    `)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("responsive-container-mobile')
    expect(output).toContain('_mergeClass("responsive-container-desktop')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })
})

describe('centered layout', () => {
  // Single <div> root. Nested inner <div> stays plain. Forwarded roots: 1 each.
  it('centeredLayout single root: forwards onto <div>, nested inner untouched', () => {
    const output = transform(`
function CenteredLayout(props) {
  const minHeight = props.minHeight ?? '100vh'
  return (
    <div class="centered-layout flex items-center justify-center w-full" style={{ minHeight }}>
      <div class="centered-layout-inner w-full max-w-md">{props.children}</div>
    </div>
  )
}
    `)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("centered-layout flex')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // nested inner preserved verbatim
    expect(output).toContain('class="centered-layout-inner')
    expect(output).not.toContain('_mergeClass("centered-layout-inner')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  // Arrow-function component (expression body). Single <div> root.
  // Nested card <div> stays plain. Forwarded roots: <div> => 1 each.
  it('centeredLayout arrow root: forwards class+style onto <div>', () => {
    const output = transform(`
const CenteredLayout = (props) => (
  <div class="centered-layout-arrow min-h-screen flex flex-col items-center justify-center bg-gray-50" style={{ padding: '24px' }}>
    <div class="centered-layout-arrow-card w-full max-w-sm bg-white rounded-lg shadow-md p-8">{props.children}</div>
  </div>
)
    `)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("centered-layout-arrow')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // nested card preserved verbatim
    expect(output).toContain('class="centered-layout-arrow-card')
    expect(output).not.toContain('_mergeClass("centered-layout-arrow-card')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('full-screen layout', () => {
  // Single <div> root. <Show> toolbar fallback + child are inline JSX -> not
  // forwarded. Nested content stays plain. Forwarded roots: <div> => 1 each.
  it('fullScreenLayout single root: forwards onto <div>, Show toolbar untouched', () => {
    const output = transform(`
import { Show } from 'solid-js'
function FullScreenLayout(props) {
  const bg = props.background ?? '#0f172a'
  return (
    <div class="full-screen-layout fixed inset-0 flex flex-col" style={{ background: bg }}>
      <Show when={props.toolbar} fallback={<div class="full-screen-layout-toolbar-fallback h-0"></div>}>
        <div class="full-screen-layout-toolbar h-12 flex items-center px-4 bg-black/20">{props.toolbar}</div>
      </Show>
      <div class="full-screen-layout-content flex-1 overflow-auto p-6">{props.children}</div>
    </div>
  )
}
    `)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("full-screen-layout fixed')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // Show toolbar fallback/child inline JSX -> not forwarded
    expect(output).toContain('class="full-screen-layout-toolbar-fallback')
    expect(output).not.toContain('_mergeClass("full-screen-layout-toolbar-fallback')
    expect(output).toContain('class="full-screen-layout-toolbar')
    expect(output).not.toContain('_mergeClass("full-screen-layout-toolbar')
    // nested content preserved verbatim
    expect(output).toContain('class="full-screen-layout-content')
    expect(output).not.toContain('_mergeClass("full-screen-layout-content')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  // Logical && root: only renders when active. The right-hand <div> is
  // forwarded. Nested card <div> stays plain. Forwarded roots: <div> => 1 each.
  it('fullScreenLayout logical root: forwards onto conditional <div>', () => {
    const output = transform(`
function FullScreenLayout(props) {
  const bg = props.background ?? '#0f172a'
  return props.active && (
    <div class="full-screen-layout-overlay fixed inset-0 flex items-center justify-center z-50" style={{ background: bg }}>
      <div class="full-screen-layout-overlay-card bg-white rounded-lg shadow-xl max-w-lg w-full p-6">{props.children}</div>
    </div>
  )
}
    `)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("full-screen-layout-overlay')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // nested card preserved verbatim
    expect(output).toContain('class="full-screen-layout-overlay-card')
    expect(output).not.toContain('_mergeClass("full-screen-layout-overlay-card')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('scroll container layout', () => {
  // Single <div> root with computed style object literal. Forwarded roots: 1 each.
  it('scrollContainer single root: forwards class+style onto <div>', () => {
    const output = transform(`
function ScrollContainer(props) {
  const direction = props.direction ?? 'vertical'
  return (
    <div class="scroll-container overflow-auto" style={{ 'overflow-y': direction === 'vertical' ? 'auto' : 'hidden', 'overflow-x': direction === 'horizontal' ? 'auto' : 'hidden' }}>{props.children}</div>
  )
}
    `)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("scroll-container overflow-auto')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // the ternary direction logic survives untouched
    expect(output).toContain('direction')
    expect(output).toContain('overflow-y')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  // Ternary root: horizontal <div> + vertical <div>. Both forwarded.
  // Forwarded roots: horizontal <div>, vertical <div> => 2 each.
  it('scrollContainer ternary root: horizontal/vertical <div> both forwarded', () => {
    const output = transform(`
function ScrollContainer(props) {
  const direction = props.direction ?? 'vertical'
  return direction === 'horizontal' ? (
    <div class="scroll-container-horizontal overflow-x-auto overflow-y-hidden whitespace-nowrap" style={{ height: '100%' }}>{props.children}</div>
  ) : (
    <div class="scroll-container-vertical overflow-y-auto overflow-x-hidden" style={{ height: '100%' }}>{props.children}</div>
  )
}
    `)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("scroll-container-horizontal')
    expect(output).toContain('_mergeClass("scroll-container-vertical')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })
})

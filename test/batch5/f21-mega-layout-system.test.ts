import { describe, expect, it } from 'vitest'
import { transform } from '../blackbox/_helpers'

function countMergeClassCalls(output: string): number {
  return (output.match(/_mergeClass\s*\(/g) ?? []).length
}

function countMergeStyleCalls(output: string): number {
  return (output.match(/_mergeStyle\s*\(/g) ?? []).length
}

// Mega real-world layout-system components. Each component is a large,
// realistic SolidJS layout primitive exercising createSignal / createMemo,
// <For> render callbacks, <Show> conditionals (as children — never root),
// ternary roots (both branches forwarded), BEM + Tailwind-like class strings,
// inline style attributes, and deeply nested elements that must NOT forward.
//
// Confirmed plugin behavior (blackbox): the plugin visits EVERY function with
// a first identifier parameter (top-level OR nested, including <For> render
// callbacks) and forwards class/style onto that function's root DOM element
// using its OWN param name (e.g. a <For each={xs}>{(item) => <li/>}</For>
// callback forwards with `item.class` / `item.style`). Every forwarded root
// gets BOTH a mergeClass and a mergeStyle call — even when no style attribute
// exists (mergeStyle(null, <param>.style) is injected). <Show> children and
// fallbacks passed as inline JSX (not arrow functions) are NOT visited, so
// they keep plain class strings. A root carrying a JSX spread attribute is
// skipped entirely.

const APP_SHELL = `
import { createSignal, createMemo, For } from 'solid-js'
function AppShell(props) {
  const [isMobile, setIsMobile] = createSignal(props.mobile ?? false)
  const [sidebarOpen, setSidebarOpen] = createSignal(false)
  const navItems = createMemo(() => props.navItems ?? [])
  return isMobile() ? (
    <div class="app-shell-mobile flex flex-col min-h-screen bg-gray-50" style={{ minHeight: '100vh' }}>
      <header class="mobile-header flex items-center justify-between px-4 py-3 bg-blue-600 text-white">
        <button class="mobile-menu-btn text-white text-xl" onClick={() => setSidebarOpen(true)}>≡</button>
        <span class="mobile-title font-semibold tracking-wide">{props.title}</span>
        <div class="mobile-spacer w-6"></div>
      </header>
      <main class="mobile-main flex-1 overflow-y-auto p-4">{props.children}</main>
    </div>
  ) : (
    <div class="app-shell-desktop flex min-h-screen bg-gray-100" style={{ minHeight: '100vh' }}>
      <aside class="desktop-sidebar w-64 bg-gray-900 text-gray-200 flex flex-col">
        <div class="desktop-sidebar-header px-4 py-3 border-b border-gray-700 font-bold text-lg">{props.title}</div>
        <nav class="desktop-nav flex-1 overflow-y-auto py-2">
          <For each={navItems()}>{(item) => (
            <a class="desktop-nav-link block px-4 py-2 text-gray-300 hover:bg-gray-800 hover:text-white" href={item.href}>
              <span class="desktop-nav-icon mr-3 inline-block w-4 text-center">{item.icon}</span>
              <span class="desktop-nav-label text-sm">{item.label}</span>
            </a>
          )}</For>
        </nav>
      </aside>
      <main class="desktop-main flex-1 overflow-y-auto">{props.children}</main>
    </div>
  )
}
`

const SIDEBAR = `
import { createSignal, For, Show } from 'solid-js'
function Sidebar(props) {
  const [collapsed, setCollapsed] = createSignal(false)
  const [activeId, setActiveId] = createSignal(null)
  const items = props.items ?? []
  return (
    <aside class="sidebar flex flex-col h-full bg-gray-900 transition-all duration-200" style={{ width: '256px' }}>
      <div class="sidebar-header flex items-center justify-between px-4 py-3 border-b border-gray-700">
        <div class="sidebar-logo text-white font-bold text-lg">{props.title}</div>
        <button class="sidebar-toggle text-gray-400 hover:text-white px-2 text-lg" onClick={() => setCollapsed(c => !c)}>≡</button>
      </div>
      <nav class="sidebar-nav flex-1 overflow-y-auto py-2">
        <For each={items}>{(item, i) => (
          <a class="sidebar-item flex items-center gap-3 px-4 py-2 text-gray-300 hover:bg-gray-800 hover:text-white" onClick={() => setActiveId(item.id)}>
            <span class="sidebar-item-icon w-5 text-center">{item.icon}</span>
            <span class="sidebar-item-label text-sm flex-1">{item.label}</span>
            <span class="sidebar-item-badge ml-auto text-xs bg-gray-700 px-2 py-0.5 rounded-full">{item.badge}</span>
          </a>
        )}</For>
      </nav>
      <Show when={collapsed()} fallback={<div class="sidebar-footer-expanded text-center text-xs text-gray-500 py-3 border-t border-gray-700">v1.0.0</div>}>
        <div class="sidebar-footer-collapsed text-center text-xs text-gray-500 py-3 border-t border-gray-700">•••</div>
      </Show>
    </aside>
  )
}
`

const HEADER = `
import { createSignal, For } from 'solid-js'
function Header(props) {
  const [menuOpen, setMenuOpen] = createSignal(false)
  const crumbs = props.crumbs ?? []
  const sticky = props.sticky ?? true
  return sticky ? (
    <header class="header-sticky sticky top-0 z-40 flex items-center justify-between px-6 py-4 bg-white shadow-md" style={{ position: 'sticky', top: '0px' }}>
      <div class="header-left flex items-center gap-4">
        <button class="header-menu-btn text-gray-600 text-xl" onClick={() => setMenuOpen(!menuOpen())}>≡</button>
        <div class="header-logo text-xl font-bold text-gray-900">{props.logo}</div>
        <nav class="header-breadcrumbs flex items-center gap-1 text-sm">
          <For each={crumbs}>{(crumb, idx) => (
            <span class="header-crumb flex items-center gap-1 text-gray-500">
              <a class="header-crumb-link hover:text-blue-600 transition-colors" href={crumb.href}>{crumb.label}</a>
              <span class="header-crumb-sep text-gray-300 mx-1">/</span>
            </span>
          )}</For>
        </nav>
      </div>
      <div class="header-right flex items-center gap-2">
        <button class="header-action px-3 py-1.5 rounded text-sm text-gray-600 hover:bg-gray-100">{props.actionLabel}</button>
        <div class="header-avatar w-8 h-8 rounded-full bg-blue-500 text-white flex items-center justify-center text-sm font-semibold">{props.initials}</div>
      </div>
    </header>
  ) : (
    <header class="header-normal flex items-center justify-between px-6 py-4 bg-white border-b border-gray-200">
      <div class="header-left-normal flex items-center gap-3">
        <button class="header-menu-btn-normal text-gray-600 text-xl" onClick={() => setMenuOpen(!menuOpen())}>≡</button>
        <div class="header-logo-normal text-xl font-bold text-gray-900">{props.logo}</div>
      </div>
      <div class="header-right-normal flex items-center gap-2">
        <button class="header-action-normal px-3 py-1.5 rounded text-sm text-gray-600 hover:bg-gray-100">{props.actionLabel}</button>
      </div>
    </header>
  )
}
`

const CONTENT_AREA = `
import { createSignal, For, Show } from 'solid-js'
function ContentArea(props) {
  const [loading, setLoading] = createSignal(props.loading ?? false)
  const sections = props.sections ?? []
  return (
    <main class="content-area flex-1 overflow-y-auto p-6 bg-gray-50" style={{ minHeight: '0px' }}>
      <Show when={!loading()} fallback={
        <div class="content-loading flex flex-col items-center justify-center py-20">
          <div class="content-spinner h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600"></div>
          <span class="content-loading-text mt-3 text-gray-500 text-sm">Loading content...</span>
        </div>
      }>
        <div class="content-body">
          <For each={sections}>{(section) => (
            <section class="content-section mb-6 rounded-lg bg-white p-6 shadow-sm border border-gray-100">
              <h2 class="content-section-title text-lg font-semibold text-gray-900 mb-3">{section.title}</h2>
              <p class="content-section-body text-gray-600 text-sm leading-relaxed">{section.body}</p>
              <div class="content-section-meta mt-3 flex items-center gap-3 text-xs text-gray-400">
                <span class="content-section-author">{section.author}</span>
                <span class="content-section-date">{section.date}</span>
              </div>
            </section>
          )}</For>
        </div>
      </Show>
    </main>
  )
}
`

const FOOTER = `
import { For } from 'solid-js'
function Footer(props) {
  const year = new Date().getFullYear()
  const linkGroups = props.linkGroups ?? []
  return (
    <footer class="footer bg-gray-900 text-gray-300" style={{ minHeight: '200px' }}>
      <div class="footer-container mx-auto max-w-6xl px-6 py-8 grid grid-cols-1 md:grid-cols-4 gap-8">
        <For each={linkGroups}>{(group) => (
          <div class="footer-group flex flex-col gap-2">
            <h3 class="footer-group-title text-sm font-semibold text-white uppercase tracking-wide mb-2">{group.title}</h3>
            <ul class="footer-links flex flex-col gap-1">
              <For each={group.links ?? []}>{(link) => (
                <li class="footer-list-item list-none">
                  <a class="footer-link text-sm text-gray-400 hover:text-white transition-colors" href={link.href}>{link.label}</a>
                </li>
              )}</For>
            </ul>
          </div>
        )}</For>
      </div>
      <div class="footer-bottom border-t border-gray-700 mt-6 pt-4 text-center text-xs text-gray-500">
        © {year} {props.companyName}. All rights reserved.
      </div>
    </footer>
  )
}
`

const BREADCRUMB = `
import { For } from 'solid-js'
function Breadcrumb(props) {
  const items = props.items ?? []
  const maxItems = props.maxItems ?? 4
  const visibleItems = items.length > maxItems ? items.slice(-maxItems) : items
  const showEllipsis = items.length > maxItems
  return (
    <nav class="breadcrumb flex items-center gap-1 text-sm" style={{ padding: '8px 0px' }}>
      <a class="breadcrumb-home text-gray-400 hover:text-blue-600 transition-colors" href="/">Home</a>
      {showEllipsis && <span class="breadcrumb-ellipsis text-gray-400 mx-1">…</span>}
      <For each={visibleItems}>{(item, index) => (
        <span class="breadcrumb-item flex items-center gap-1">
          <span class="breadcrumb-separator text-gray-300 mx-1">/</span>
          {item.href ? (
            <a class="breadcrumb-link text-gray-500 hover:text-blue-600 transition-colors" href={item.href}>{item.label}</a>
          ) : (
            <span class="breadcrumb-current font-medium text-gray-900">{item.label}</span>
          )}
        </span>
      )}</For>
    </nav>
  )
}
`

const GRID_LAYOUT = `
import { createMemo, For } from 'solid-js'
function GridLayout(props) {
  const cols = props.cols ?? 3
  const gap = props.gap ?? '16px'
  const gridTemplate = createMemo(() => \`repeat(\${cols}, minmax(0, 1fr))\`)
  const gridStyle = createMemo(() => ({
    display: 'grid',
    'grid-template-columns': gridTemplate(),
    gap: gap,
  }))
  return (
    <div class="grid-layout w-full" style={gridStyle()}>
      <For each={props.cells ?? []}>{(cell, i) => (
        <div class="grid-cell border border-gray-200 rounded-lg p-4 bg-white shadow-sm" style={{ minHeight: '80px' }}>
          <h3 class="grid-cell-title text-sm font-semibold text-gray-900 mb-1">{cell.title}</h3>
          <p class="grid-cell-content text-xs text-gray-500 leading-relaxed">{cell.content}</p>
          <div class="grid-cell-footer mt-3 flex items-center justify-between text-xs text-gray-400">
            <span class="grid-cell-index">#{i() + 1}</span>
            <span class="grid-cell-tag">{cell.tag}</span>
          </div>
        </div>
      )}</For>
    </div>
  )
}
`

// AppShell returning <Show> as root — a non-DOM component. Must throw.
const SHOW_ROOT = `
import { Show } from 'solid-js'
function AppShell(props) {
  return (
    <Show when={props.mobile}>
      <div class="app-shell-mobile flex flex-col min-h-screen">mobile shell</div>
    </Show>
  )
}
`

// Sidebar returning <For> as root — a non-DOM component. Must throw.
const FOR_ROOT = `
import { For } from 'solid-js'
function Sidebar(props) {
  return (
    <For each={props.items ?? []}>
      {(item) => <div class="sidebar-item p-2">{item.label}</div>}
    </For>
  )
}
`

// Two layout components in one file. They must share a single runtime import
// while each forwards its own roots. AppShell = 3 roots, Footer = 3 roots.
const COMBINED = `
import { createSignal, createMemo, For } from 'solid-js'
function AppShell(props) {
  const [isMobile, setIsMobile] = createSignal(props.mobile ?? false)
  const navItems = createMemo(() => props.navItems ?? [])
  return isMobile() ? (
    <div class="app-shell-mobile flex flex-col min-h-screen bg-gray-50" style={{ minHeight: '100vh' }}>
      <header class="mobile-header flex items-center px-4 py-3 bg-blue-600 text-white">{props.title}</header>
      <main class="mobile-main flex-1 overflow-y-auto p-4">{props.children}</main>
    </div>
  ) : (
    <div class="app-shell-desktop flex min-h-screen bg-gray-100" style={{ minHeight: '100vh' }}>
      <aside class="desktop-sidebar w-64 bg-gray-900">
        <nav class="desktop-nav py-2">
          <For each={navItems()}>{(item) => (
            <a class="desktop-nav-link block px-4 py-2 text-gray-300 hover:bg-gray-800" href={item.href}>{item.label}</a>
          )}</For>
        </nav>
      </aside>
      <main class="desktop-main flex-1 overflow-y-auto">{props.children}</main>
    </div>
  )
}
function Footer(props) {
  const year = new Date().getFullYear()
  const linkGroups = props.linkGroups ?? []
  return (
    <footer class="footer bg-gray-900 text-gray-300" style={{ minHeight: '200px' }}>
      <div class="footer-container mx-auto max-w-6xl px-6 py-8 grid grid-cols-4 gap-8">
        <For each={linkGroups}>{(group) => (
          <div class="footer-group flex flex-col gap-2">
            <h3 class="footer-group-title text-sm font-semibold text-white uppercase mb-2">{group.title}</h3>
            <ul class="footer-links flex flex-col gap-1">
              <For each={group.links ?? []}>{(link) => (
                <li class="footer-list-item list-none">
                  <a class="footer-link text-sm text-gray-400 hover:text-white" href={link.href}>{link.label}</a>
                </li>
              )}</For>
            </ul>
          </div>
        )}</For>
      </div>
      <div class="footer-bottom border-t border-gray-700 mt-6 pt-4 text-center text-xs text-gray-500">
        © {year} {props.companyName}. All rights reserved.
      </div>
    </footer>
  )
}
`

describe('f21: mega real-world layout system', () => {
  // AppShell root is a ternary: mobile <div> + desktop <div>. The desktop
  // branch contains a <For> whose callback root <a> is forwarded with
  // `item.class`. Nested header/main/sidebar/nav elements stay plain.
  // Forwarded roots: mobile <div>, desktop <div>, For <a> => 3 each.
  it('appShell: ternary root (mobile/desktop) + For callback all forwarded; nested elements untouched', () => {
    const output = transform(APP_SHELL)
    // runtime import injected exactly once for the file
    expect(output).toContain('@liyang8246/solid-attr-forward/runtime')
    expect((output.match(/@liyang8246\/solid-attr-forward\/runtime/g) ?? []).length).toBe(1)
    // both ternary branches are DOM roots and get forwarded with props.class/props.style
    expect(output).toContain('_mergeClass("app-shell-mobile')
    expect(output).toContain('_mergeClass("app-shell-desktop')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // the For callback root <a class="desktop-nav-link"> is forwarded using its param name `item`
    expect(output).toContain('_mergeClass("desktop-nav-link')
    expect(output).toContain('item.class')
    expect(output).toContain('item.style')
    // nested element classes are preserved verbatim and NOT wrapped
    expect(output).toContain('class="mobile-header')
    expect(output).not.toContain('_mergeClass("mobile-header')
    expect(output).toContain('class="desktop-sidebar')
    expect(output).not.toContain('_mergeClass("desktop-sidebar')
    expect(output).toContain('class="desktop-nav-icon')
    expect(output).not.toContain('_mergeClass("desktop-nav-icon')
    expect(output).toContain('class="desktop-main')
    expect(output).not.toContain('_mergeClass("desktop-main')
    // 3 forwarded roots: mobile <div>, desktop <div>, For <a> => 3 of each helper
    expect(countMergeClassCalls(output)).toBe(3)
    expect(countMergeStyleCalls(output)).toBe(3)
  })

  // Sidebar root is a single <aside>. The <For> callback root <a> is forwarded
  // with `item.class`. The <Show> fallback + children are inline JSX (not
  // arrow functions) so they are NOT visited and keep plain classes.
  // Forwarded roots: <aside>, For <a> => 2 each.
  it('sidebar: single <aside> root + For callback forwarded; Show children/fallback untouched', () => {
    const output = transform(SIDEBAR)
    expect(output).toContain('@liyang8246/solid-attr-forward/runtime')
    expect(output).toContain('_mergeClass("sidebar flex')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // For callback <a class="sidebar-item"> forwarded with item.class/item.style
    expect(output).toContain('_mergeClass("sidebar-item')
    expect(output).toContain('item.class')
    expect(output).toContain('item.style')
    // Show fallback/children are inline JSX (not functions) -> not forwarded
    expect(output).toContain('class="sidebar-footer-expanded')
    expect(output).not.toContain('_mergeClass("sidebar-footer-expanded')
    expect(output).toContain('class="sidebar-footer-collapsed')
    expect(output).not.toContain('_mergeClass("sidebar-footer-collapsed')
    // nested header/logo/icon/label/badge classes preserved verbatim
    expect(output).toContain('class="sidebar-logo')
    expect(output).not.toContain('_mergeClass("sidebar-logo')
    expect(output).toContain('class="sidebar-item-badge')
    expect(output).not.toContain('_mergeClass("sidebar-item-badge')
    expect(output).toContain('class="sidebar-nav')
    expect(output).not.toContain('_mergeClass("sidebar-nav')
    // 2 forwarded roots: <aside> + For <a>
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  // Header root is a ternary: sticky <header> + normal <header>. The sticky
  // branch contains a <For> whose callback root <span> is forwarded with
  // `crumb.class`; the nested <a>/<span> inside it stay plain.
  // Forwarded roots: sticky <header>, normal <header>, For <span> => 3 each.
  it('header: sticky/normal ternary root + For breadcrumb callback forwarded; nested crumbs untouched', () => {
    const output = transform(HEADER)
    expect(output).toContain('@liyang8246/solid-attr-forward/runtime')
    // both ternary branches forwarded
    expect(output).toContain('_mergeClass("header-sticky')
    expect(output).toContain('_mergeClass("header-normal')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // For callback <span class="header-crumb"> forwarded with crumb.class/crumb.style
    expect(output).toContain('_mergeClass("header-crumb flex')
    expect(output).toContain('crumb.class')
    expect(output).toContain('crumb.style')
    // nested crumb link/separator are children of the For callback root -> not forwarded
    expect(output).toContain('class="header-crumb-link')
    expect(output).not.toContain('_mergeClass("header-crumb-link')
    expect(output).toContain('class="header-crumb-sep')
    expect(output).not.toContain('_mergeClass("header-crumb-sep')
    // nested logo/avatar/action classes preserved verbatim
    expect(output).toContain('class="header-logo')
    expect(output).not.toContain('_mergeClass("header-logo')
    expect(output).toContain('class="header-avatar')
    expect(output).not.toContain('_mergeClass("header-avatar')
    expect(output).toContain('class="header-action')
    expect(output).not.toContain('_mergeClass("header-action')
    // 3 forwarded roots: sticky <header>, normal <header>, For <span>
    expect(countMergeClassCalls(output)).toBe(3)
    expect(countMergeStyleCalls(output)).toBe(3)
  })

  // ContentArea root is a single <main>. The <For> callback root <section> is
  // forwarded with `section.class`. The <Show> fallback (a loading spinner
  // <div>) is inline JSX in a prop, not a function, so it is NOT forwarded.
  // Forwarded roots: <main>, For <section> => 2 each.
  it('contentArea: <main> root + For section callback forwarded; Show loading fallback untouched', () => {
    const output = transform(CONTENT_AREA)
    expect(output).toContain('@liyang8246/solid-attr-forward/runtime')
    expect(output).toContain('_mergeClass("content-area')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // For callback <section class="content-section"> forwarded with section.class/section.style
    expect(output).toContain('_mergeClass("content-section')
    expect(output).toContain('section.class')
    expect(output).toContain('section.style')
    // Show fallback is inline JSX (not a function) -> not forwarded
    expect(output).toContain('class="content-loading')
    expect(output).not.toContain('_mergeClass("content-loading')
    expect(output).toContain('class="content-spinner')
    expect(output).not.toContain('_mergeClass("content-spinner')
    expect(output).toContain('class="content-loading-text')
    expect(output).not.toContain('_mergeClass("content-loading-text')
    // nested section title/body/meta preserved verbatim
    expect(output).toContain('class="content-section-title')
    expect(output).not.toContain('_mergeClass("content-section-title')
    expect(output).toContain('class="content-section-meta')
    expect(output).not.toContain('_mergeClass("content-section-meta')
    expect(output).toContain('class="content-section-body')
    expect(output).not.toContain('_mergeClass("content-section-body')
    // 2 forwarded roots: <main> + For <section>
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  // Footer root is a single <footer>. Two NESTED <For> loops: the outer
  // callback <div> forwards with `group.class`, the inner callback <li>
  // forwards with `link.class`. The inner <a> (child of <li>) stays plain.
  // Forwarded roots: <footer>, outer For <div>, inner For <li> => 3 each.
  it('footer: <footer> root + two nested For callbacks forwarded; inner link <a> untouched', () => {
    const output = transform(FOOTER)
    expect(output).toContain('@liyang8246/solid-attr-forward/runtime')
    expect(output).toContain('_mergeClass("footer bg-gray-900')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // outer For <div class="footer-group"> forwarded with group.class/group.style
    expect(output).toContain('_mergeClass("footer-group')
    expect(output).toContain('group.class')
    expect(output).toContain('group.style')
    // inner For <li class="footer-list-item"> forwarded with link.class/link.style
    expect(output).toContain('_mergeClass("footer-list-item')
    expect(output).toContain('link.class')
    expect(output).toContain('link.style')
    // nested <a class="footer-link"> is a child of <li> -> not forwarded
    expect(output).toContain('class="footer-link')
    expect(output).not.toContain('_mergeClass("footer-link')
    // nested group title / bottom bar preserved verbatim
    expect(output).toContain('class="footer-group-title')
    expect(output).not.toContain('_mergeClass("footer-group-title')
    expect(output).toContain('class="footer-bottom')
    expect(output).not.toContain('_mergeClass("footer-bottom')
    expect(output).toContain('class="footer-links')
    expect(output).not.toContain('_mergeClass("footer-links')
    // 3 forwarded roots: <footer>, outer For <div>, inner For <li>
    expect(countMergeClassCalls(output)).toBe(3)
    expect(countMergeStyleCalls(output)).toBe(3)
  })

  // Breadcrumb root is a single <nav>. The <For> callback root <span> is
  // forwarded with `item.class`. The ternary <a>/<span> and the logical &&
  // separator inside the callback are CHILDREN of the root <span>, so they
  // are not collected as roots and keep plain classes. The home link and
  // ellipsis (children of <nav>) likewise stay plain.
  // Forwarded roots: <nav>, For <span> => 2 each.
  it('breadcrumb: <nav> root + For item callback forwarded; nested link/current/separator untouched', () => {
    const output = transform(BREADCRUMB)
    expect(output).toContain('@liyang8246/solid-attr-forward/runtime')
    expect(output).toContain('_mergeClass("breadcrumb flex')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // For callback <span class="breadcrumb-item"> forwarded with item.class/item.style
    expect(output).toContain('_mergeClass("breadcrumb-item')
    expect(output).toContain('item.class')
    expect(output).toContain('item.style')
    // nested link/current/separator are children of the For root <span> -> not forwarded
    expect(output).toContain('class="breadcrumb-link')
    expect(output).not.toContain('_mergeClass("breadcrumb-link')
    expect(output).toContain('class="breadcrumb-current')
    expect(output).not.toContain('_mergeClass("breadcrumb-current')
    expect(output).toContain('class="breadcrumb-separator')
    expect(output).not.toContain('_mergeClass("breadcrumb-separator')
    // home link + ellipsis are children of <nav> root -> not forwarded
    expect(output).toContain('class="breadcrumb-home')
    expect(output).not.toContain('_mergeClass("breadcrumb-home')
    expect(output).toContain('class="breadcrumb-ellipsis')
    expect(output).not.toContain('_mergeClass("breadcrumb-ellipsis')
    // 2 forwarded roots: <nav> + For <span>
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  // GridLayout root is a <div> whose style is a computed memo (gridStyle()).
  // The existing style expression is wrapped: mergeStyle(gridStyle(), props.style).
  // The <For> callback root <div> has an inline style object that is wrapped
  // with `cell.style`. Nested cell title/content/footer stay plain.
  // Forwarded roots: root <div>, For <div> => 2 each.
  it('gridLayout: <div> root with computed style + For cell callback forwarded; nested titles untouched', () => {
    const output = transform(GRID_LAYOUT)
    expect(output).toContain('@liyang8246/solid-attr-forward/runtime')
    expect(output).toContain('_mergeClass("grid-layout')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // root style is gridStyle() -> wrapped as _mergeStyle(gridStyle(), props.style)
    expect(output).toContain('_mergeStyle(gridStyle()')
    // For callback <div class="grid-cell"> forwarded with cell.class/cell.style
    expect(output).toContain('_mergeClass("grid-cell border')
    expect(output).toContain('cell.class')
    expect(output).toContain('cell.style')
    // For callback inline style object { minHeight: '80px' } wrapped with cell.style
    expect(output).toContain('_mergeStyle({')
    // nested cell title/content/footer/index/tag preserved verbatim
    expect(output).toContain('class="grid-cell-title')
    expect(output).not.toContain('_mergeClass("grid-cell-title')
    expect(output).toContain('class="grid-cell-content')
    expect(output).not.toContain('_mergeClass("grid-cell-content')
    expect(output).toContain('class="grid-cell-footer')
    expect(output).not.toContain('_mergeClass("grid-cell-footer')
    expect(output).toContain('class="grid-cell-index')
    expect(output).not.toContain('_mergeClass("grid-cell-index')
    // the createMemo + template-literal computation survives untouched
    expect(output).toContain('createMemo')
    expect(output).toContain('grid-template-columns')
    // 2 forwarded roots: <div> root + For <div> cell
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  // <Show> is capitalized -> a SolidJS component, not a DOM element. Per spec,
  // a top-level component returning a non-DOM root throws at compile time
  // rather than silently forwarding onto a component.
  it('throws when AppShell returns <Show> as root (non-DOM component)', () => {
    expect(() => transform(SHOW_ROOT)).toThrow(/non-DOM/)
    // the error message calls out the offending tag and the enclosing component name
    expect(() => transform(SHOW_ROOT)).toThrow(/Show/)
    expect(() => transform(SHOW_ROOT)).toThrow(/AppShell/)
  })

  // <For> is capitalized -> a SolidJS component, not a DOM element. The throw
  // happens on the top-level Sidebar enter, before the nested render callback
  // is ever visited.
  it('throws when Sidebar returns <For> as root (non-DOM component)', () => {
    expect(() => transform(FOR_ROOT)).toThrow(/non-DOM/)
    expect(() => transform(FOR_ROOT)).toThrow(/For/)
    expect(() => transform(FOR_ROOT)).toThrow(/Sidebar/)
  })

  // Two top-level layout components in one file. A single runtime import is
  // injected for the whole Program; every forwarded root across both
  // components is counted. AppShell = 3 roots (mobile <div>, desktop <div>,
  // For <a>). Footer = 3 roots (<footer>, outer For <div>, inner For <li>).
  // Total = 6 forwarded roots of each kind, 1 import.
  it('combined file: AppShell + Footer share one runtime import; all 6 roots forwarded', () => {
    const output = transform(COMBINED)
    // a single runtime import is injected for the whole file
    expect(output).toContain('@liyang8246/solid-attr-forward/runtime')
    expect((output.match(/@liyang8246\/solid-attr-forward\/runtime/g) ?? []).length).toBe(1)
    // AppShell forwards (mobile + desktop + For item)
    expect(output).toContain('_mergeClass("app-shell-mobile')
    expect(output).toContain('_mergeClass("app-shell-desktop')
    expect(output).toContain('item.class')
    // Footer forwards (root + outer For group + inner For link)
    expect(output).toContain('_mergeClass("footer bg-gray-900')
    expect(output).toContain('group.class')
    expect(output).toContain('link.class')
    // props.class/props.style referenced by both component roots
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // AppShell (3) + Footer (3) = 6 forwarded roots of each kind
    expect(countMergeClassCalls(output)).toBe(6)
    expect(countMergeStyleCalls(output)).toBe(6)
  })
})

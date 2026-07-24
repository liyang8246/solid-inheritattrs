import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, transform } from '../_helpers'

// Real-world navigation component stress tests. Each test feeds a realistic
// SolidJS nav widget through transform() and asserts the plugin forwards
// class/style onto every DOM root it detects.
//
// Forwarding rules exercised here:
//  - A top-level component's direct-return DOM root is forwarded against
//    `props`. A <For> render callback `(item) => <li />` is ALSO a function
//    node with a plain identifier param, so its DOM root is forwarded against
//    the callback's own param name (e.g. `item.class`).
//  - Ternary returns forward BOTH branches; logical `cond && <el/>` forwards
//    the right-hand element; null/false branches are ignored.
//  - Nested <For> inside a <For> yields an additional forwarded root with its
//    own param (second-level root).
//  - Skip rules: a DOM root carrying a JSXSpreadAttribute ({...rest}) is
//    skipped entirely; a root whose existing class/style value already
//    references props.class/props.style is skipped (already forwarded).
//  - Non-DOM roots (<Show>, <Switch>, <For>, <Portal>) on a TOP-LEVEL
//    component throw a compile-time error. Nested functions (For callbacks,
//    map helpers) with non-DOM roots are silently skipped, never thrown.
//  - One-param block-body handlers `(e) => { if (e.key) ... }` collect zero
//    roots (no return) -> skipped. No-param arrows `() => fn()` are skipped at
//    the params guard.
//  - For every forwarded DOM root the plugin emits exactly one `_mergeClass(`
//    and one `_mergeStyle(` call, so countMergeClassCalls ===
//    countMergeStyleCalls === forwarded root count. The runtime import is
//    injected exactly once per file.

describe('top navbar', () => {
  // Root <nav> (props) + one <For> item callback <li> (item) = 2 roots. The
  // brand <a>, menu <ul>, hamburger <button> and bar <span> are children ->
  // plain. The no-param arrow `() => setOpen(!open())` is skipped at the
  // params guard.
  it('forwards the root nav + item For callback li (2 merges); brand/menu/hamburger children plain', () => {
    const output = transform(`
import { createSignal, For } from 'solid-js'
function TopNavbar(props) {
  const [open, setOpen] = createSignal(false)
  return (
    <nav class="topnav fixed top-0 inset-x-0 z-50 bg-white shadow-md" aria-label="Top" role="navigation">
      <a class="brand text-lg font-bold text-gray-900" href="/">{props.brand}</a>
      <ul class="topnav-menu hidden md:flex items-center gap-1" role="menubar">
        <For each={props.items}>{(item) => (
          <li class="topnav-item" role="none">
            <a class={\`topnav-link px-3 py-2 rounded text-sm \${item.current ? 'text-blue-600' : 'text-gray-700'}\`} href={item.href} role="menuitem">{item.label}</a>
          </li>
        )}</For>
      </ul>
      <button class="hamburger md:hidden p-2" aria-label="Menu" aria-expanded={open()} onClick={() => setOpen(!open())}>
        <span class="bar block w-6 h-0.5 bg-gray-700"></span>
      </button>
    </nav>
  )
}
`)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('item.class')
    expect(output).toContain('item.style')
    expect(output).toContain('_mergeClass("topnav-item"')
    // children keep plain classes
    expect(output).toContain('class="brand text-lg font-bold text-gray-900"')
    expect(output).toContain('class="topnav-menu hidden')
    expect(output).toContain('class="hamburger md:hidden p-2"')
    expect(output).toContain('class="bar block w-6 h-0.5 bg-gray-700"')
    // dynamic item-link class survives inside the merge
    expect(output).toContain('topnav-link px-3 py-2')
    expect(output).toContain('text-blue-600')
    // reactivity + a11y preserved
    expect(output).toContain('createSignal')
    expect(output).toContain('aria-label="Top"')
    expect(output).toContain('aria-expanded={open()}')
  })

  // True ternary RETURN: both <nav> branches forwarded against props, plus
  // each branch's own <For> item callback <a> forwarded against `item` ->
  // 4 roots. The no-param arrows `() => props.onChange?.()` would be skipped
  // (none here).
  it('forwards BOTH ternary navbar branches + both For callback anchors (4 merges)', () => {
    const output = transform(`
import { For } from 'solid-js'
function ResponsiveNavbar(props) {
  const mobile = () => props.mobile ?? false
  return mobile() ? (
    <nav class="rnav-mobile fixed inset-0 z-50 bg-white p-4" aria-label="Mobile" role="navigation">
      <For each={props.items}>{(item) => (
        <a class={\`rnav-link block py-2 text-sm \${item.current ? 'text-blue-600' : 'text-gray-700'}\`} href={item.href}>{item.label}</a>
      )}</For>
    </nav>
  ) : (
    <nav class="rnav-desktop fixed top-0 inset-x-0 z-50 bg-white shadow" aria-label="Desktop" role="navigation">
      <For each={props.items}>{(item) => (
        <a class={\`rnav-link inline-block px-3 py-2 text-sm \${item.current ? 'text-blue-600' : 'text-gray-700'}\`} href={item.href}>{item.label}</a>
      )}</For>
    </nav>
  )
}
`)
    expect(countMergeClassCalls(output)).toBe(4)
    expect(countMergeStyleCalls(output)).toBe(4)
    // both ternary branches reference props
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('rnav-mobile fixed inset-0')
    expect(output).toContain('rnav-desktop fixed top-0')
    // both For callbacks reference their own param
    expect(output).toContain('item.class')
    expect(output).toContain('item.style')
    expect(output).toContain('rnav-link block py-2')
    expect(output).toContain('rnav-link inline-block')
    expect(output).toContain('aria-label="Mobile"')
    expect(output).toContain('aria-label="Desktop"')
  })
})

describe('sidebar nav', () => {
  // Root <aside> (props) + outer <For> section callback <div> (section) +
  // nested <For> link callback <li> (link) = 3 roots. The inner <nav> is a
  // CHILD of <aside> -> plain. The brand span and h3 stay plain.
  it('forwards root aside + section For div + nested link For li (3 merges); inner nav stays plain', () => {
    const output = transform(`
import { For } from 'solid-js'
function SidebarNav(props) {
  return (
    <aside class="sidebar fixed inset-y-0 left-0 w-64 bg-gray-900 text-gray-300 flex flex-col" aria-label="Sidebar" role="navigation">
      <div class="sidebar-header px-4 h-16 flex items-center border-b border-gray-700">
        <span class="brand text-lg font-bold text-white">{props.brand}</span>
      </div>
      <nav class="sidebar-body flex-1 overflow-y-auto py-2" aria-label="Sections">
        <For each={props.sections}>{(section) => (
          <div class="sidebar-section px-2 mb-4">
            <h3 class="section-title px-3 text-xs uppercase font-semibold text-gray-500">{section.title}</h3>
            <ul class="section-links" role="list">
              <For each={section.links}>{(link) => (
                <li class="link-item" role="listitem">
                  <a class={\`section-link flex items-center gap-2 px-3 py-2 rounded text-sm \${link.active ? 'bg-blue-600 text-white' : 'hover:bg-gray-800'}\`} href={link.href} aria-current={link.active ? 'page' : undefined}>
                    {link.icon && <span class="link-icon w-5 h-5" aria-hidden="true">{link.icon}</span>}
                    <span class="link-label">{link.label}</span>
                  </a>
                </li>
              )}</For>
            </ul>
          </div>
        )}</For>
      </nav>
    </aside>
  )
}
`)
    expect(countMergeClassCalls(output)).toBe(3)
    expect(countMergeStyleCalls(output)).toBe(3)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('section.class')
    expect(output).toContain('section.style')
    expect(output).toContain('link.class')
    expect(output).toContain('link.style')
    expect(output).toContain('_mergeClass("sidebar-section px-2 mb-4"')
    expect(output).toContain('_mergeClass("link-item"')
    // the inner <nav> is a child -> stays plain
    expect(output).toContain('class="sidebar-body flex-1 overflow-y-auto py-2"')
    expect(output).toContain('class="section-title')
    expect(output).toContain('class="sidebar-header')
    // a11y preserved
    expect(output).toContain('aria-label="Sidebar"')
    expect(output).toContain('aria-current={link.active ? \'page\' : undefined}')
  })

  // Root <aside> carries a JSXSpreadAttribute ({...props.rest}) -> skipped
  // entirely. Only the <For> link callback <a> is forwarded against `item`.
  it('skips the spread-bearing aside root but still forwards the For callback anchor (1 merge)', () => {
    const output = transform(`
import { For } from 'solid-js'
function CollapsibleSidebar(props) {
  const collapsed = () => props.collapsed ?? false
  return (
    <aside class={\`sidebar \${collapsed() ? 'w-16' : 'w-64'}\`} {...props.rest} aria-label="Sidebar" role="navigation">
      <For each={props.items}>{(item) => (
        <a class="sidebar-link block px-3 py-2 text-sm text-gray-300 hover:bg-gray-800" href={item.href}>{item.label}</a>
      )}</For>
    </aside>
  )
}
`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    // only the For callback references its own param (NOT props, root skipped)
    expect(output).toContain('item.class')
    expect(output).toContain('item.style')
    expect(output).toContain('_mergeClass("sidebar-link block')
    // the spread survives verbatim on the root
    expect(output).toContain('{...props.rest}')
    // the root template-literal class is NOT wrapped (spread skips it)
    expect(output).not.toContain('_mergeClass(`sidebar')
    expect(output).toContain('collapsed()')
  })
})

describe('breadcrumb', () => {
  // Root <nav> (props) + <For> crumb callback <li> (crumb) = 2 roots. The
  // inline ternary `{i() === last() ? <span> : <a>}` is a CHILD expression
  // inside the <li>, so its branches are NOT roots and keep plain classes.
  it('forwards root nav + crumb For callback li (2 merges); inline ternary branches stay plain', () => {
    const output = transform(`
import { For } from 'solid-js'
function Breadcrumb(props) {
  const crumbs = () => props.crumbs ?? []
  const last = () => crumbs().length - 1
  return (
    <nav class="breadcrumb flex items-center gap-1 text-sm" aria-label="Breadcrumb" role="navigation">
      <ol class="crumb-list flex items-center gap-1" role="list">
        <For each={crumbs()}>{(crumb, i) => (
          <li class="crumb-item flex items-center gap-1" role="listitem">
            {i() > 0 && <span class="crumb-sep mx-1 text-gray-400" aria-hidden="true">/</span>}
            {i() === last()
              ? <span class="crumb-current font-medium text-gray-700">{crumb.label}</span>
              : <a class="crumb-link text-blue-600 hover:underline" href={crumb.href}>{crumb.label}</a>}
          </li>
        )}</For>
      </ol>
    </nav>
  )
}
`)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('crumb.class')
    expect(output).toContain('crumb.style')
    expect(output).toContain('_mergeClass("breadcrumb flex')
    expect(output).toContain('_mergeClass("crumb-item flex')
    // inline-ternary branches + separator + list stay plain (not wrapped)
    expect(output).toContain('class="crumb-link text-blue-600 hover:underline"')
    expect(output).toContain('class="crumb-current font-medium text-gray-700"')
    expect(output).toContain('class="crumb-sep mx-1 text-gray-400"')
    expect(output).toContain('class="crumb-list flex items-center gap-1"')
    expect(output).not.toContain('_mergeClass("crumb-link')
    expect(output).not.toContain('_mergeClass("crumb-current')
    expect(output).toContain('aria-label="Breadcrumb"')
  })

  // Root <nav> already references props.class (in the template) AND props.style
  // (as the whole style value) -> already-forwarded skip applies to BOTH attrs
  // on the root. Only the <For> crumb callback <span> is forwarded against `c`.
  it('skips the root whose class/style already reference props.class/props.style (1 merge on the For only)', () => {
    const output = transform(`
import { For } from 'solid-js'
function PrefixedBreadcrumb(props) {
  return (
    <nav class={\`breadcrumb flex items-center gap-1 \${props.class ?? ''}\`} style={props.style} aria-label="Breadcrumb" role="navigation">
      <For each={props.crumbs}>{(c) => (
        <span class="crumb text-sm text-gray-600">{c.label}</span>
      )}</For>
    </nav>
  )
}
`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    // only the For callback root is forwarded (against its own param `c`)
    expect(output).toContain('c.class')
    expect(output).toContain('c.style')
    expect(output).toContain('_mergeClass("crumb text-sm')
    // the root is NOT wrapped (props.class already present in the template)
    expect(output).not.toContain('_mergeClass(`breadcrumb')
    // props.class / props.style remain as the user wrote them on the root
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
  })
})

describe('tab bar', () => {
  // Root <div> (props) + <For> tab callback <button> (tab) = 2 roots. The
  // one-param handler `handleKey` (block body, no return) is skipped. The
  // helper arrows `a => a + 1` / `a => a - 1` return numbers -> skipped. The
  // no-param `() => setActive(i())` is skipped at the params guard.
  it('forwards root div + tab For callback button (2 merges); roving-tabIndex handler untouched', () => {
    const output = transform(`
import { createSignal, For } from 'solid-js'
function TabBar(props) {
  const [active, setActive] = createSignal(props.default ?? 0)
  const handleKey = (e) => {
    if (e.key === 'ArrowRight') setActive(a => a + 1)
    if (e.key === 'ArrowLeft') setActive(a => a - 1)
  }
  return (
    <div class="tabbar flex border-b border-gray-200" role="tablist" aria-orientation="horizontal" onKeyDown={handleKey}>
      <For each={props.tabs}>{(tab, i) => (
        <button class={\`tab px-4 py-2 text-sm font-medium border-b-2 -mb-px \${active() === i() ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-600'}\`} role="tab" aria-selected={active() === i()} tabIndex={active() === i() ? 0 : -1} onClick={() => setActive(i())}>
          <span class="tab-label">{tab.label}</span>
        </button>
      )}</For>
    </div>
  )
}
`)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('tab.class')
    expect(output).toContain('tab.style')
    expect(output).toContain('tabbar flex border-b')
    expect(output).toContain('border-blue-600 text-blue-600')
    // the one-param keyboard handler is NOT forwarded
    expect(output).not.toContain('e.class')
    expect(output).not.toContain('e.style')
    // child label stays plain
    expect(output).toContain('class="tab-label"')
    expect(output).toContain('createSignal')
    expect(output).toContain('role="tablist"')
    expect(output).toContain('aria-selected={active() === i()}')
  })

  // Root <div> has class but NO style -> style is added with a null base:
  // `_mergeStyle(null, props.style)`. The <For> button has class + style ->
  // both wrapped. Tests the null-base path for a missing style attribute.
  it('adds a null-base mergeStyle onto the class-only root div (2 merges each)', () => {
    const output = transform(`
import { For } from 'solid-js'
function PillTabs(props) {
  return (
    <div class="pilltabs flex gap-1 p-1 bg-gray-100 rounded-lg" role="tablist">
      <For each={props.tabs}>{(tab) => (
        <button class={\`pill px-3 py-1.5 text-sm rounded-full \${tab.active ? 'bg-white text-blue-600 shadow' : 'text-gray-600'}\`} role="tab" aria-selected={tab.active} onClick={() => props.onChange?.(tab.id)}>{tab.label}</button>
      )}</For>
    </div>
  )
}
`)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    // the class-only root gets a null-base mergeStyle
    expect(output).toContain('_mergeStyle(null, props.style)')
    // the For callback references its own param
    expect(output).toContain('tab.class')
    expect(output).toContain('tab.style')
    expect(output).toContain('_mergeClass("pilltabs flex gap-1')
    expect(output).toContain('pill px-3 py-1.5')
    expect(output).toContain('bg-white text-blue-600 shadow')
    // the no-param click handler is skipped
    expect(output).not.toContain('tab.id.class')
    expect(output).toContain('aria-selected={tab.active}')
  })
})

describe('pagination', () => {
  // Root <nav> (props) + <For> page callback <button> (page) = 2 roots. The
  // prev/next <button>s are siblings of <For> inside <nav> -> children, plain.
  // The `pages` helper is a block-body arrow returning an array -> skipped.
  it('forwards root nav + page For callback button (2 merges); prev/next buttons stay plain', () => {
    const output = transform(`
import { For } from 'solid-js'
function Pagination(props) {
  const current = () => props.current ?? 1
  const total = () => props.total ?? 1
  const pages = () => {
    const arr = []
    for (let p = 1; p <= total(); p++) arr.push(p)
    return arr
  }
  return (
    <nav class="pagination flex items-center gap-1 py-2" aria-label="Pagination" role="navigation">
      <button class="page-prev px-3 py-1.5 rounded border text-sm" disabled={current() === 1} aria-label="Previous" onClick={() => props.onChange?.(current() - 1)}>‹</button>
      <For each={pages()}>{(page) => (
        <button class={\`page-num w-8 h-8 rounded text-sm border \${page === current() ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-700 border-gray-300'}\`} aria-current={page === current() ? 'page' : undefined} aria-label={\`Page \${page}\`} onClick={() => props.onChange?.(page)}>{page}</button>
      )}</For>
      <button class="page-next px-3 py-1.5 rounded border text-sm" disabled={current() === total()} aria-label="Next" onClick={() => props.onChange?.(current() + 1)}>›</button>
    </nav>
  )
}
`)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('page.class')
    expect(output).toContain('page.style')
    expect(output).toContain('_mergeClass("pagination flex')
    // prev/next buttons are children -> plain
    expect(output).toContain('class="page-prev px-3 py-1.5 rounded border text-sm"')
    expect(output).toContain('class="page-next px-3 py-1.5 rounded border text-sm"')
    expect(output).toContain('page-num w-8 h-8 rounded')
    expect(output).toContain('bg-blue-600 text-white border-blue-600')
    // the pages() helper returning an array is NOT forwarded
    expect(output).toContain('return arr')
    expect(output).toContain('aria-label="Pagination"')
    expect(output).toContain('aria-label="Previous"')
    expect(output).toContain('aria-label="Next"')
  })

  // Root is a JSX Fragment (<>...</>) on a top-level component -> throws a
  // compile-time error per spec. The nested <For>/<button> are irrelevant;
  // the throw happens at root detection.
  it('throws a compile-time error when a compact pagination returns a Fragment root', () => {
    const code = `
import { For } from 'solid-js'
function CompactPagination(props) {
  return (
    <>
      <button class="prev">‹</button>
      <For each={props.pages}>{(p) => <button class="page">{p}</button>}</For>
      <button class="next">›</button>
    </>
  )
}
`
    expect(() => transform(code)).toThrow(/Fragment/)
    expect(() => transform(code)).toThrow(/CompactPagination/)
  })
})

describe('menu dropdown', () => {
  // Root <div> (props) + <For> item callback <li> (item) = 2 roots. <Show>
  // is a CHILD of the root (not a root itself) so it does NOT throw. The
  // <ul> inside <Show> stays plain. `() => setOpen(o => !o)` is skipped at
  // the params guard; the inner `o => !o` returns a boolean -> skipped.
  it('forwards root div + item For callback li (2 merges); <Show> child is fine', () => {
    const output = transform(`
import { createSignal, For, Show } from 'solid-js'
function MenuDropdown(props) {
  const [open, setOpen] = createSignal(false)
  return (
    <div class="menu relative inline-block" role="presentation">
      <button class="menu-trigger flex items-center gap-1 px-3 py-2 text-sm border rounded" aria-haspopup="true" aria-expanded={open()} onClick={() => setOpen(o => !o)}>
        <span class="trigger-label">{props.label}</span>
        <svg class="caret w-4 h-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M5 7l5 5 5-5z" /></svg>
      </button>
      <Show when={open()}>
        <ul class="menu-list absolute mt-1 w-48 bg-white border rounded-md shadow-lg z-10" role="menu">
          <For each={props.items}>{(item) => (
            <li class={\`menu-item px-3 py-2 text-sm cursor-pointer \${item.disabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-100'}\`} role="menuitem" aria-disabled={item.disabled} onClick={() => props.onSelect?.(item)}>
              <span class="menu-label">{item.label}</span>
            </li>
          )}</For>
        </ul>
      </Show>
    </div>
  )
}
`)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('item.class')
    expect(output).toContain('item.style')
    expect(output).toContain('_mergeClass("menu relative inline-block"')
    expect(output).toContain('menu-item px-3 py-2 text-sm')
    // <Show> as a child is preserved verbatim (no throw, no forwarding)
    expect(output).toContain('Show when={open()}')
    // trigger/list children stay plain
    expect(output).toContain('class="menu-trigger flex')
    expect(output).toContain('class="menu-list absolute')
    expect(output).toContain('class="menu-label"')
    expect(output).toContain('createSignal')
    expect(output).toContain('aria-haspopup="true"')
  })

  // Return is a logical expression `open() && <div>` -> only the right-hand
  // <div> is collected as a root (the falsy branch is ignored). Plus the
  // <For> item callback <button> -> 2 roots. Tests logical-&& root detection.
  it('forwards the logical-&& flyout div + item For callback button (2 merges)', () => {
    const output = transform(`
import { createSignal, For } from 'solid-js'
function FlyoutMenu(props) {
  const [open, setOpen] = createSignal(false)
  return open() && (
    <div class="flyout absolute mt-1 w-48 bg-white border rounded-md shadow-lg" role="menu" aria-label={props.label}>
      <For each={props.items}>{(item) => (
        <button class="flyout-item block w-full px-3 py-2 text-left text-sm hover:bg-gray-100" role="menuitem" onClick={() => props.onSelect?.(item)}>{item.label}</button>
      )}</For>
    </div>
  )
}
`)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('item.class')
    expect(output).toContain('item.style')
    expect(output).toContain('flyout absolute mt-1 w-48')
    expect(output).toContain('_mergeClass("flyout-item block w-full')
    // the no-param select handler is skipped
    expect(output).not.toContain('item.id.class')
    expect(output).toContain('createSignal')
    expect(output).toContain('role="menu"')
    expect(output).toContain('aria-label={props.label}')
  })
})

describe('mega menu', () => {
  // Root <div> (props) + outer <For> category callback <div> (cat) + nested
  // <For> link callback <li> (link) = 3 roots. The trigger button, panel div,
  // h3, ul and anchors are children -> plain.
  it('forwards root div + category For div + nested link For li (3 merges)', () => {
    const output = transform(`
import { createSignal, For } from 'solid-js'
function MegaMenu(props) {
  const [open, setOpen] = createSignal(false)
  return (
    <div class={\`megamenu relative \${open() ? 'z-20' : ''}\`} onMouseenter={() => setOpen(true)} onMouseleave={() => setOpen(false)}>
      <button class="megamenu-btn px-4 py-2 text-sm font-medium hover:bg-gray-100" aria-haspopup="true" aria-expanded={open()} onClick={() => setOpen(o => !o)}>{props.label}</button>
      <div class={\`megamenu-panel absolute top-full left-0 mt-1 bg-white border rounded-lg shadow-xl \${open() ? 'flex gap-4 p-4' : 'hidden'}\`} role="region" aria-label={props.label}>
        <For each={props.categories}>{(cat) => (
          <div class="megamenu-col w-56">
            <h3 class="col-title text-xs uppercase font-semibold text-gray-500 mb-2">{cat.title}</h3>
            <ul class="col-links" role="group">
              <For each={cat.links}>{(link) => (
                <li class="col-link-item">
                  <a class="col-link flex items-center gap-2 px-2 py-1.5 text-sm text-gray-700 hover:bg-gray-100" href={link.href} role="menuitem" tabIndex={-1}>{link.label}</a>
                </li>
              )}</For>
            </ul>
          </div>
        )}</For>
      </div>
    </div>
  )
}
`)
    expect(countMergeClassCalls(output)).toBe(3)
    expect(countMergeStyleCalls(output)).toBe(3)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('cat.class')
    expect(output).toContain('cat.style')
    expect(output).toContain('link.class')
    expect(output).toContain('link.style')
    expect(output).toContain('megamenu relative')
    expect(output).toContain('_mergeClass("megamenu-col w-56"')
    expect(output).toContain('_mergeClass("col-link-item"')
    // children stay plain
    expect(output).toContain('class="megamenu-btn px-4 py-2')
    expect(output).toContain('class="col-title')
    expect(output).toContain('class="col-links"')
    expect(output).toContain('class="col-link flex items-center gap-2')
    expect(output).not.toContain('_mergeClass("col-link flex')
    expect(output).toContain('createSignal')
    expect(output).toContain('aria-haspopup="true"')
    expect(output).toContain('aria-expanded={open()}')
  })

  // Top-level component returns <Show> as its root -> capitalized = SolidJS
  // component, NOT a DOM element -> compile-time throw naming the tag and
  // the enclosing component. The inner <div> is irrelevant.
  it('throws a compile-time error when a mega menu returns <Show> as its root', () => {
    const code = `
import { Show } from 'solid-js'
function ConditionalMegaMenu(props) {
  return (
    <Show when={props.open}>
      <div class="mega fixed inset-0 bg-white shadow-xl" role="region">{props.label}</div>
    </Show>
  )
}
`
    expect(() => transform(code)).toThrow(/non-DOM/)
    expect(() => transform(code)).toThrow(/Show/)
    expect(() => transform(code)).toThrow(/ConditionalMegaMenu/)
  })
})

describe('mobile hamburger menu', () => {
  // Root <div> (props) + <For> item callback <a> (item) = 2 roots. The
  // <nav> lives inside <Show> -> a child, stays plain. The line spans and
  // hamburger button are children. `() => setOpen(o => !o)` skipped at the
  // params guard; `o => !o` returns boolean; `() => setOpen(false)` skipped.
  it('forwards root div + item For callback anchor (2 merges); slide-in nav inside <Show> stays plain', () => {
    const output = transform(`
import { createSignal, For, Show } from 'solid-js'
function HamburgerMenu(props) {
  const [open, setOpen] = createSignal(false)
  return (
    <div class="hamburger md:hidden">
      <button class="hamburger-btn p-2 rounded hover:bg-gray-100" aria-label="Open menu" aria-expanded={open()} aria-controls="mobile-menu" onClick={() => setOpen(o => !o)}>
        <span class="line block w-6 h-0.5 bg-gray-700 mb-1"></span>
        <span class="line block w-6 h-0.5 bg-gray-700"></span>
      </button>
      <Show when={open()}>
        <nav class="hamburger-menu fixed inset-0 z-40 bg-white p-4" aria-label="Mobile" role="navigation" id="mobile-menu">
          <For each={props.items}>{(item) => (
            <a class={\`hamburger-link block py-2 text-sm \${item.current ? 'text-blue-600' : 'text-gray-700'}\`} href={item.href} role="menuitem" onClick={() => setOpen(false)}>{item.label}</a>
          )}</For>
        </nav>
      </Show>
    </div>
  )
}
`)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('item.class')
    expect(output).toContain('item.style')
    expect(output).toContain('_mergeClass("hamburger md:hidden"')
    expect(output).toContain('hamburger-link block py-2')
    // the nav inside <Show> is a child -> plain
    expect(output).toContain('class="hamburger-menu fixed inset-0 z-40 bg-white p-4"')
    expect(output).toContain('class="hamburger-btn p-2 rounded hover:bg-gray-100"')
    expect(output).toContain('class="line block w-6 h-0.5 bg-gray-700"')
    expect(output).toContain('Show when={open()}')
    expect(output).toContain('createSignal')
    expect(output).toContain('aria-controls="mobile-menu"')
  })

  // Root <aside> has a template-literal class AND a style object literal.
  // Neither references props.class/props.style -> both wrapped. The <For>
  // link callback <a> is forwarded against `item`. Tests an ObjectExpression
  // style base (`{'transition-duration': '300ms'}`) being preserved as the
  // merge base.
  it('wraps a template-literal class and an object style on the slide-in aside root (2 merges)', () => {
    const output = transform(`
import { createSignal, For } from 'solid-js'
function SlideInMenu(props) {
  const [open, setOpen] = createSignal(false)
  return (
    <aside class={\`slidein fixed inset-y-0 left-0 w-64 bg-white shadow-lg transform transition-transform \${open() ? 'translate-x-0' : '-translate-x-full'}\`} style={{ 'transition-duration': '300ms' }} aria-label="Slide menu" role="navigation">
      <For each={props.items}>{(item) => (
        <a class="slidein-link block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100" href={item.href}>{item.label}</a>
      )}</For>
    </aside>
  )
}
`)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('item.class')
    expect(output).toContain('item.style')
    expect(output).toContain('slidein fixed inset-y-0 left-0')
    expect(output).toContain('translate-x-0')
    // the object style survives as the mergeStyle base
    expect(output).toContain('transition-duration')
    expect(output).toContain('_mergeClass("slidein-link block')
    expect(output).toContain('createSignal')
    expect(output).toContain('aria-label="Slide menu"')
  })
})

describe('stepper nav', () => {
  // Root <ol> (props) + <For> step callback <li> (step) = 2 roots. The
  // `status` helper is a block-body arrow returning a string -> skipped. The
  // connector/marker/label spans are children of <li> -> plain (NOT wrapped
  // even though they carry template-literal classes).
  it('forwards root ol + step For callback li (2 merges); status helper + marker spans untouched', () => {
    const output = transform(`
import { For } from 'solid-js'
function StepperNav(props) {
  const current = () => props.current ?? 0
  const status = (i) => i < current() ? 'complete' : i === current() ? 'active' : 'upcoming'
  return (
    <ol class="stepper flex items-center" role="list" aria-label="Steps">
      <For each={props.steps}>{(step, i) => (
        <li class={\`step flex items-center \${i() > 0 ? 'flex-1' : ''}\`} role="listitem" aria-current={i() === current() ? 'step' : undefined}>
          {i() > 0 && <span class={\`connector flex-1 h-0.5 mx-2 \${status(i()) === 'complete' ? 'bg-blue-600' : 'bg-gray-200'}\`} aria-hidden="true"></span>}
          <span class={\`marker w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium \${status(i()) === 'complete' ? 'bg-blue-600 text-white' : status(i()) === 'active' ? 'bg-blue-100 text-blue-700 border-2 border-blue-600' : 'bg-gray-100 text-gray-500'}\`}>{i() + 1}</span>
          <span class="step-label ml-2 text-sm font-medium text-gray-700">{step}</span>
        </li>
      )}</For>
    </ol>
  )
}
`)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('step.class')
    expect(output).toContain('step.style')
    expect(output).toContain('_mergeClass("stepper flex items-center"')
    expect(output).toContain('step flex items-center')
    // the status helper returning a string is NOT forwarded
    expect(output).toContain('const status =')
    // child spans keep their template-literal classes as plain attributes
    expect(output).toContain('connector flex-1 h-0.5 mx-2')
    expect(output).toContain('marker w-8 h-8 rounded-full')
    expect(output).toContain('bg-blue-600 text-white')
    expect(output).toContain('class="step-label ml-2 text-sm font-medium text-gray-700"')
    expect(output).not.toContain('_mergeClass(`connector')
    expect(output).toContain('aria-label="Steps"')
    expect(output).toContain('aria-current={i() === current()')
  })

  // Root <ul> (props) + <For> step callback <li> (step) = 2 roots. A simpler
  // vertical stepper exercising content/desc children that stay plain.
  it('forwards root ul + step For callback li on a vertical stepper (2 merges)', () => {
    const output = transform(`
import { For } from 'solid-js'
function VerticalStepper(props) {
  const current = () => props.current ?? 0
  return (
    <ul class="vstepper flex flex-col gap-4" role="list" aria-label="Vertical steps">
      <For each={props.steps}>{(step, i) => (
        <li class="vstep flex gap-3" role="listitem" aria-current={i() === current() ? 'step' : undefined}>
          <div class="vstep-marker w-8 h-8 rounded-full flex items-center justify-center text-sm bg-gray-100">{i() + 1}</div>
          <div class="vstep-content flex-1">
            <span class="vstep-title text-sm font-medium text-gray-900">{step.title}</span>
            <p class="vstep-desc text-xs text-gray-500">{step.description}</p>
          </div>
        </li>
      )}</For>
    </ul>
  )
}
`)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('step.class')
    expect(output).toContain('step.style')
    expect(output).toContain('_mergeClass("vstepper flex flex-col gap-4"')
    expect(output).toContain('_mergeClass("vstep flex gap-3"')
    // child marker/content/title/desc stay plain
    expect(output).toContain('class="vstep-marker w-8 h-8')
    expect(output).toContain('class="vstep-content flex-1"')
    expect(output).toContain('class="vstep-title')
    expect(output).toContain('class="vstep-desc')
    expect(output).toContain('aria-label="Vertical steps"')
  })
})

describe('wizard steps', () => {
  // Root <div> (props) + <For> step callback <li> (step) = 2 roots. The
  // wizard-actions <div> lives inside <Show> -> a child, stays plain. The
  // no-param arrows `() => props.onBack?.()` / `() => props.onNext?.()` are
  // skipped at the params guard.
  it('forwards root div + step For callback li (2 merges); action buttons inside <Show> plain', () => {
    const output = transform(`
import { For, Show } from 'solid-js'
function WizardSteps(props) {
  const active = () => props.active ?? 0
  const steps = () => props.steps ?? []
  return (
    <div class="wizard flex flex-col" role="navigation" aria-label="Wizard">
      <ol class="wizard-progress flex items-center gap-2 mb-4" role="list">
        <For each={steps()}>{(step, i) => (
          <li class={\`wizard-step flex items-center gap-2 \${i() === active() ? 'font-bold text-blue-600' : 'text-gray-500'}\`} role="listitem">
            <span class="wizard-dot w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center text-xs">{i() + 1}</span>
            <span class="wizard-name">{step}</span>
          </li>
        )}</For>
      </ol>
      <Show when={props.showActions ?? true}>
        <div class="wizard-actions flex justify-between mt-4">
          <button class="btn-back px-4 py-2 text-sm rounded border" onClick={() => props.onBack?.()}>Back</button>
          <button class="btn-next px-4 py-2 text-sm rounded bg-blue-600 text-white" onClick={() => props.onNext?.()}>{active() === steps().length - 1 ? 'Finish' : 'Next'}</button>
        </div>
      </Show>
    </div>
  )
}
`)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('step.class')
    expect(output).toContain('step.style')
    expect(output).toContain('_mergeClass("wizard flex flex-col"')
    expect(output).toContain('wizard-step flex items-center')
    expect(output).toContain('font-bold text-blue-600')
    // actions live inside <Show> -> children, plain
    expect(output).toContain('class="wizard-actions flex justify-between mt-4"')
    expect(output).toContain('class="btn-back px-4 py-2 text-sm rounded border"')
    expect(output).toContain('class="btn-next px-4 py-2 text-sm rounded bg-blue-600 text-white"')
    expect(output).toContain('class="wizard-dot w-6 h-6')
    expect(output).toContain('Show when={props.showActions ?? true}')
    expect(output).toContain('aria-label="Wizard"')
  })

  // Top-level component returns <Switch> as its root -> capitalized ->
  // non-DOM -> compile-time throw naming <Switch> and SwitchWizard.
  it('throws a compile-time error when a wizard returns <Switch> as its root', () => {
    const code = `
import { Switch, Match } from 'solid-js'
function SwitchWizard(props) {
  return (
    <Switch fallback={<div class="wizard-empty">No steps</div>}>
      <Match when={props.step === 0}><div class="wizard-step1">Step 1</div></Match>
      <Match when={props.step === 1}><div class="wizard-step2">Step 2</div></Match>
    </Switch>
  )
}
`
    expect(() => transform(code)).toThrow(/non-DOM/)
    expect(() => transform(code)).toThrow(/Switch/)
    expect(() => transform(code)).toThrow(/SwitchWizard/)
  })
})

describe('accordion menu', () => {
  // Root <div> (props) + outer <For> section callback <div> (section) +
  // nested <For> item callback <a> (item) = 3 roots. The header button, icon
  // svg and panel div are children. `() => setOpenId(prev => ...)` is skipped
  // at the params guard; the inner `prev => ...` returns a ternary of
  // null/section.id -> skipped.
  it('forwards root div + section For div + nested item For anchor (3 merges)', () => {
    const output = transform(`
import { createSignal, For } from 'solid-js'
function AccordionMenu(props) {
  const [openId, setOpenId] = createSignal(null)
  return (
    <div class="accordion border border-gray-200 rounded-lg divide-y divide-gray-200" role="region" aria-label="Accordion">
      <For each={props.sections}>{(section) => (
        <div class="accordion-section">
          <button class="accordion-header w-full flex items-center justify-between px-4 py-3 text-left text-sm font-medium hover:bg-gray-50" aria-expanded={openId() === section.id} aria-controls={\`acc-\${section.id}\`} onClick={() => setOpenId(prev => prev === section.id ? null : section.id)}>
            <span class="accordion-title">{section.title}</span>
            <svg class={\`accordion-icon w-4 h-4 transition-transform \${openId() === section.id ? 'rotate-180' : ''}\`} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M5 7l5 5 5-5z" /></svg>
          </button>
          <div class={\`accordion-panel px-4 py-3 text-sm text-gray-600 \${openId() === section.id ? 'block' : 'hidden'}\`} id={\`acc-\${section.id}\`} role="region">
            <For each={section.items}>{(item) => (
              <a class="accordion-link block py-1.5 text-gray-700 hover:text-blue-600" href={item.href}>{item.label}</a>
            )}</For>
          </div>
        </div>
      )}</For>
    </div>
  )
}
`)
    expect(countMergeClassCalls(output)).toBe(3)
    expect(countMergeStyleCalls(output)).toBe(3)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('section.class')
    expect(output).toContain('section.style')
    expect(output).toContain('item.class')
    expect(output).toContain('item.style')
    expect(output).toContain('_mergeClass("accordion border')
    expect(output).toContain('_mergeClass("accordion-section"')
    expect(output).toContain('_mergeClass("accordion-link block')
    // header/panel children stay plain
    expect(output).toContain('class="accordion-header w-full')
    expect(output).toContain('accordion-panel px-4 py-3')
    expect(output).toContain('class="accordion-title"')
    expect(output).toContain('createSignal')
    expect(output).toContain('aria-expanded={openId() === section.id}')
  })

  // Root <div> (props) + <For> item callback <p> (item) = 2 roots. The
  // header button, icon span and panel div are children. `() => setOpen(o =>
  // !o)` skipped at the params guard. A simpler single-panel accordion.
  it('forwards root div + item For callback p on a simple accordion (2 merges)', () => {
    const output = transform(`
import { createSignal, For } from 'solid-js'
function SimpleAccordion(props) {
  const [open, setOpen] = createSignal(true)
  return (
    <div class="saccordion border rounded-lg" role="region" aria-label="Accordion">
      <button class="saccordion-header px-4 py-3 flex justify-between text-sm font-medium" aria-expanded={open()} onClick={() => setOpen(o => !o)}>
        <span class="saccordion-title">{props.title}</span>
        <span class={\`saccordion-icon \${open() ? 'rotate-180' : ''}\`}>▾</span>
      </button>
      <div class={\`saccordion-panel px-4 py-2 text-sm \${open() ? 'block' : 'hidden'}\`}>
        <For each={props.items}>{(item) => (
          <p class="saccordion-item py-1 text-gray-600">{item}</p>
        )}</For>
      </div>
    </div>
  )
}
`)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('item.class')
    expect(output).toContain('item.style')
    expect(output).toContain('_mergeClass("saccordion border rounded-lg"')
    expect(output).toContain('_mergeClass("saccordion-item py-1 text-gray-600"')
    // header/panel/icon children stay plain
    expect(output).toContain('class="saccordion-header px-4 py-3')
    expect(output).toContain('saccordion-panel px-4 py-2')
    expect(output).toContain('class="saccordion-title"')
    expect(output).toContain('createSignal')
    expect(output).toContain('aria-expanded={open()}')
  })
})

describe('tree nav', () => {
  // Root <nav> (props) + outer <For> node callback <li> (node) + nested
  // <For> child callback <li> (child) = 3 roots. The tree-row div, tree-link
  // anchor and toggle button are children. `toggle` returns an object literal
  // -> skipped. The `{node.children?.length > 0 && (<button>)}` is a child
  // logical expression inside <li> -> its button is NOT a root.
  it('forwards root nav + node For li + nested child For li (3 merges)', () => {
    const output = transform(`
import { createSignal, For, Show } from 'solid-js'
function TreeNav(props) {
  const [expanded, setExpanded] = createSignal({})
  const toggle = (id) => setExpanded(prev => ({ ...prev, [id]: !prev[id] }))
  return (
    <nav class="tree-nav bg-white rounded-lg border p-2" aria-label="Tree" role="tree">
      <ul class="tree-root" role="group">
        <For each={props.nodes}>{(node) => (
          <li class="tree-node" role="treeitem" aria-expanded={node.children?.length ? expanded()[node.id] : undefined}>
            <div class="tree-row flex items-center gap-1 px-2 py-1 rounded hover:bg-gray-100">
              {node.children?.length > 0 && (
                <button class="tree-toggle w-4 h-4" aria-label="Toggle" onClick={() => toggle(node.id)}>
                  <svg class="toggle-icon w-3 h-3" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M7 5l6 5-6 5z" /></svg>
                </button>
              )}
              <a class="tree-link text-sm text-gray-700 hover:text-blue-600" href={node.href}>{node.label}</a>
            </div>
            <Show when={node.children?.length > 0 && expanded()[node.id]}>
              <ul class="tree-children ml-4" role="group">
                <For each={node.children}>{(child) => (
                  <li class="tree-child" role="treeitem">
                    <a class="tree-child-link block px-2 py-1 text-sm text-gray-600 hover:text-blue-600" href={child.href}>{child.label}</a>
                  </li>
                )}</For>
              </ul>
            </Show>
          </li>
        )}</For>
      </ul>
    </nav>
  )
}
`)
    expect(countMergeClassCalls(output)).toBe(3)
    expect(countMergeStyleCalls(output)).toBe(3)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('node.class')
    expect(output).toContain('node.style')
    expect(output).toContain('child.class')
    expect(output).toContain('child.style')
    expect(output).toContain('_mergeClass("tree-nav bg-white rounded-lg border p-2"')
    expect(output).toContain('_mergeClass("tree-node"')
    expect(output).toContain('_mergeClass("tree-child"')
    // the toggle helper returning an object is NOT forwarded
    expect(output).toContain('const toggle =')
    // child row/link/toggle stay plain
    expect(output).toContain('class="tree-row flex items-center gap-1')
    expect(output).toContain('class="tree-toggle w-4 h-4"')
    expect(output).toContain('class="tree-link text-sm')
    expect(output).toContain('class="tree-children ml-4"')
    expect(output).toContain('class="tree-child-link block')
    expect(output).toContain('createSignal')
    expect(output).toContain('role="tree"')
  })

  // Root <ul> (props) + <For> node callback <li> (node) = 2 roots. A flat
  // single-level tree. The link anchor, icon span and label span are
  // children -> plain.
  it('forwards root ul + node For callback li on a flat tree (2 merges)', () => {
    const output = transform(`
import { For } from 'solid-js'
function FlatTreeNav(props) {
  return (
    <ul class="flat-tree bg-white border rounded p-2" role="tree" aria-label="Navigation">
      <For each={props.nodes}>{(node) => (
        <li class="flat-node" role="treeitem">
          <a class={\`flat-link flex items-center gap-2 px-2 py-1 rounded text-sm \${node.active ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-100'}\`} href={node.href} aria-current={node.active ? 'page' : undefined}>
            {node.icon && <span class="flat-icon w-4 h-4" aria-hidden="true">{node.icon}</span>}
            <span class="flat-label">{node.label}</span>
          </a>
        </li>
      )}</For>
    </ul>
  )
}
`)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('node.class')
    expect(output).toContain('node.style')
    expect(output).toContain('_mergeClass("flat-tree bg-white border rounded p-2"')
    expect(output).toContain('_mergeClass("flat-node"')
    // child link/icon/label stay plain
    expect(output).toContain('flat-link flex items-center gap-2')
    expect(output).toContain('bg-blue-50 text-blue-700')
    expect(output).toContain('class="flat-icon w-4 h-4"')
    expect(output).toContain('class="flat-label"')
    expect(output).toContain('aria-label="Navigation"')
    expect(output).toContain('aria-current={node.active ? \'page\' : undefined}')
  })
})

describe('bottom nav bar', () => {
  // Root <nav> (props) + <For> item callback <button> (item) = 2 roots. The
  // icon/label spans are children. `() => props.onNavigate?.(item)` is skipped
  // at the params guard.
  it('forwards root nav + item For callback button (2 merges)', () => {
    const output = transform(`
import { For } from 'solid-js'
function BottomNavBar(props) {
  const active = () => props.active ?? ''
  return (
    <nav class="bottomnav fixed bottom-0 inset-x-0 z-40 bg-white border-t border-gray-200 flex justify-around" aria-label="Bottom" role="navigation">
      <For each={props.items}>{(item) => (
        <button class={\`bottomnav-item flex flex-col items-center gap-0.5 px-3 py-1.5 text-xs \${active() === item.id ? 'text-blue-600' : 'text-gray-500'}\`} aria-current={active() === item.id ? 'page' : undefined} aria-label={item.label} onClick={() => props.onNavigate?.(item)}>
          {item.icon && <span class="bottomnav-icon w-5 h-5" aria-hidden="true">{item.icon}</span>}
          <span class="bottomnav-label">{item.label}</span>
        </button>
      )}</For>
    </nav>
  )
}
`)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('item.class')
    expect(output).toContain('item.style')
    expect(output).toContain('_mergeClass("bottomnav fixed bottom-0')
    expect(output).toContain('bottomnav-item flex flex-col')
    expect(output).toContain('text-blue-600')
    // child icon/label spans stay plain
    expect(output).toContain('class="bottomnav-icon w-5 h-5"')
    expect(output).toContain('class="bottomnav-label"')
    // the no-param navigate handler is skipped
    expect(output).not.toContain('item.id.class')
    expect(output).toContain('aria-label="Bottom"')
    expect(output).toContain('aria-current={active() === item.id')
  })

  // Root <nav> (props) has class but no style -> null-base mergeStyle. The
  // <For> button has class + a ternary style -> both wrapped against `item`.
  // Tests a ConditionalExpression style base surviving as the merge base.
  it('wraps a ternary style on the For button + null-base style on the root (2 merges each)', () => {
    const output = transform(`
import { For } from 'solid-js'
function IndicatorBottomNav(props) {
  return (
    <nav class="inav fixed bottom-0 inset-x-0 z-40 bg-white flex" aria-label="Bottom" role="navigation">
      <For each={props.items}>{(item, i) => (
        <button class="inav-item flex-1 flex flex-col items-center py-2 text-xs text-gray-600" style={i() === 0 ? { color: 'blue' } : {}} onClick={() => props.onSelect?.(item.id)}>
          <span class="inav-icon w-5 h-5">{item.icon}</span>
          <span class="inav-label">{item.label}</span>
        </button>
      )}</For>
    </nav>
  )
}
`)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('item.class')
    expect(output).toContain('item.style')
    // the class-only root gets a null-base mergeStyle
    expect(output).toContain('_mergeStyle(null, props.style)')
    expect(output).toContain('_mergeClass("inav fixed bottom-0')
    expect(output).toContain('_mergeClass("inav-item flex-1')
    // the ternary style survives as the mergeStyle base
    expect(output).toContain('color: \'blue\'')
    // child icon/label stay plain
    expect(output).toContain('class="inav-icon w-5 h-5"')
    expect(output).toContain('class="inav-label"')
    expect(output).toContain('aria-label="Bottom"')
  })
})

describe('floating action menu', () => {
  // Root <div> (props) + <For> action callback <button> (action) = 2 roots.
  // The fab-actions <div> lives inside <Show> -> a child, plain. The
  // fab-main button is a child. `() => props.onAction?.(action)` and
  // `() => setOpen(o => !o)` are skipped at the params guard.
  it('forwards root div + action For callback button (2 merges); main button + actions div plain', () => {
    const output = transform(`
import { createSignal, For, Show } from 'solid-js'
function FloatingActionMenu(props) {
  const [open, setOpen] = createSignal(false)
  return (
    <div class={\`fab-container fixed bottom-4 right-4 flex flex-col items-end gap-2 \${open() ? '' : ''}\`}>
      <Show when={open()}>
        <div class="fab-actions flex flex-col items-end gap-2">
          <For each={props.actions}>{(action) => (
            <button class="fab-action flex items-center gap-2 px-3 py-2 rounded-full bg-white shadow-md text-sm text-gray-700 hover:bg-gray-50" aria-label={action.label} onClick={() => props.onAction?.(action)}>
              <span class="fab-label">{action.label}</span>
            </button>
          )}</For>
        </div>
      </Show>
      <button class="fab-main w-14 h-14 rounded-full bg-blue-600 text-white shadow-lg flex items-center justify-center hover:bg-blue-700" aria-label={props.label ?? 'Actions'} aria-expanded={open()} onClick={() => setOpen(o => !o)}>
        <svg class="fab-icon w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
      </button>
    </div>
  )
}
`)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('action.class')
    expect(output).toContain('action.style')
    expect(output).toContain('fab-container fixed bottom-4')
    expect(output).toContain('_mergeClass("fab-action flex items-center')
    // the actions div (inside Show) + main button stay plain
    expect(output).toContain('class="fab-actions flex flex-col')
    expect(output).toContain('class="fab-main w-14 h-14')
    expect(output).toContain('class="fab-label"')
    expect(output).toContain('Show when={open()}')
    expect(output).toContain('createSignal')
    expect(output).toContain('aria-expanded={open()}')
  })

  // A single-action FAB: root <button> (props) only, no <For> -> 1 root. The
  // inner svg is a child. `() => props.onClick?.()` is skipped at the params
  // guard. Tests the minimal single-root forwarding path.
  it('forwards a single-action FAB root button only (1 merge); click handler skipped', () => {
    const output = transform(`
import { Show } from 'solid-js'
function SimpleFab(props) {
  return (
    <button class="fab w-14 h-14 rounded-full bg-blue-600 text-white shadow-lg flex items-center justify-center" aria-label={props.label ?? 'Action'} onClick={() => props.onClick?.()}>
      <svg class="fab-icon w-6 h-6" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
    </button>
  )
}
`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('_mergeClass("fab w-14 h-14')
    // the root has no style attr -> null-base mergeStyle
    expect(output).toContain('_mergeStyle(null, props.style)')
    // the inner svg stays plain
    expect(output).toContain('class="fab-icon w-6 h-6"')
    // the no-param click handler is skipped (no props.onClick.class)
    expect(output).not.toContain('props.onClick.class')
    expect(output).toContain('aria-label={props.label ?? \'Action\'}')
  })
})

describe('context menu', () => {
  // Root <ul> (props) + <For> item callback <li> (item) = 2 roots. The root
  // carries a style OBJECT referencing props.y/props.x (NOT props.style) ->
  // style is still wrapped (only a direct props.style ref skips it). The
  // one-param handler `handleKey` (block body, no return) is skipped. The
  // no-param `() => !item.disabled && props.onSelect?.(item)` is skipped.
  it('forwards root ul + item For callback li (2 merges); style object with props.y/props.x still wrapped', () => {
    const output = transform(`
import { For } from 'solid-js'
function ContextMenu(props) {
  const handleKey = (e) => {
    if (e.key === 'Escape') props.onClose?.()
    if (e.key === 'Enter') props.onSelect?.(props.highlighted)
  }
  return (
    <ul class="context-menu fixed z-50 min-w-[12rem] bg-white border border-gray-200 rounded-md shadow-lg py-1" role="menu" aria-label="Context" style={{ top: \`\${props.y ?? 0}px\`, left: \`\${props.x ?? 0}px\` }} onKeyDown={handleKey}>
      <For each={props.items}>{(item) => (
        <li class={\`context-item flex items-center gap-2 px-3 py-1.5 text-sm \${item.disabled ? 'opacity-50 cursor-not-allowed' : 'text-gray-700 hover:bg-gray-100'}\`} role="menuitem" aria-disabled={item.disabled} onClick={() => !item.disabled && props.onSelect?.(item)}>
          {item.icon && <span class="context-icon w-4 h-4" aria-hidden="true">{item.icon}</span>}
          <span class="context-label">{item.label}</span>
          {item.shortcut && <span class="context-shortcut ml-auto text-xs text-gray-400">{item.shortcut}</span>}
        </li>
      )}</For>
    </ul>
  )
}
`)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('item.class')
    expect(output).toContain('item.style')
    expect(output).toContain('_mergeClass("context-menu fixed')
    expect(output).toContain('context-item flex items-center')
    // the style object survives as the mergeStyle base; props.y/props.x do NOT
    // trigger the already-forwarded skip (only props.style would)
    expect(output).toContain('props.y')
    expect(output).toContain('props.x')
    // the one-param keyboard handler is NOT forwarded
    expect(output).not.toContain('e.class')
    expect(output).not.toContain('e.style')
    // child icon/label/shortcut spans stay plain
    expect(output).toContain('class="context-icon w-4 h-4"')
    expect(output).toContain('class="context-label"')
    expect(output).toContain('class="context-shortcut ml-auto')
    expect(output).toContain('role="menu"')
    expect(output).toContain('aria-label="Context"')
  })

  // Top-level component returns <Show> as its root -> capitalized -> non-DOM
  // -> compile-time throw naming <Show> and ConditionalContextMenu. The
  // fallback <div> and inner <For> are irrelevant.
  it('throws a compile-time error when a context menu returns <Show> as its root', () => {
    const code = `
import { Show, For } from 'solid-js'
function ConditionalContextMenu(props) {
  return (
    <Show when={props.open} fallback={<div class="ctx-hidden">hidden</div>}>
      <ul class="ctx-menu fixed bg-white border rounded shadow-lg" role="menu">
        <For each={props.items}>{(item) => (
          <li class="ctx-item px-3 py-1.5 text-sm" role="menuitem">{item.label}</li>
        )}</For>
      </ul>
    </Show>
  )
}
`
    expect(() => transform(code)).toThrow(/non-DOM/)
    expect(() => transform(code)).toThrow(/Show/)
    expect(() => transform(code)).toThrow(/ConditionalContextMenu/)
  })
})

describe('command palette', () => {
  // Root <div> (props) + <For> command callback <li> (cmd) = 2 roots. The
  // panel/input-wrap divs are children. The input's `onInput={(e) =>
  // setQuery(...)}` is a one-param expression-body arrow returning a function
  // call (non-JSX) -> skipped. `handleKey` (block body, no return) skipped.
  // `results()` returns an array -> skipped.
  it('forwards root div + command For callback li (2 merges); input/panel children plain', () => {
    const output = transform(`
import { createSignal, For, Show } from 'solid-js'
function CommandPalette(props) {
  const [query, setQuery] = createSignal('')
  const results = () => (props.commands ?? []).filter(c => c.label.toLowerCase().includes(query().toLowerCase()))
  const handleKey = (e) => {
    if (e.key === 'Escape') props.onClose?.()
    if (e.key === 'Enter') props.onSubmit?.(results()[0])
  }
  return (
    <div class="cmd-palette fixed inset-0 z-50 flex items-start justify-center bg-black/50" role="dialog" aria-label="Command palette" aria-modal="true" onKeyDown={handleKey}>
      <div class="cmd-panel mt-24 w-full max-w-xl mx-4 bg-white rounded-xl shadow-2xl overflow-hidden">
        <div class="cmd-input-wrap flex items-center gap-2 px-4 py-3 border-b border-gray-200">
          <svg class="cmd-search-icon w-5 h-5 text-gray-400" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="9" cy="9" r="7"></circle><line x1="14" y1="14" x2="18" y2="18"></line></svg>
          <input class="cmd-input flex-1 outline-none text-sm" placeholder={props.placeholder ?? 'Search commands'} value={query()} onInput={(e) => setQuery(e.currentTarget.value)} aria-label="Search" />
        </div>
        <Show when={results().length > 0}>
          <ul class="cmd-list max-h-72 overflow-y-auto py-1" role="listbox" aria-label="Commands">
            <For each={results()}>{(cmd, i) => (
              <li class={\`cmd-item flex items-center gap-3 px-4 py-2 text-sm cursor-pointer \${i() === 0 ? 'bg-blue-50 text-blue-700' : 'hover:bg-gray-100 text-gray-700'}\`} role="option" aria-selected={i() === 0} onClick={() => props.onSubmit?.(cmd)}>
                {cmd.icon && <span class="cmd-icon w-4 h-4 text-gray-400" aria-hidden="true">{cmd.icon}</span>}
                <span class="cmd-label flex-1">{cmd.label}</span>
                {cmd.shortcut && <kbd class="cmd-shortcut text-xs text-gray-400">{cmd.shortcut}</kbd>}
              </li>
            )}</For>
          </ul>
        </Show>
      </div>
    </div>
  )
}
`)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('cmd.class')
    expect(output).toContain('cmd.style')
    expect(output).toContain('_mergeClass("cmd-palette fixed inset-0')
    expect(output).toContain('cmd-item flex items-center gap-3')
    expect(output).toContain('bg-blue-50 text-blue-700')
    // the input onInput one-param arrow is NOT forwarded (no e.class)
    expect(output).not.toContain('e.class')
    expect(output).not.toContain('e.style')
    // child panel/input/list stay plain
    expect(output).toContain('class="cmd-panel mt-24')
    expect(output).toContain('class="cmd-input-wrap')
    expect(output).toContain('class="cmd-input flex-1 outline-none')
    expect(output).toContain('class="cmd-list max-h-72')
    expect(output).toContain('class="cmd-icon w-4 h-4')
    expect(output).toContain('class="cmd-label flex-1"')
    expect(output).toContain('Show when={results().length > 0}')
    expect(output).toContain('createSignal')
    expect(output).toContain('role="dialog"')
    expect(output).toContain('aria-modal="true"')
  })

  // Root <div> (props) + outer <For> group callback <div> (group) + nested
  // <For> command callback <li> (cmd) = 3 roots. The panel div and input are
  // children. `() => props.onSubmit?.(cmd)` is skipped at the params guard.
  it('forwards root div + group For div + nested command For li (3 merges)', () => {
    const output = transform(`
import { createSignal, For } from 'solid-js'
function GroupedCommandPalette(props) {
  const [query, setQuery] = createSignal('')
  return (
    <div class="gcmd-palette fixed inset-0 z-50 flex items-start justify-center bg-black/40" role="dialog" aria-label="Command palette" aria-modal="true">
      <div class="gcmd-panel mt-24 w-full max-w-xl mx-4 bg-white rounded-xl shadow-2xl overflow-hidden">
        <input class="gcmd-input w-full px-4 py-3 outline-none text-sm border-b" placeholder="Type a command" value={query()} onInput={(e) => setQuery(e.currentTarget.value)} />
        <For each={props.groups}>{(group) => (
          <div class="gcmd-group py-2">
            <h3 class="gcmd-group-title px-4 text-xs uppercase font-semibold text-gray-500">{group.title}</h3>
            <ul class="gcmd-group-list" role="group" aria-label={group.title}>
              <For each={group.commands}>{(cmd) => (
                <li class={\`gcmd-item flex items-center gap-2 px-4 py-2 text-sm \${cmd.match ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-100'}\`} role="option" onClick={() => props.onSubmit?.(cmd)}>
                  <span class="gcmd-label">{cmd.label}</span>
                </li>
              )}</For>
            </ul>
          </div>
        )}</For>
      </div>
    </div>
  )
}
`)
    expect(countMergeClassCalls(output)).toBe(3)
    expect(countMergeStyleCalls(output)).toBe(3)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('group.class')
    expect(output).toContain('group.style')
    expect(output).toContain('cmd.class')
    expect(output).toContain('cmd.style')
    expect(output).toContain('_mergeClass("gcmd-palette fixed inset-0')
    expect(output).toContain('_mergeClass("gcmd-group py-2"')
    // the nested command li uses a template-literal class -> merge base is a backtick expr
    expect(output).toContain('gcmd-item flex items-center gap-2')
    // child panel/input/title/list stay plain
    expect(output).toContain('class="gcmd-panel mt-24')
    expect(output).toContain('class="gcmd-input w-full')
    expect(output).toContain('class="gcmd-group-title')
    expect(output).toContain('class="gcmd-group-list"')
    expect(output).toContain('class="gcmd-label"')
    // the input onInput one-param arrow is NOT forwarded
    expect(output).not.toContain('e.class')
    expect(output).toContain('createSignal')
    expect(output).toContain('role="dialog"')
    expect(output).toContain('aria-modal="true"')
  })
})

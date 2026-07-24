import { describe, expect, it } from 'vitest'
import { transform } from '../blackbox/_helpers'

function countMergeClassCalls(output: string): number {
  return (output.match(/_mergeClass\s*\(/g) ?? []).length
}

function countMergeStyleCalls(output: string): number {
  return (output.match(/_mergeStyle\s*\(/g) ?? []).length
}

function countRuntimeImports(output: string): number {
  return (output.match(/@liyang8246\/solid-attr-forward\/runtime/g) ?? []).length
}

// Mega real-world stress tests: large (35-55 line) navigation-system
// components. Each is a realistic SolidJS nav widget exercising createSignal
// for open/active state, <For> iteration over menu items / tabs / pages /
// crumbs / categories, ternary returns for responsive layouts, rich
// accessibility attributes (aria-*, role, tabIndex) and keyboard event
// handlers.
//
// The plugin visits EVERY function node (FunctionDeclaration,
// FunctionExpression, ArrowFunctionExpression) whose first parameter is a
// plain identifier. That means a <For> render callback such as
// `(item) => <li />` is forwarded too, using its OWN param name
// (e.g. `item.class` / `item.style`). A nested <For> inside another <For>
// callback yields a second forwarded root with its own param.
//
// One-param keyboard handlers like `(e) => { if (e.key === ...) ... }` have a
// block body with NO return statement, so findRootJSXElements collects zero
// roots and they are skipped — they must NOT add any merge calls. No-param
// click arrows `() => setOpen(...)` are skipped at the params guard.
//
// For each forwarded DOM root the plugin emits exactly one `_mergeClass(`
// call and one `_mergeStyle(` call, so:
//   countMergeClassCalls === countMergeStyleCalls === forwarded root count.
// The runtime import is injected exactly once at Program.exit. Nested child
// elements (anything that is NOT a root) keep their class/style as plain
// string literals or untouched expressions — they are never wrapped.

const NAVBAR = `import { createSignal, For } from 'solid-js'
function Navbar(props) {
  const [open, setOpen] = createSignal(false)
  const handleKey = (e) => {
    if (e.key === 'Escape') setOpen(false)
    if (e.key === 'Enter') setOpen(true)
  }
  return (
    <nav class="navbar flex items-center justify-between px-4 py-3 bg-white shadow-sm" aria-label="Main navigation" role="navigation" onKeyDown={handleKey}>
      <div class="navbar-brand flex items-center gap-2 text-lg font-bold text-gray-900">
        {props.logo && <img class="brand-logo w-8 h-8 rounded" src={props.logo} alt="" />}
        <span class="brand-text">{props.brand}</span>
      </div>
      <div class="navbar-actions flex items-center gap-2">
        <input class="navbar-search px-3 py-1.5 text-sm border border-gray-300 rounded-md" type="search" placeholder={props.searchPlaceholder ?? 'Search'} aria-label="Search" />
        <button class="navbar-cta px-3 py-1.5 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700" onClick={() => props.onCta?.()}>{props.ctaLabel ?? 'Sign in'}</button>
      </div>
      <button class="navbar-toggle md:hidden p-2 rounded hover:bg-gray-100" aria-label="Toggle navigation menu" aria-expanded={open()} aria-controls="nav-menu-list" onClick={() => setOpen(o => !o)}>
        <span class="toggle-bar block w-6 h-0.5 bg-gray-700 mb-1"></span>
        <span class="toggle-bar block w-6 h-0.5 bg-gray-700 mb-1"></span>
        <span class="toggle-bar block w-6 h-0.5 bg-gray-700"></span>
      </button>
      <ul class={\`navbar-list flex gap-2 \${open() ? 'flex' : 'hidden'} md:flex\`} id="nav-menu-list" role="menubar">
        <For each={props.items}>{(item) => (
          <li class="navbar-item" role="none">
            <a class={\`navbar-link flex items-center px-3 py-2 rounded text-sm font-medium \${item.current ? 'text-blue-600 bg-blue-50' : 'text-gray-700 hover:bg-gray-100'}\`} href={item.href} role="menuitem" aria-current={item.current ? 'page' : undefined} tabIndex={item.current ? 0 : -1}>
              {item.icon && <span class="link-icon w-4 h-4 inline-block mr-1 align-middle" aria-hidden="true">{item.icon}</span>}
              <span class="link-label">{item.label}</span>
              {item.badge && <span class="link-badge ml-1 text-xs bg-gray-200 rounded-full px-2">{item.badge}</span>}
            </a>
          </li>
        )}</For>
      </ul>
    </nav>
  )
}
`

const NAV_MENU = `import { For } from 'solid-js'
function NavMenu(props) {
  const orientation = props.orientation ?? 'horizontal'
  const vertical = orientation === 'vertical'
  const handleKey = (e) => {
    if (e.key === 'Escape') props.onEscape?.()
    if (e.key === 'ArrowRight') props.onNavigate?.('next')
    if (e.key === 'ArrowLeft') props.onNavigate?.('prev')
  }
  return vertical ? (
    <ul class="nav-menu flex flex-col gap-1 p-2 bg-gray-50 rounded-lg" role="menu" aria-orientation="vertical" onKeyDown={handleKey}>
      <For each={props.items}>{(item) => (
        <li class={\`nav-item flex items-center gap-2 px-3 py-2 rounded text-sm \${item.active ? 'bg-blue-100 text-blue-700 font-medium' : 'text-gray-700 hover:bg-gray-100'}\`} role="menuitem" aria-current={item.active ? 'true' : undefined} tabIndex={item.disabled ? -1 : 0}>
          {item.icon && <span class="nav-item-icon w-4 h-4 text-gray-500" aria-hidden="true">{item.icon}</span>}
          <span class="nav-item-label">{item.label}</span>
          {item.badge && <span class="nav-item-badge ml-auto text-xs bg-gray-200 rounded-full px-2 py-0.5">{item.badge}</span>}
        </li>
      )}</For>
    </ul>
  ) : (
    <ul class="nav-menu flex flex-row gap-1 items-center px-2 py-1 bg-white border-b border-gray-200" role="menubar" aria-orientation="horizontal" onKeyDown={handleKey}>
      <For each={props.items}>{(item) => (
        <li class={\`nav-item flex items-center gap-1 px-3 py-1.5 rounded text-sm \${item.active ? 'bg-blue-100 text-blue-700 font-medium' : 'text-gray-700 hover:bg-gray-100'}\`} role="menuitem" aria-current={item.active ? 'true' : undefined} tabIndex={item.disabled ? -1 : 0}>
          {item.icon && <span class="nav-item-icon w-4 h-4 text-gray-500" aria-hidden="true">{item.icon}</span>}
          <span class="nav-item-label">{item.label}</span>
          {item.badge && <span class="nav-item-badge ml-auto text-xs bg-gray-200 rounded-full px-2 py-0.5">{item.badge}</span>}
        </li>
      )}</For>
    </ul>
  )
}
`

const DROPDOWN = `import { createSignal, For, Show } from 'solid-js'
function Dropdown(props) {
  const [open, setOpen] = createSignal(false)
  const [highlight, setHighlight] = createSignal(-1)
  const handleKey = (e) => {
    if (e.key === 'ArrowDown') setHighlight(i => Math.min(i + 1, (props.options ?? []).length - 1))
    if (e.key === 'ArrowUp') setHighlight(i => Math.max(i - 1, 0))
    if (e.key === 'Enter') props.onSelect?.(props.options?.[highlight()])
    if (e.key === 'Escape') setOpen(false)
  }
  return (
    <div class={\`dropdown relative inline-block \${open() ? 'dropdown--open' : ''}\`} role="combobox" aria-haspopup="listbox" aria-expanded={open()} aria-controls="dropdown-listbox" onKeyDown={handleKey}>
      <button class="dropdown-trigger flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-md bg-white text-sm" aria-label={props.label} aria-expanded={open()} onClick={() => setOpen(o => !o)}>
        <span class="trigger-label text-gray-700">{props.label}</span>
        <svg class="trigger-icon w-4 h-4 text-gray-400" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M5 7l5 5 5-5z" /></svg>
      </button>
      <Show when={open()}>
        <ul class="dropdown-menu absolute mt-1 w-full bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-auto z-10" id="dropdown-listbox" role="listbox" aria-label={props.label}>
          <For each={props.options}>{(option, i) => (
            <li class={\`dropdown-option flex items-center justify-between px-3 py-2 cursor-pointer text-sm \${i() === highlight() ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-50'} \${option.selected ? 'font-semibold' : ''}\`} role="option" aria-selected={option.selected} tabIndex={-1} onClick={() => props.onSelect?.(option)} onMouseenter={() => setHighlight(i())}>
              <span class="option-label">{option.label}</span>
              {option.description && <span class="option-desc text-xs text-gray-400">{option.description}</span>}
              {option.selected && <span class="option-check w-4 h-4 text-blue-600" aria-hidden="true"><svg class="check-icon w-3 h-3" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="3"><path d="M5 10l3 3 7-7" /></svg></span>}
            </li>
          )}</For>
        </ul>
      </Show>
    </div>
  )
}
`

const TAB_BAR = `import { createSignal, For } from 'solid-js'
function TabBar(props) {
  const [active, setActive] = createSignal(props.defaultTab ?? 0)
  const count = () => (props.tabs ?? []).length
  const handleKey = (e) => {
    if (e.key === 'ArrowRight') setActive(a => (a + 1) % count())
    if (e.key === 'ArrowLeft') setActive(a => (a - 1 + count()) % count())
    if (e.key === 'Home') setActive(0)
    if (e.key === 'End') setActive(count() - 1)
  }
  return (
    <div class="tabbar flex border-b border-gray-200" role="tablist" aria-orientation="horizontal" onKeyDown={handleKey}>
      <For each={props.tabs}>{(tab, i) => (
        <button class={\`tab flex-1 flex items-center gap-1 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors \${active() === i() ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-600 hover:text-gray-800'}\`} role="tab" id={\`tab-\${i()}\`} aria-selected={active() === i()} aria-controls={\`panel-\${i()}\`} tabIndex={active() === i() ? 0 : -1} onClick={() => setActive(i())}>
          {tab.icon && <span class="tab-icon w-4 h-4 inline-block align-middle" aria-hidden="true">{tab.icon}</span>}
          <span class="tab-label">{tab.label}</span>
          {tab.badge && <span class="tab-badge ml-2 text-xs bg-gray-200 text-gray-600 rounded-full px-2 py-0.5">{tab.badge}</span>}
        </button>
      )}</For>
    </div>
  )
}
`

const PAGINATION = `import { For } from 'solid-js'
function Pagination(props) {
  const current = () => props.current ?? 1
  const total = () => props.total ?? 1
  const pages = () => {
    const arr = []
    const max = total()
    for (let p = 1; p <= max; p++) arr.push(p)
    return arr
  }
  const isFirst = () => current() === 1
  const isLast = () => current() === total()
  return (
    <nav class="pagination flex items-center gap-1 px-2 py-2" aria-label="Pagination navigation" role="navigation">
      <button class={\`page-nav-btn px-3 py-1.5 rounded text-sm border \${isFirst() ? 'opacity-50 cursor-not-allowed bg-gray-100 text-gray-400' : 'bg-white text-gray-700 hover:bg-gray-50 border-gray-300'}\`} disabled={isFirst()} aria-label="Previous page" onClick={() => props.onPageChange?.(current() - 1)}>
        <span class="page-nav-icon" aria-hidden="true">{'\u2039'}</span>
      </button>
      <ul class="page-list flex items-center gap-1" role="list">
        <For each={pages()}>{(page) => (
          <li class="page-item" role="listitem">
            <button class={\`page-num w-8 h-8 rounded text-sm font-medium border \${page === current() ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'}\`} aria-label={\`Page \${page}\`} aria-current={page === current() ? 'page' : undefined} onClick={() => props.onPageChange?.(page)}>
              {page}
            </button>
          </li>
        )}</For>
      </ul>
      <button class={\`page-nav-btn px-3 py-1.5 rounded text-sm border \${isLast() ? 'opacity-50 cursor-not-allowed bg-gray-100 text-gray-400' : 'bg-white text-gray-700 hover:bg-gray-50 border-gray-300'}\`} disabled={isLast()} aria-label="Next page" onClick={() => props.onPageChange?.(current() + 1)}>
        <span class="page-nav-icon" aria-hidden="true">{'\u203A'}</span>
      </button>
    </nav>
  )
}
`

const BREADCRUMB = `import { For } from 'solid-js'
function Breadcrumb(props) {
  const crumbs = () => props.crumbs ?? []
  const lastIndex = () => crumbs().length - 1
  return (
    <nav class="breadcrumb flex items-center flex-wrap gap-1 text-sm" aria-label="Breadcrumb" role="navigation">
      <ol class="crumb-list flex items-center flex-wrap gap-1">
        <For each={crumbs()}>{(crumb, i) => (
          <li class="crumb-item flex items-center gap-1" aria-current={i() === lastIndex() ? 'page' : undefined}>
            {i() > 0 && <span class="crumb-separator mx-1 text-gray-400 select-none" aria-hidden="true">/</span>}
            {crumb.href && i() !== lastIndex() ? (
              <a class="crumb-link text-blue-600 hover:text-blue-800 hover:underline" href={crumb.href}>{crumb.label}</a>
            ) : (
              <span class="crumb-current font-medium text-gray-700">{crumb.label}</span>
            )}
          </li>
        )}</For>
      </ol>
    </nav>
  )
}
`

const MEGA_MENU = `import { createSignal, For } from 'solid-js'
function MegaMenu(props) {
  const [active, setActive] = createSignal(null)
  const isOpen = () => active() === props.id
  const handleKey = (e) => {
    if (e.key === 'Escape') setActive(null)
    if (e.key === 'Tab') setActive(null)
  }
  return (
    <div class={\`megamenu relative inline-block \${isOpen() ? 'megamenu--open' : ''}\`} onMouseenter={() => setActive(props.id)} onMouseleave={() => setActive(null)} onKeyDown={handleKey}>
      <button class="megamenu-trigger flex items-center gap-1 px-4 py-2 text-sm font-medium text-gray-700 rounded hover:bg-gray-100" aria-haspopup="true" aria-expanded={isOpen()} aria-controls={\`megamenu-panel-\${props.id}\`} onClick={() => setActive(isOpen() ? null : props.id)}>
        <span class="trigger-label">{props.label}</span>
        <svg class="trigger-icon w-4 h-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M5 8l5 5 5-5z" /></svg>
      </button>
      <div class={\`megamenu-panel absolute top-full left-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-xl p-4 \${isOpen() ? 'flex gap-4' : 'hidden'}\`} id={\`megamenu-panel-\${props.id}\`} role="menu" aria-label={props.label}>
        <For each={props.categories}>{(category) => (
          <div class="megamenu-category w-56 p-2">
            <h3 class="category-title text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">{category.title}</h3>
            <ul class="category-links" role="group" aria-label={category.title}>
              <For each={category.links}>{(link) => (
                <li class="category-link-item">
                  <a class="category-link flex items-center gap-2 px-2 py-1.5 text-sm text-gray-700 rounded hover:bg-gray-100" href={link.href} role="menuitem" tabIndex={-1}>
                    {link.icon && <span class="link-icon w-4 h-4 text-gray-400" aria-hidden="true">{link.icon}</span>}
                    <span class="link-label">{link.label}</span>
                    {link.badge && <span class="link-badge ml-auto text-xs bg-blue-100 text-blue-700 rounded px-1.5 py-0.5">{link.badge}</span>}
                  </a>
                </li>
              )}</For>
            </ul>
          </div>
        )}</For>
      </div>
    </div>
  )
}
`

const CONDITIONAL_NAV = `import { Show, For } from 'solid-js'
function ConditionalNav(props) {
  const [visible, setVisible] = createSignal(props.defaultVisible ?? false)
  return (
    <Show when={visible()} fallback={<nav class="nav-fallback p-4 text-gray-500">Navigation hidden</nav>}>
      <nav class="nav-main flex items-center gap-4 px-4 py-2 bg-white shadow" aria-label="Main">
        <For each={props.items}>{(item) => (
          <a class="nav-link text-sm text-gray-700 hover:text-blue-600" href={item.href}>{item.label}</a>
        )}</For>
      </nav>
    </Show>
  )
}
`

describe('mega real-world navigation system components', () => {
  // Navbar root: <nav class="navbar ..."> (plain string). Plus one <For>
  // item-callback root <li class="navbar-item"> forwarded against its own
  // param `item`. The one-param keyboard handler `handleKey` has a block body
  // with no return -> collects zero roots -> skipped (no `e.class` emitted).
  // The no-param click arrows `() => props.onCta?.()` and `() => setOpen(o =>
  // !o)` are skipped at the params guard; the inner `o => !o` returns non-JSX.
  // The nested brand/actions/toggle-bar/link-icon children keep plain classes.
  // Total = 2 forwarded roots.
  it('forwards the Navbar root nav + item For callback li (2 merges); keyboard handler untouched', () => {
    const output = transform(NAVBAR)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(countRuntimeImports(output)).toBe(1)
    // top-level root references props.class / props.style
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // For callback root references its own param name
    expect(output).toContain('item.class')
    expect(output).toContain('item.style')
    // the root nav class is wrapped; the For callback li class is wrapped
    expect(output).toContain('_mergeClass("navbar flex items-center')
    expect(output).toContain('_mergeClass("navbar-item"')
    // nested child elements keep plain string classes (NOT wrapped)
    expect(output).toContain('class="navbar-brand')
    expect(output).toContain('class="navbar-toggle')
    expect(output).toContain('class="toggle-bar block w-6 h-0.5 bg-gray-700 mb-1"')
    expect(output).toContain('class="link-label"')
    // the dynamic template-literal classes survive as the merge base / child expr
    expect(output).toContain('navbar-list flex gap-2')
    expect(output).toContain('navbar-link flex items-center')
    expect(output).toContain('bg-blue-50')
    // the one-param keyboard handler is NOT forwarded (no e.class, no extra merges)
    expect(output).not.toContain('e.class')
    expect(output).not.toContain('e.style')
    // solid-js import + createSignal survive alongside the injected runtime import
    expect(output).toContain('createSignal')
    expect(output).toContain('onKeyDown={handleKey}')
    expect(output).toContain('aria-label="Main navigation"')
  })

  // NavMenu uses a true ternary RETURN: both branches (<ul> vertical /
  // horizontal) are roots and both are forwarded against props. Each branch
  // also contains its own <For> item callback <li> (distinct arrow nodes),
  // forwarded against `item`. So 2 <ul> roots + 2 <li> roots = 4. The
  // one-param handler `handleKey` (block body, no return) is skipped. The
  // nested icon/label/badge spans stay plain. Total = 4 forwarded roots.
  it('forwards both NavMenu ternary <ul> branches + both For callback <li>s (4 merges)', () => {
    const output = transform(NAV_MENU)
    expect(countMergeClassCalls(output)).toBe(4)
    expect(countMergeStyleCalls(output)).toBe(4)
    expect(countRuntimeImports(output)).toBe(1)
    // both ternary <ul> branches are forwarded against props
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('_mergeClass("nav-menu flex flex-col')
    expect(output).toContain('_mergeClass("nav-menu flex flex-row')
    // both For callbacks are forwarded against their own param `item`
    expect(output).toContain('item.class')
    expect(output).toContain('item.style')
    expect(output).toContain('nav-item flex items-center')
    expect(output).toContain('bg-blue-100 text-blue-700 font-medium')
    // nested icon/label/badge children keep plain classes (not wrapped)
    expect(output).toContain('class="nav-item-icon w-4 h-4 text-gray-500"')
    expect(output).toContain('class="nav-item-label"')
    expect(output).toContain('class="nav-item-badge')
    // the one-param keyboard handler is NOT forwarded
    expect(output).not.toContain('e.class')
    expect(output).not.toContain('e.style')
    // accessibility + reactivity preserved
    expect(output).toContain('aria-orientation="vertical"')
    expect(output).toContain('aria-orientation="horizontal"')
    expect(output).toContain('role="menu"')
    expect(output).toContain('role="menubar"')
  })

  // Dropdown root: <div class={template-literal}>. <Show> is a CHILD of the
  // root (not a root itself), so it does NOT throw. The <For> option callback
  // <li> inside <Show> is forwarded against `option`. The one-param handler
  // `handleKey` (block body, no return) and the helper arrows
  // `i => Math.min(...)`, `i => Math.max(...)`, `() => props.onSelect?.()`
  // return non-JSX -> skipped. Total = 2 forwarded roots.
  it('forwards the Dropdown root div + option For callback li (2 merges); <Show> child is fine', () => {
    const output = transform(DROPDOWN)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(countRuntimeImports(output)).toBe(1)
    // top-level root references props.class / props.style
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // For callback root references its own param name (first param only)
    expect(output).toContain('option.class')
    expect(output).toContain('option.style')
    // the root template-literal class survives as the merge base
    expect(output).toContain('dropdown relative inline-block')
    expect(output).toContain('dropdown--open')
    // the For callback li template-literal class survives as the merge base
    expect(output).toContain('dropdown-option flex items-center')
    expect(output).toContain('bg-blue-50 text-blue-700')
    // <Show> as a child is preserved verbatim (no throw, no forwarding)
    expect(output).toContain('Show when={open()}')
    // nested trigger/menu/check children keep plain classes (not wrapped)
    expect(output).toContain('class="dropdown-trigger flex')
    expect(output).toContain('class="dropdown-menu absolute')
    expect(output).toContain('class="option-label"')
    expect(output).toContain('class="option-desc')
    expect(output).toContain('class="check-icon w-3 h-3"')
    // the one-param keyboard handler is NOT forwarded (no e.class)
    expect(output).not.toContain('e.class')
    expect(output).not.toContain('e.style')
    // accessibility + reactivity preserved
    expect(output).toContain('createSignal')
    expect(output).toContain('role="combobox"')
    expect(output).toContain('aria-haspopup="listbox"')
    expect(output).toContain('aria-selected={option.selected}')
  })

  // TabBar root: <div class="tabbar ...">. One <For> tab callback <button>
  // forwarded against `tab`. The one-param handler `handleKey` (block body,
  // no return) and the helper arrows `a => (a + 1) % count()`,
  // `a => (a - 1 + count()) % count()`, `() => setActive(i())` return non-JSX
  // -> skipped. The icon/badge spans stay plain. Total = 2 forwarded roots.
  it('forwards the TabBar root div + tab For callback button (2 merges); roving-tabIndex handler untouched', () => {
    const output = transform(TAB_BAR)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(countRuntimeImports(output)).toBe(1)
    // top-level root references props.class / props.style
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('_mergeClass("tabbar flex')
    // For callback root references its own param name (first param only)
    expect(output).toContain('tab.class')
    expect(output).toContain('tab.style')
    // the For callback button template-literal class survives as the merge base
    expect(output).toContain('tab flex-1 flex items-center')
    expect(output).toContain('border-blue-600 text-blue-600')
    expect(output).toContain('border-transparent text-gray-600')
    // nested icon/label/badge children keep plain classes (not wrapped)
    expect(output).toContain('class="tab-icon w-4 h-4 inline-block align-middle"')
    expect(output).toContain('class="tab-label"')
    expect(output).toContain('class="tab-badge')
    // non-class template-literal attributes (id / aria-controls) are untouched
    expect(output).toContain(`tab-\${i()}`)
    expect(output).toContain(`panel-\${i()}`)
    // the one-param keyboard handler is NOT forwarded (no e.class, no a.class)
    expect(output).not.toContain('e.class')
    expect(output).not.toContain('e.style')
    // accessibility + reactivity preserved
    expect(output).toContain('createSignal')
    expect(output).toContain('role="tablist"')
    expect(output).toContain('aria-selected={active() === i()}')
  })

  // Pagination root: <nav class="pagination ...">. One <For> page callback
  // <li class="page-item"> forwarded against `page`. The `pages` helper is a
  // block-body arrow returning an array (non-JSX) -> skipped. The prev/next
  // <button>s and the <ul> are children, not roots -> plain. Total = 2 roots.
  it('forwards the Pagination root nav + page For callback li (2 merges); prev/next children plain', () => {
    const output = transform(PAGINATION)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(countRuntimeImports(output)).toBe(1)
    // top-level root references props.class / props.style
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('_mergeClass("pagination flex')
    // For callback root references its own param name
    expect(output).toContain('page.class')
    expect(output).toContain('page.style')
    expect(output).toContain('_mergeClass("page-item"')
    // the page-number button template-literal class is a CHILD -> stays plain
    expect(output).toContain('page-num w-8 h-8 rounded')
    expect(output).toContain('bg-blue-600 text-white border-blue-600')
    // the prev/next nav buttons are children -> their classes stay plain
    expect(output).toContain('page-nav-btn px-3 py-1.5 rounded text-sm border')
    expect(output).toContain('opacity-50 cursor-not-allowed')
    expect(output).toContain('class="page-list flex items-center gap-1"')
    expect(output).toContain('class="page-nav-icon"')
    // the `pages` helper returning an array is NOT forwarded (no merge calls)
    expect(output).toContain('const pages = () =>')
    expect(output).toContain('return arr')
    // accessibility preserved
    expect(output).toContain('aria-label="Pagination navigation"')
    expect(output).toContain('aria-current={page === current()')
    expect(output).toContain('aria-label="Previous page"')
    expect(output).toContain('aria-label="Next page"')
  })

  // Breadcrumb root: <nav class="breadcrumb ...">. One <For> crumb callback
  // <li class="crumb-item"> forwarded against `crumb`. The inline ternary
  // `{crumb.href && i() !== lastIndex() ? <a> : <span>}` lives INSIDE the <li>
  // as a child expression, so its branches are NOT roots and keep plain
  // classes. Total = 2 forwarded roots.
  it('forwards the Breadcrumb root nav + crumb For callback li (2 merges); inline ternary branches plain', () => {
    const output = transform(BREADCRUMB)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(countRuntimeImports(output)).toBe(1)
    // top-level root references props.class / props.style
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('_mergeClass("breadcrumb flex')
    // For callback root references its own param name (first param only)
    expect(output).toContain('crumb.class')
    expect(output).toContain('crumb.style')
    expect(output).toContain('_mergeClass("crumb-item flex')
    // inline-ternary branches are children, not roots -> stay plain strings
    expect(output).toContain('class="crumb-link text-blue-600')
    expect(output).toContain('class="crumb-current font-medium text-gray-700"')
    // the separator span and the crumb-list ol stay plain (not wrapped)
    expect(output).toContain('class="crumb-list flex items-center flex-wrap gap-1"')
    expect(output).toContain('class="crumb-separator mx-1 text-gray-400 select-none"')
    expect(output).not.toContain('_mergeClass("crumb-link')
    expect(output).not.toContain('_mergeClass("crumb-current')
    expect(output).not.toContain('_mergeClass("crumb-separator')
    // accessibility preserved
    expect(output).toContain('aria-label="Breadcrumb"')
    expect(output).toContain('aria-current={i() === lastIndex()')
  })

  // MegaMenu root: <div class={template-literal}>. The outer <For> category
  // callback <div class="megamenu-category"> is forwarded against `category`,
  // and the NESTED <For> link callback <li class="category-link-item"> is
  // forwarded against `link`. The one-param handler `handleKey` (block body,
  // no return) is skipped. The trigger button, panel, h3, ul and anchors are
  // children -> plain. Total = 3 forwarded roots.
  it('forwards the MegaMenu root div + category For div + nested link For li (3 merges)', () => {
    const output = transform(MEGA_MENU)
    expect(countMergeClassCalls(output)).toBe(3)
    expect(countMergeStyleCalls(output)).toBe(3)
    expect(countRuntimeImports(output)).toBe(1)
    // top-level root references props.class / props.style
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // outer For callback root references its own param name `category`
    expect(output).toContain('category.class')
    expect(output).toContain('category.style')
    expect(output).toContain('_mergeClass("megamenu-category w-56')
    // nested For callback root references its own param name `link`
    expect(output).toContain('link.class')
    expect(output).toContain('link.style')
    expect(output).toContain('_mergeClass("category-link-item"')
    // the root template-literal class survives as the merge base
    expect(output).toContain('megamenu relative inline-block')
    expect(output).toContain('megamenu--open')
    // nested children keep plain classes (NOT wrapped)
    expect(output).toContain('class="megamenu-trigger flex')
    expect(output).toContain('class="category-title')
    expect(output).toContain('class="category-links"')
    expect(output).toContain('class="category-link flex')
    expect(output).toContain('class="link-icon w-4 h-4 text-gray-400"')
    expect(output).toContain('class="link-badge')
    expect(output).not.toContain('_mergeClass("category-title')
    expect(output).not.toContain('_mergeClass("category-link flex')
    // the one-param keyboard handler is NOT forwarded
    expect(output).not.toContain('e.class')
    expect(output).not.toContain('e.style')
    // accessibility + reactivity preserved
    expect(output).toContain('createSignal')
    expect(output).toContain('aria-haspopup="true"')
    expect(output).toContain('aria-expanded={isOpen()}')
    expect(output).toContain('role="menu"')
    expect(output).toContain('role="menuitem"')
  })

  // ConditionalNav returns <Show> as its root. <Show> is capitalized, so it
  // is a SolidJS component, NOT a DOM element. Per the spec, a non-DOM root on
  // a top-level component function throws a compile-time error naming both the
  // offending tag and the enclosing component. The fallback <nav> and the
  // inner <nav>/<For> are irrelevant — the throw happens at root detection.
  it('throws a compile-time error when a nav component returns <Show> as its root', () => {
    expect(() => transform(CONDITIONAL_NAV)).toThrow(/non-DOM/)
    expect(() => transform(CONDITIONAL_NAV)).toThrow(/Show/)
    expect(() => transform(CONDITIONAL_NAV)).toThrow(/ConditionalNav/)
  })
})

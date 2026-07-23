import { describe, expect, it } from 'vitest'
import { transform } from './_helpers'

function countMergeClassCalls(output: string): number {
  return (output.match(/_mergeClass\s*\(/g) ?? []).length
}

function countMergeStyleCalls(output: string): number {
  return (output.match(/_mergeStyle\s*\(/g) ?? []).length
}

const RUNTIME = '@liyang8246/solid-attr-forward/runtime'

// This batch probes the MEGA COMBINATION of: JSX spread attributes, Solid's
// `classList` directive, and the React-compat `className` alias.
//
// Documented skip rule: "Do NOT transform a root element if it has a
// JSXSpreadAttribute (user is manually managing props)." That rule is
// per-element and fires whenever ANY spread sits on the root, no matter where
// it appears or what other attributes accompany it — so spread BEFORE class,
// spread AFTER class, multiple spreads, and spread-between-class-and-style all
// resolve to a full skip with the runtime import never injected.
//
// For non-spread roots the plugin only recognises the literal attribute names
// `class` and `style`. `classList` (Solid's directive) and `className`
// (React-compat alias) are NOT treated as class carriers, so a root that
// carries only `classList` / `className` still counts as "missing class" and a
// fresh `class` (plus `style`) forwarding is injected alongside them.

describe('spread on root triggers a full skip regardless of position', () => {
  it('skips when a spread comes BEFORE class and style', () => {
    // SHOULD: spread on root => the user is managing props => skip entirely.
    // The spread sitting before `class` does not let the merge win; nothing is
    // forwarded and the runtime import is never injected.
    const output = transform(`
      function Card(props) {
        return (
          <div
            {...props.rest}
            class="card"
            style={{ color: 'red', border: '1px solid black' }}
            data-component="card"
          >
            {props.children}
          </div>
        )
      }
    `)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain('_mergeClass')
    expect(output).not.toContain('_mergeStyle')
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
    expect(output).not.toContain(RUNTIME)
    // everything the user wrote is preserved verbatim
    expect(output).toContain('{...props.rest}')
    expect(output).toContain('class="card"')
    expect(output).toContain('color')
    expect(output).toContain('border')
    expect(output).toContain('data-component="card"')
  })

  it('skips when a spread comes AFTER class and style', () => {
    // SHOULD: a spread after class still means the user controls forwarding;
    // the plugin must not inject props.class/props.style onto a root whose
    // final attribute set is decided by a spread.
    const output = transform(`
      function Panel(props) {
        return (
          <div
            class="panel"
            style={{ background: 'gray' }}
            aria-label="panel"
            {...props.rest}
          >
            {props.children}
          </div>
        )
      }
    `)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...props.rest}')
    expect(output).toContain('class="panel"')
    expect(output).toContain('background')
    expect(output).toContain('aria-label="panel"')
  })

  it('skips when multiple spreads surround class and style', () => {
    const output = transform(`
      function Stack(props) {
        const defaults = { role: 'list', 'data-default': true }
        return (
          <ul
            {...defaults}
            {...props.rest}
            class="stack override"
            style={{ padding: '0' }}
          >
            {props.items}
          </ul>
        )
      }
    `)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
    expect(output).not.toContain(RUNTIME)
    // both spreads survive untouched
    expect(output).toContain('{...defaults}')
    expect(output).toContain('{...props.rest}')
    expect(output).toContain('class="stack override"')
    expect(output).toContain('padding')
  })

  it('skips when a spread sits BETWEEN class and style', () => {
    const output = transform(`
      function Tile(props) {
        return (
          <article
            class="tile"
            {...props.rest}
            style={{ color: 'red' }}
            data-tile="1"
          >
            {props.children}
          </article>
        )
      }
    `)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...props.rest}')
    expect(output).toContain('class="tile"')
    expect(output).toContain('color')
    expect(output).toContain('data-tile="1"')
  })

  it('skips when a spread is the only attribute (no class/style at all)', () => {
    // Even though class is "missing" (which would normally trigger injection),
    // the spread attribute short-circuits the whole element.
    const output = transform(`
      function Box(props) {
        return (
          <div {...props.rest} data-box="1" aria-hidden={false}>
            {props.children}
          </div>
        )
      }
    `)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...props.rest}')
    expect(output).toContain('data-box="1"')
    expect(output).toContain('aria-hidden')
  })
})

describe('spread + classList + style + class all at once', () => {
  it('skips the mega-spread root but preserves every attribute verbatim', () => {
    const output = transform(`
      function MenuItem(props) {
        return (
          <div
            {...props.rest}
            class="menu-item"
            classList={{ active: props.active, disabled: props.disabled }}
            style={{ color: 'red', cursor: 'pointer' }}
            data-id="x"
            onClick={props.onClick}
            aria-haspopup="menu"
          >
            {props.children}
          </div>
        )
      }
    `)
    // spread present => full skip, no forwarding, no runtime import
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
    expect(output).not.toContain(RUNTIME)
    // every attribute the user authored survives unchanged
    expect(output).toContain('{...props.rest}')
    expect(output).toContain('class="menu-item"')
    expect(output).toContain('classList')
    expect(output).toContain('active')
    expect(output).toContain('disabled')
    expect(output).toContain('color')
    expect(output).toContain('cursor')
    expect(output).toContain('data-id="x"')
    expect(output).toContain('onClick={props.onClick}')
    expect(output).toContain('aria-haspopup')
  })

  it('skips even when the spread object literally carries class/style keys', () => {
    // The plugin inspects JSX attributes, not the object literal's contents.
    // A spread whose source object happens to define `class`/`style` (even via
    // a computed key) is still an opaque spread => skip.
    const output = transform(`
      function Field(props) {
        const rest = {
          ['data-x']: 1,
          class: 'spread-class',
          style: 'color: blue',
          placeholder: 'Type here',
        }
        return (
          <input
            {...rest}
            class="field"
            type="text"
          />
        )
      }
    `)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...rest}')
    expect(output).toContain('spread-class')
    expect(output).toContain('class="field"')
    expect(output).toContain('type="text"')
  })
})

describe('classList directive', () => {
  it('treats a classList-only root as missing class and injects forwarding', () => {
    // SHOULD: classList is Solid's directive, not the `class` attribute. The
    // plugin does not recognise it as a class carrier, so the root counts as
    // missing `class` => a new class (and style) is injected with null as the
    // base. classList is left in place alongside the injected attributes.
    const output = transform(`
      function Toggle(props) {
        return (
          <button
            classList={{ active: props.active, disabled: props.disabled, focused: false }}
            type="button"
            aria-pressed={props.active}
            onClick={props.onToggle}
          >
            {props.label}
          </button>
        )
      }
    `)
    expect(output).toContain('_mergeClass(null, props.class)')
    expect(output).toContain('props.class')
    expect(output).toContain('_mergeStyle(null, props.style)')
    expect(output).toContain('props.style')
    expect(output).toContain(RUNTIME)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    // the user's classList and other attributes are preserved
    expect(output).toContain('classList')
    expect(output).toContain('active')
    expect(output).toContain('focused')
    expect(output).toContain('aria-pressed')
    expect(output).toContain('onToggle')
  })

  it('merges into class but leaves classList untouched when both are present', () => {
    const output = transform(`
      function Tab(props) {
        return (
          <li
            class="tab item"
            classList={{ selected: props.selected, hovered: props.hovered }}
            role="tab"
            data-index={props.index}
          >
            {props.children}
          </li>
        )
      }
    `)
    // class is merged (original value preserved inside the merge call)
    expect(output).toContain('_mergeClass("tab item"')
    expect(output).toContain('props.class')
    // no style in source => style injected as null + props.style
    expect(output).toContain('_mergeStyle(null, props.style)')
    expect(output).toContain('props.style')
    expect(output).toContain(RUNTIME)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    // classList directive and its keys survive untouched
    expect(output).toContain('classList')
    expect(output).toContain('selected')
    expect(output).toContain('hovered')
    expect(output).toContain('role="tab"')
  })

  it('forwards the root but leaves a child spread + classList untouched', () => {
    // Contrast to the skip cases: a spread on a NON-root element does NOT
    // block forwarding onto the root. The root <div> has no spread, so it is
    // transformed; the child <aside> (spread + classList) is left alone.
    const output = transform(`
      function Layout(props) {
        return (
          <div class="layout" style={{ display: 'grid' }} classList={{ fluid: props.fluid }}>
            <aside {...props.rest} class="sidebar" classList={{ collapsed: props.collapsed }}>
              {props.side}
            </aside>
            <main class="content">{props.children}</main>
          </div>
        )
      }
    `)
    // root <div> is forwarded
    expect(output).toContain('_mergeClass("layout"')
    expect(output).toContain('props.class')
    expect(output).toContain('_mergeStyle')
    expect(output).toContain('props.style')
    expect(output).toContain(RUNTIME)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    // child <aside> spread + class are preserved, NOT merged
    expect(output).toContain('{...props.rest}')
    expect(output).toContain('class="sidebar"')
    expect(output).not.toContain('_mergeClass("sidebar"')
    // sibling <main> is also untouched
    expect(output).toContain('class="content"')
    // the root's own style object and classList survive
    expect(output).toContain('display')
    expect(output).toContain('classList')
  })
})

describe('className (React-compat) instead of class', () => {
  it('treats a className-only root as missing class and adds a class attribute', () => {
    // SHOULD: the plugin matches the literal name `class`. `className` is a
    // different name, so the root counts as missing `class` => a new
    // class={_mergeClass(null, props.class)} is injected. The original
    // className="..." survives verbatim next to the injected class.
    const output = transform(`
      function Pill(props) {
        return (
          <span
            className="pill small"
            title={props.tooltip}
            onClick={props.onClick}
          >
            {props.children}
          </span>
        )
      }
    `)
    expect(output).toContain('_mergeClass(null, props.class)')
    expect(output).toContain('props.class')
    expect(output).toContain('_mergeStyle(null, props.style)')
    expect(output).toContain('props.style')
    expect(output).toContain(RUNTIME)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    // className is NOT rewritten — it stays a plain string attribute
    expect(output).toContain('className="pill small"')
    expect(output).toContain('title={props.tooltip}')
  })

  it('merges into class but leaves className untouched when both are present', () => {
    const output = transform(`
      function Badge(props) {
        return (
          <div
            class="badge"
            className="badge-react"
            data-level={props.level}
          >
            {props.children}
          </div>
        )
      }
    `)
    // class is the one that gets merged
    expect(output).toContain('_mergeClass("badge"')
    expect(output).toContain('props.class')
    expect(output).toContain('_mergeStyle(null, props.style)')
    expect(output).toContain('props.style')
    expect(output).toContain(RUNTIME)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    // className is NOT the merge target — stays verbatim, never wrapped
    expect(output).toContain('className="badge-react"')
    expect(output).not.toContain('_mergeClass("badge-react"')
  })
})

describe('mega non-spread component with complex attribute ordering', () => {
  it('forwards class and style while preserving a large mixed attribute set', () => {
    // A ~20-line component. No spread on the root => transformed. The ordering
    // of class, style, classList, data, aria, ref, events, and tabIndex must
    // not break the transform; all are preserved and class/style forwarded.
    const output = transform(`
      function Dashboard(props) {
        const isActive = () => props.open
        return (
          <section
            id="dashboard"
            class="dashboard root"
            style={{ color: 'navy', background: 'white' }}
            classList={{ active: isActive(), pinned: props.pinned }}
            data-testid="dash-root"
            data-version="2"
            aria-label="Main dashboard"
            aria-hidden={false}
            ref={props.containerRef}
            onClick={props.onSelect}
            tabIndex={0}
          >
            <header class="dash-header">{props.title}</header>
            <main class="dash-body">{props.children}</main>
            <footer class="dash-footer">{props.footer}</footer>
          </section>
        )
      }
    `)
    expect(output).toContain('_mergeClass("dashboard root"')
    expect(output).toContain('props.class')
    expect(output).toContain('_mergeStyle')
    expect(output).toContain('props.style')
    expect(output).toContain(RUNTIME)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    // the style object contents survive inside the merge call
    expect(output).toContain('navy')
    expect(output).toContain('white')
    // classList directive + its keys survive
    expect(output).toContain('classList')
    expect(output).toContain('active')
    expect(output).toContain('pinned')
    // every other attribute is untouched
    expect(output).toContain('id="dashboard"')
    expect(output).toContain('data-testid="dash-root"')
    expect(output).toContain('data-version="2"')
    expect(output).toContain('aria-label="Main dashboard"')
    expect(output).toContain('aria-hidden')
    expect(output).toContain('ref={props.containerRef}')
    expect(output).toContain('onClick={props.onSelect}')
    expect(output).toContain('tabIndex={0}')
    // nested children keep their own plain classes (not forwarded)
    expect(output).toContain('class="dash-header"')
    expect(output).toContain('class="dash-body"')
    expect(output).toContain('class="dash-footer"')
  })

  it('forwards onto a className + style + classList + data root (no spread)', () => {
    // className is present but not `class`; classList is present; style is
    // present. The plugin injects class={_mergeClass(null, props.class)}
    // (proving className is not treated as class), merges style, and leaves
    // className + classList + data attrs untouched.
    const output = transform(`
      function Toolbar(props) {
        return (
          <nav
            className="toolbar primary"
            style={{ display: 'flex', gap: '8px' }}
            classList={{ vertical: props.vertical, collapsible: props.collapsible }}
            data-role="toolbar"
            aria-orientation={props.vertical ? 'vertical' : 'horizontal'}
            onkeydown={props.onKey}
          >
            {props.children}
          </nav>
        )
      }
    `)
    expect(output).toContain('_mergeClass(null, props.class)')
    expect(output).toContain('props.class')
    expect(output).toContain('_mergeStyle')
    expect(output).toContain('props.style')
    expect(output).toContain(RUNTIME)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    // className + classList + data survive verbatim
    expect(output).toContain('className="toolbar primary"')
    expect(output).toContain('classList')
    expect(output).toContain('vertical')
    expect(output).toContain('collapsible')
    expect(output).toContain('display')
    expect(output).toContain('gap')
    expect(output).toContain('data-role="toolbar"')
    expect(output).toContain('aria-orientation')
    expect(output).toContain('onkeydown')
  })
})

describe('mixed ternary branches (one spread, one plain)', () => {
  it('forwards only the non-spread branch and leaves the spread branch alone', () => {
    // The skip rule is per-element. In a direct ternary return both branches
    // are collected as root elements; the branch carrying a spread is skipped
    // and the plain branch is forwarded => exactly one mergeClass call.
    const output = transform(`
      function Switch(props) {
        return props.cond
          ? <div {...props.rest} class="a" data-branch="a">{props.children}</div>
          : <div class="b" data-branch="b">{props.children}</div>
      }
    `)
    // only branch "b" (no spread) is forwarded
    expect(output).toContain('_mergeClass("b"')
    expect(output).toContain('props.class')
    expect(output).toContain('_mergeStyle(null, props.style)')
    expect(output).toContain('props.style')
    expect(output).toContain(RUNTIME)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    // branch "a" (spread) is left entirely untouched
    expect(output).toContain('{...props.rest}')
    expect(output).toContain('class="a"')
    expect(output).not.toContain('_mergeClass("a"')
    expect(output).toContain('data-branch="a"')
    expect(output).toContain('data-branch="b"')
  })
})

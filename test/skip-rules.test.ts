import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, RUNTIME, transform } from './_helpers'

/** Count _mergeClass( call sites (the import alias is `mergeClass as _mergeClass`, so the `(` excludes the import line). */
function countMC(output: string): number {
  return (output.match(/_mergeClass\s*\(/g) ?? []).length
}

/** Count _mergeStyle( call sites. */
function countMS(output: string): number {
  return (output.match(/_mergeStyle\s*\(/g) ?? []).length
}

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

describe('skip: containsMemberAccess detects props.class/props.style in existing value', () => {
  it('skips class when value is exactly props.class', () => {
    const output = transform(
      `function Card(props) { return <div class={props.class} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('skips class when value is props.class ?? "" (nullish coalescing)', () => {
    const output = transform(
      `function Card(props) { return <div class={props.class ?? ''} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('skips class when value is props.class || "" (logical or)', () => {
    const output = transform(
      `function Card(props) { return <div class={props.class || ''} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('skips class when value is base + " " + props.class (binary expression)', () => {
    const output = transform(
      `function Card(props) { return <div class={base + ' ' + props.class} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('skips class when props.class is in ternary consequent', () => {
    const output = transform(
      `function Card(props) { return <div class={cond ? props.class : 'default'} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('skips class when props.class is in ternary alternate', () => {
    const output = transform(
      `function Card(props) { return <div class={cond ? 'default' : props.class} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('skips class when props.class is in logical && expression', () => {
    const output = transform(
      `function Card(props) { return <div class={cond && props.class} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('skips class when props.class is a call argument', () => {
    const output = transform(
      `function Card(props) { return <div class={fn(props.class)} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('skips class when props.class is an array element', () => {
    const output = transform(
      `function Card(props) { return <div class={[props.class]} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('skips style when value is exactly props.style', () => {
    const output = transform(
      `function Card(props) { return <div style={props.style} /> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(0)
  })
})

describe('forward: containsMemberAccess does not match', () => {
  it('forwards class when value is props.theme (different member name)', () => {
    const output = transform(
      `function Card(props) { return <div class={props.theme} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards class when value is props.classname (different member)', () => {
    const output = transform(
      `function Card(props) { return <div class={props.classname} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards class when value is other.class (different object name)', () => {
    const output = transform(
      `function Card(props) { return <div class={other.class} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards class when value is props["class"] (computed access)', () => {
    const output = transform(
      `function Card(props) { return <div class={props['class']} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards class when value is this.props.class (nested member, object not Identifier "props")', () => {
    const output = transform(
      `function Card(props) { return <div class={this.props.class} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
  })
})

describe('mixed: per-attribute skip and forward', () => {
  it('skips class (props.class) but forwards style (no props.style reference)', () => {
    const output = transform(
      `function Card(props) { return <div class={props.class} style={{ color: 'red' }} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards class (string literal) but skips style (props.style)', () => {
    const output = transform(
      `function Card(props) { return <div class="card" style={props.style} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(0)
  })
})

describe('containsMemberAccess: skip when props.class appears anywhere in value', () => {
  it('1. skips when value is exactly props.class', () => {
    const output = transform(
      `function Card(props) { return <div class={props.class} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('2. skips when value is props.class ?? "" (nullish coalescing)', () => {
    const output = transform(
      `function Card(props) { return <div class={props.class ?? ''} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('3. skips when value is props.class || "default" (logical or)', () => {
    const output = transform(
      `function Card(props) { return <div class={props.class || 'default'} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('4. skips when value is base + props.class (binary expression)', () => {
    const output = transform(
      `function Card(props) { return <div class={base + props.class} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('5. skips when props.class is in ternary consequent', () => {
    const output = transform(
      `function Card(props) { return <div class={cond ? props.class : 'x'} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('6. skips when props.class is in ternary alternate', () => {
    const output = transform(
      `function Card(props) { return <div class={cond ? 'x' : props.class} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('7. skips when props.class is in logical && expression', () => {
    const output = transform(
      `function Card(props) { return <div class={cond && props.class} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('8. skips when props.class is a call argument', () => {
    const output = transform(
      `function Card(props) { return <div class={fn(props.class)} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('9. skips when props.class is an array element', () => {
    const output = transform(
      `function Card(props) { return <div class={[props.class]} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('10. skips when props.class is an object property value', () => {
    const output = transform(
      `function Card(props) { return <div class={{ key: props.class }} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })
})

describe('containsMemberAccess: forward when props.class is NOT detected', () => {
  it('11. forwards when value is props.theme (different member name)', () => {
    const output = transform(
      `function Card(props) { return <div class={props.theme} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('12. forwards when value is props.classname (different member)', () => {
    const output = transform(
      `function Card(props) { return <div class={props.classname} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('13. forwards when value is other.class (different object name)', () => {
    const output = transform(
      `function Card(props) { return <div class={other.class} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('14. forwards when value is props["class"] (computed access)', () => {
    const output = transform(
      `function Card(props) { return <div class={props['class']} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('15. forwards when value is this.props.class (object is MemberExpression, not Identifier)', () => {
    const output = transform(
      `function Card(props) { return <div class={this.props.class} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
  })
})

describe('containsMemberAccess: deep nesting', () => {
  it('16. skips when props.class is deeply nested in ternary consequent', () => {
    const output = transform(
      `function Card(props) { return <div class={a ? b ? props.class : 'x' : 'y'} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('17. skips when props.class is inside an arrow callback argument', () => {
    const output = transform(
      `function Card(props) { return <div class={arr.map(x => x + props.class)} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('18. skips when props.class is the middle element of an array', () => {
    const output = transform(
      `function Card(props) { return <div class={[a, props.class, b]} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
  })
})

describe('containsMemberAccess: style attribute', () => {
  it('19. skips style when value is props.style, but class still forwarded if present', () => {
    const output = transform(
      `function Card(props) { return <div class="card" style={props.style} /> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('20. skips style when props.style is nested in ternary consequent', () => {
    const output = transform(
      `function Card(props) { return <div style={cond ? props.style : {}} /> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(0)
  })
})

describe('skip-rule interactions: spread skips entire element', () => {
  // hasSpreadAttribute(element) => continue — the whole element is skipped for
  // BOTH class and style, regardless of what other attributes it carries.

  it('spread + class + style => 0 merge calls and no runtime import', () => {
    const output = transform(
      `function Card(props) { return <div {...props.rest} class="c" style={{ color: 'red' }}>{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(0)
    expect(countMS(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    // the spread and original attrs survive verbatim
    expect(output).toContain('{...props.rest}')
    expect(output).toContain('class="c"')
  })

  it('spread + class only => 0 merge calls', () => {
    const output = transform(
      `function Card(props) { return <div {...props.rest} class="c">{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(0)
    expect(countMS(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })

  it('spread + no class/style => 0 merge calls', () => {
    const output = transform(
      `function Card(props) { return <div {...props.rest} data-x="1">{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(0)
    expect(countMS(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })

  it('spread on one ternary branch, plain on other => 1 mergeClass (plain branch only)', () => {
    const output = transform(
      `function Card(props) { return props.cond ? <div {...props.rest} class="a" data-branch="a">{props.children}</div> : <div class="b" data-branch="b">{props.children}</div> }`,
    )
    // only the plain branch is forwarded
    expect(countMC(output)).toBe(1)
    expect(countMS(output)).toBe(1)
    expect(output).toContain(RUNTIME)
    // spread branch left untouched
    expect(output).toContain('{...props.rest}')
    expect(output).toContain('class="a"')
    expect(output).not.toContain('_mergeClass("a"')
    // plain branch forwarded
    expect(output).toContain('_mergeClass("b"')
  })

  it('spread on root, no spread on child => root skipped, child untouched (never forwarded anyway)', () => {
    const output = transform(
      `function Card(props) { return <div {...props.rest} class="c"><span class="child">x</span></div> }`,
    )
    // root skipped (spread) => nothing transformed => no runtime import
    expect(countMC(output)).toBe(0)
    expect(countMS(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    // child is non-root: plugin never touches it, preserved verbatim
    expect(output).toContain('{...props.rest}')
    expect(output).toContain('class="c"')
    expect(output).toContain('class="child"')
  })
})

describe('skip-rule interactions: already-forwarded skips one attribute', () => {
  // containsMemberAccess(value, propsName, attrName) => return false for THAT
  // attribute only. The other attribute is still forwarded independently.

  it('class={props.class} + style object => 0 mergeClass, 1 mergeStyle', () => {
    const output = transform(
      `function Card(props) { return <div class={props.class} style={{ color: 'red' }}>{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(0)
    expect(countMS(output)).toBe(1)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.style')
  })

  it('class="c" + style={props.style} => 1 mergeClass, 0 mergeStyle', () => {
    const output = transform(
      `function Card(props) { return <div class="c" style={props.style}>{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(1)
    expect(countMS(output)).toBe(0)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.class')
  })

  it('class={props.class} + style={props.style} => 0 merge calls and NO runtime import (transformed stays false)', () => {
    // Both attributes return false from transformAttribute, so the local
    // `transformed` flag never flips to true => transformComponent returns
    // false => state.transformed stays false => Program.exit injects nothing.
    const output = transform(
      `function Card(props) { return <div class={props.class} style={props.style}>{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(0)
    expect(countMS(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    // original member accesses preserved verbatim
    expect(output).toContain('class={props.class}')
    expect(output).toContain('style={props.style}')
  })

  it('class={props.class} only (no style attr) => 0 mergeClass, style injected with null => 1 mergeStyle', () => {
    const output = transform(
      `function Card(props) { return <div class={props.class}>{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(0)
    expect(countMS(output)).toBe(1)
    expect(output).toContain(RUNTIME)
    // style was absent => injected as mergeStyle(null, props.style)
    expect(output).toContain('_mergeStyle(null, props.style)')
  })

  it('style={props.style} only (no class attr) => 0 mergeStyle, class injected with null => 1 mergeClass', () => {
    const output = transform(
      `function Card(props) { return <div style={props.style}>{props.children}</div> }`,
    )
    expect(countMS(output)).toBe(0)
    expect(countMC(output)).toBe(1)
    expect(output).toContain(RUNTIME)
    // class was absent => injected as mergeClass(null, props.class)
    expect(output).toContain('_mergeClass(null, props.class)')
  })
})

describe('skip-rule interactions: combined scenarios', () => {
  it('spread on root => no runtime import at all (no transform happened)', () => {
    const output = transform(
      `function Card(props) { return <div {...props} class="c">{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(0)
    expect(countMS(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })

  it('both class and style already forwarded => runtime import NOT injected (transformed stays false)', () => {
    const output = transform(
      `function Card(props) { return <div class={props.class} style={props.style}>{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(0)
    expect(countMS(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })

  it('spread on root + another component in file => other component forwarded, spread component skipped', () => {
    const output = transform(
      `function Card(props) { return <div {...props.rest} class="c">{props.children}</div> }\nfunction Badge(props) { return <span class="b">{props.children}</span> }`,
    )
    // Card skipped (spread), Badge forwarded
    expect(countMC(output)).toBe(1)
    expect(countMS(output)).toBe(1)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // spread component untouched
    expect(output).toContain('{...props.rest}')
    expect(output).toContain('class="c"')
  })

  it('ternary: branch A spread, branch B props.class => branch A skipped (spread), branch B skipped (already forwarded) => 0 mergeClass', () => {
    const output = transform(
      `function Card(props) { return props.cond ? <div {...props.rest} class="a" data-branch="a">{props.children}</div> : <div class={props.class} data-branch="b">{props.children}</div> }`,
    )
    // branch A: spread => skip entire element. branch B: class already forwarded => skip class only.
    expect(countMC(output)).toBe(0)
    // branch B has no style attr => style injected => 1 mergeStyle
    expect(countMS(output)).toBe(1)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('{...props.rest}')
  })

  it('ternary: branch A spread, branch B plain class => 1 mergeClass (branch B only)', () => {
    const output = transform(
      `function Card(props) { return props.cond ? <div {...props.rest} class="a" data-branch="a">{props.children}</div> : <div class="b" data-branch="b">{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(1)
    expect(countMS(output)).toBe(1)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('_mergeClass("b"')
    expect(output).not.toContain('_mergeClass("a"')
    expect(output).toContain('{...props.rest}')
  })

  it('spread on non-root child element => root still forwarded (plugin does not touch non-root elements)', () => {
    const output = transform(
      `function Card(props) { return <div class="c"><span {...props.rest} class="child">x</span></div> }`,
    )
    // root <div> has no spread => forwarded (class + injected style)
    expect(countMC(output)).toBe(1)
    expect(countMS(output)).toBe(1)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('props.class')
    // child spread + class preserved verbatim (non-root, never collected)
    expect(output).toContain('{...props.rest}')
    expect(output).toContain('class="child"')
  })

  it('class={props.theme} (different member, NOT props.class) => forwarded (1 mergeClass)', () => {
    const output = transform(
      `function Card(props) { return <div class={props.theme}>{props.children}</div> }`,
    )
    // props.theme is not props.class => containsMemberAccess returns false => forwarded
    expect(countMC(output)).toBe(1)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.class')
    // the original props.theme is wrapped as the base arg
    expect(output).toContain('props.theme')
  })

  it('class={props.class} on one ternary branch, class="plain" on other => 1 mergeClass (only plain branch)', () => {
    const output = transform(
      `function Card(props) { return props.cond ? <div class={props.class} data-branch="a">{props.children}</div> : <div class="plain" data-branch="b">{props.children}</div> }`,
    )
    // branch A: class already forwarded => skip class. branch B: class forwarded.
    expect(countMC(output)).toBe(1)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('_mergeClass("plain"')
    // branch A's props.class left as-is (not wrapped)
    expect(output).toContain('class={props.class}')
  })

  it('both ternary branches have class={props.class} => 0 mergeClass (both skipped)', () => {
    const output = transform(
      `function Card(props) { return props.cond ? <div class={props.class} data-branch="a">{props.children}</div> : <div class={props.class} data-branch="b">{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(0)
    // both branches lack a style attr => style injected on each => 2 mergeStyle
    expect(countMS(output)).toBe(2)
    expect(output).toContain(RUNTIME)
    expect(output).not.toContain('_mergeClass(')
  })

  it('no props param + spread on root => 0 merge calls (no props => skip entire function)', () => {
    const output = transform(
      `function Card() { return <div {...props} class="c">x</div> }`,
    )
    // no params => transformComponent returns false before even checking spread
    expect(countMC(output)).toBe(0)
    expect(countMS(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...props}')
    expect(output).toContain('class="c"')
  })
})

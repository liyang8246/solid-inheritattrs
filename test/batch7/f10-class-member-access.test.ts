import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, transform } from '../_helpers'

// Blackbox tests: `class` attribute whose value is a member-access expression.
//
// The plugin's "already forwarded" skip guard (containsMemberAccess) only
// short-circuits when the class value contains a NON-computed MemberExpression
// whose object is an Identifier named exactly the props name AND whose property
// is an Identifier named exactly `class` -- i.e. the literal `props.class`.
//
// Every other member-access shape is NOT recognised as "already forwarded"
// and gets wrapped: `_mergeClass(<existing>, props.class)`. This file covers
// those shapes: simple `styles.button`, chained `theme.colors.primary`,
// computed `obj['key']` / `arr[0]` / `obj[`btn-${id}`]`, `this.*`, call-result
// `getStyles().button`, and optional chaining `obj?.class`. Note
// OptionalMemberExpression (`obj?.class`) is a different node type than
// MemberExpression, so even `props?.class` and `props['class']` are forwarded.

describe('class member access - simple Identifier.object (not props)', () => {
  it('forwards props.class wrapping class={styles.button}', () => {
    const output = transform(
      `function Button(props) { return <div class={styles.button}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('_mergeClass(styles.button, props.class)')
  })

  it('forwards props.class wrapping class={css.primary}', () => {
    const output = transform(
      `function Pill(props) { return <div class={css.primary}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('_mergeClass(css.primary, props.class)')
  })

  it('forwards props.class wrapping class={map.button}', () => {
    const output = transform(
      `function Icon(props) { return <div class={map.button}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('_mergeClass(map.button, props.class)')
  })
})

describe('class member access - nested / chained', () => {
  it('forwards props.class wrapping class={theme.colors.primary}', () => {
    const output = transform(
      `function Card(props) { return <div class={theme.colors.primary}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('_mergeClass(theme.colors.primary, props.class)')
  })

  it('forwards props.class wrapping class={state.classes.active}', () => {
    const output = transform(
      `function Tab(props) { return <div class={state.classes.active}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('_mergeClass(state.classes.active, props.class)')
  })

  it('forwards props.class wrapping a 4-level chain class={data.nested.deep.value}', () => {
    const output = transform(
      `function Box(props) { return <div class={data.nested.deep.value}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('_mergeClass(data.nested.deep.value, props.class)')
  })
})

describe('class member access - final property literally class (object is a MemberExpression, not Identifier props)', () => {
  // containsMemberAccess requires the object to be an Identifier named exactly
  // the props name. When the object is itself a MemberExpression (e.g.
  // `config.ui`, `refs.current`), the guard does not match -- even though the
  // accessed property is named `class` -- so the value is still wrapped.
  it('forwards props.class wrapping class={config.ui.class}', () => {
    const output = transform(
      `function Panel(props) { return <div class={config.ui.class}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('_mergeClass(config.ui.class, props.class)')
  })

  it('forwards props.class wrapping class={refs.current.class}', () => {
    const output = transform(
      `function Field(props) { return <div class={refs.current.class}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('_mergeClass(refs.current.class, props.class)')
  })

  it('forwards props.class wrapping class={settings.ui.class}', () => {
    const output = transform(
      `function Toolbar(props) { return <div class={settings.ui.class}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('_mergeClass(settings.ui.class, props.class)')
  })

  it('forwards props.class wrapping class={obj.nested.class}', () => {
    const output = transform(
      `function Tile(props) { return <div class={obj.nested.class}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('_mergeClass(obj.nested.class, props.class)')
  })

  it('forwards props.class wrapping class={state.theme.class}', () => {
    const output = transform(
      `function Drawer(props) { return <div class={state.theme.class}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('_mergeClass(state.theme.class, props.class)')
  })
})

describe('class member access - this.* (ThisExpression object)', () => {
  // `this` is a ThisExpression, not an Identifier -- never matches the guard.
  it('forwards props.class wrapping class={this.className}', () => {
    const output = transform(
      `function Chip(props) { return <div class={this.className}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('_mergeClass(this.className, props.class)')
  })

  it('forwards props.class wrapping class={this.state.classes.active}', () => {
    const output = transform(
      `function View(props) { return <div class={this.state.classes.active}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('_mergeClass(this.state.classes.active, props.class)')
  })

  it('forwards props.class wrapping class={this.props.className}', () => {
    const output = transform(
      `function Wrap(props) { return <div class={this.props.className}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('_mergeClass(this.props.className, props.class)')
  })

  it('forwards props.class wrapping class={this.theme.color}', () => {
    const output = transform(
      `function Swatch(props) { return <div class={this.theme.color}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('_mergeClass(this.theme.color, props.class)')
  })
})

describe('class member access - computed with string-literal key', () => {
  // Computed MemberExpression (`obj['key']`) is never matched by the guard
  // (which checks `!n.computed`). This makes `props['class']` a notable
  // gotcha: it is forwarded even though it reads the `class` key off `props`.
  it('forwards props.class for a computed string-literal key (obj key)', () => {
    const output = transform(
      `function Card(props) { return <div class={obj['key']}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toMatch(/_mergeClass\(obj\['key'\], props\.class\)/)
  })

  it('forwards props.class for a computed string-literal key (styles primary)', () => {
    const output = transform(
      `function Button(props) { return <div class={styles['primary']}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toMatch(/_mergeClass\(styles\['primary'\], props\.class\)/)
  })

  it('forwards props.class for computed props[class] (gotcha - computed access on props still forwarded)', () => {
    const output = transform(
      `function Card(props) { return <div class={props['class']}>{props.children}</div> }`,
    )
    // props['class'] is computed => NOT recognised as already forwarded =>
    // wrapped. Output carries both the original props['class'] and props.class.
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toMatch(/_mergeClass\(props\['class'\], props\.class\)/)
  })

  it('forwards props.class for a computed string-literal key (theme color)', () => {
    const output = transform(
      `function Tag(props) { return <div class={theme['color']}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toMatch(/_mergeClass\(theme\['color'\], props\.class\)/)
  })
})

describe('class member access - computed with identifier / variable key', () => {
  it('forwards props.class wrapping class={obj[variable]}', () => {
    const output = transform(
      `function Card(props) { return <div class={obj[variable]}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('_mergeClass(obj[variable], props.class)')
  })

  it('forwards props.class wrapping class={list[i]}', () => {
    const output = transform(
      `function Item(props) { return <div class={list[i]}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('_mergeClass(list[i], props.class)')
  })
})

describe('class member access - computed with number index', () => {
  it('forwards props.class wrapping class={arr[0]}', () => {
    const output = transform(
      `function Step(props) { return <div class={arr[0]}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('_mergeClass(arr[0], props.class)')
  })

  it('forwards props.class wrapping class={classes[1]}', () => {
    const output = transform(
      `function Dot(props) { return <div class={classes[1]}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('_mergeClass(classes[1], props.class)')
  })
})

describe('class member access - computed with template-literal key', () => {
  it('forwards props.class for a template-literal key without interpolation', () => {
    const output = transform(
      `function Key(props) { return <div class={obj[\`btn\`]}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toMatch(/_mergeClass\(obj\[`btn`\], props\.class\)/)
  })

  it('forwards props.class for a template-literal key with interpolation', () => {
    const output = transform(
      `function Dyn(props) { return <div class={obj[\`btn-\${id}\`]}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toMatch(/_mergeClass\(obj\[`btn-\$\{id\}`\], props\.class\)/)
  })
})

describe('class member access - on array property and mixed computed+member', () => {
  it('forwards props.class wrapping class={arr.length} (member access on array)', () => {
    const output = transform(
      `function Gauge(props) { return <div class={arr.length}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('_mergeClass(arr.length, props.class)')
  })

  it('forwards props.class wrapping class={list[i].name} (computed then member access)', () => {
    const output = transform(
      `function Row(props) { return <div class={list[i].name}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('_mergeClass(list[i].name, props.class)')
  })
})

describe('class member access - on function call result', () => {
  it('forwards props.class wrapping class={getStyles().button}', () => {
    const output = transform(
      `function Card(props) { return <div class={getStyles().button}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('_mergeClass(getStyles().button, props.class)')
  })

  it('forwards props.class wrapping class={store.getState().classes.active} (chained off call result)', () => {
    const output = transform(
      `function Panel(props) { return <div class={store.getState().classes.active}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('_mergeClass(store.getState().classes.active, props.class)')
  })
})

describe('class member access - optional chaining', () => {
  // `obj?.class` parses as an OptionalMemberExpression, a different node type
  // than MemberExpression -- the guard's MemberExpression visitor never visits
  // it, so even `props?.class` is forwarded (the gotcha below).
  it('forwards props.class wrapping class={obj?.class}', () => {
    const output = transform(
      `function Card(props) { return <div class={obj?.class}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('_mergeClass(obj?.class, props.class)')
  })

  it('forwards props.class wrapping class={data?.value?.label} (nested optional chaining)', () => {
    const output = transform(
      `function Badge(props) { return <div class={data?.value?.label}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('_mergeClass(data?.value?.label, props.class)')
  })

  it('forwards props.class for props?.class (gotcha - optional chaining on props still forwarded)', () => {
    const output = transform(
      `function Card(props) { return <div class={props?.class}>{props.children}</div> }`,
    )
    // props?.class is an OptionalMemberExpression => NOT recognised as already
    // forwarded => wrapped. Output carries both props?.class and props.class.
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('_mergeClass(props?.class, props.class)')
  })
})

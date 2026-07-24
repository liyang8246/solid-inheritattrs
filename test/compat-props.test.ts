import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, transform } from './_helpers'

// Compatibility tests: solid-inheritattrs × splitProps / mergeProps / solid-undestructure / combineProps
//
// These tests verify what the Babel transform produces when users write code
// that combines our plugin with SolidJS's built-in splitProps/mergeProps and
// community props utilities. We only check the *transform output* — runtime
// behavior is inferred from the generated code structure.

describe('compatibility with splitProps', () => {
  it('safe: splitProps extracts class/style, root has string literals', () => {
    const src = `
      function Card(props) {
        const [local, others] = splitProps(props, ['class', 'style'])
        return <div class="base" style={{ color: 'red' }}>{others.children}</div>
      }
    `
    const out = transform(src)
    // props.class is still accessible on original props object — correct
    expect(out).toContain('mergeClass')
    expect(out).toContain('mergeStyle')
    expect(out).toContain('props.class')
    expect(out).toContain('props.style')
    expect(out).toContain('"base"')
    expect(out).toContain('color')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('conflict: splitProps extracts class/style, root uses local.class', () => {
    const src = `
      function Card(props) {
        const [local, others] = splitProps(props, ['class', 'style'])
        return <div class={local.class} style={local.style}>{others.children}</div>
      }
    `
    const out = transform(src)
    // BUG: mergeClass(local.class, props.class) — local.class IS props.class
    // via splitProps proxy, so this double-counts the incoming class
    expect(out).toContain('mergeClass')
    expect(out).toContain('local.class')
    expect(out).toContain('props.class')
    // This is the double-count: both local.class and props.class reference
    // the same reactive value
    expect(out).toMatch(/mergeClass\s*\(\s*local\.class\s*,\s*props\.class\s*\)/)
  })

  it('safe: splitProps extracts non-class props, root has string class', () => {
    const src = `
      function Card(props) {
        const [local, others] = splitProps(props, ['onClick', 'disabled'])
        return <div class="base">{others.children}</div>
      }
    `
    const out = transform(src)
    expect(out).toContain('mergeClass')
    expect(out).toContain('props.class')
    expect(countMergeClassCalls(out)).toBe(1)
  })

  it('safe: splitProps with rest, root has no class attr at all', () => {
    const src = `
      function Card(props) {
        const [local, others] = splitProps(props, ['class', 'style'])
        return <div>{others.children}</div>
      }
    `
    const out = transform(src)
    // Injects class={mergeClass(null, props.class)} — still correct since
    // props.class is accessible on original props
    expect(out).toContain('mergeClass')
    expect(out).toContain('props.class')
    expect(countMergeClassCalls(out)).toBe(1)
  })
})

describe('compatibility with mergeProps', () => {
  it('conflict: mergeProps provides default class, root uses merged.class', () => {
    const src = `
      function Button(props) {
        const merged = mergeProps({ class: 'btn' }, props)
        return <button class={merged.class}>{merged.children}</button>
      }
    `
    const out = transform(src)
    // BUG: mergeClass(merged.class, props.class)
    // merged.class resolves to 'btn' OR props.class (if provided)
    // If parent passes class="highlight":
    //   merged.class = 'btn' (mergeProps: props wins) → actually 'highlight'
    //   mergeClass('highlight', 'highlight') = 'highlight highlight' — WRONG
    expect(out).toContain('mergeClass')
    expect(out).toMatch(/mergeClass\s*\(\s*merged\.class\s*,\s*props\.class\s*\)/)
  })

  it('safe: mergeProps for non-class props, root has string class', () => {
    const src = `
      function Button(props) {
        const merged = mergeProps({ type: 'button' }, props)
        return <button class="btn">{merged.children}</button>
      }
    `
    const out = transform(src)
    expect(out).toContain('mergeClass')
    expect(out).toContain('"btn"')
    expect(out).toContain('props.class')
    expect(countMergeClassCalls(out)).toBe(1)
  })
})

describe('compatibility with solid-undestructure output', () => {
  // solid-undestructure transforms:
  //   function Card({ class, style, ...rest }) {
  //     return <div class={class} style={style}>{rest.children}</div>
  //   }
  // Into:
  //   function Card(_props) {
  //     const [, rest] = splitProps(_props, ['class', 'style'])
  //     return <div class={_props.class} style={_props.style}>{rest.children}</div>
  //   }

  it('safe: destructured class/style already references _props.class (skip rule fires)', () => {
    // This is what solid-undestructure produces for:
    //   function Card({ class, style, ...rest }) {
    //     return <div class={class} style={style}>{rest.children}</div>
    //   }
    const src = `
      function Card(_props) {
        const [, rest] = splitProps(_props, ['class', 'style'])
        return <div class={_props.class} style={_props.style}>{rest.children}</div>
      }
    `
    const out = transform(src)
    // Skip rule fires: existing value contains _props.class → no transform
    expect(out).not.toContain('mergeClass')
    expect(out).not.toContain('mergeStyle')
    expect(out).toContain('_props.class')
    expect(out).toContain('_props.style')
  })

  it('safe: destructured but root has string literals (no local.class used)', () => {
    // solid-undestructure output for:
    //   function Card({ class, style, ...rest }) {
    //     return <div class="base" style={{ color: 'red' }}>{rest.children}</div>
    //   }
    const src = `
      function Card(_props) {
        const [, rest] = splitProps(_props, ['class', 'style'])
        return <div class="base" style={{ color: 'red' }}>{rest.children}</div>
      }
    `
    const out = transform(src)
    // _props.class still accessible — correct forwarding
    expect(out).toContain('mergeClass')
    expect(out).toContain('mergeStyle')
    expect(out).toContain('_props.class')
    expect(out).toContain('_props.style')
    expect(out).toContain('"base"')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('safe: destructured non-class props, root has string class', () => {
    // solid-undestructure output for:
    //   function Card({ children, ...rest }) {
    //     return <div class="base">{children}</div>
    //   }
    const src = `
      function Card(_props) {
        const [, rest] = splitProps(_props, ['children'])
        return <div class="base">{_props.children}</div>
      }
    `
    const out = transform(src)
    expect(out).toContain('mergeClass')
    expect(out).toContain('_props.class')
    expect(countMergeClassCalls(out)).toBe(1)
  })
})

describe('compatibility with @solid-primitives/props combineProps', () => {
  it('conflict: combineProps merges class, root uses combined.class', () => {
    const src = `
      function Card(props) {
        const combined = combineProps({ class: 'base' }, props)
        return <div class={combined.class}>{combined.children}</div>
      }
    `
    const out = transform(src)
    // BUG: mergeClass(combined.class, props.class)
    // combined.class already includes props.class (combineProps concatenates)
    // So this double-counts
    expect(out).toContain('mergeClass')
    expect(out).toMatch(/mergeClass\s*\(\s*combined\.class\s*,\s*props\.class\s*\)/)
  })

  it('conflict: combineProps for style too', () => {
    const src = `
      function Card(props) {
        const combined = combineProps({ style: { color: 'red' } }, props)
        return <div style={combined.style}>{combined.children}</div>
      }
    `
    const out = transform(src)
    expect(out).toContain('mergeStyle')
    expect(out).toMatch(/mergeStyle\s*\(\s*combined\.style\s*,\s*props\.style\s*\)/)
  })

  it('safe: combineProps for non-class props, root has string class', () => {
    const src = `
      function Card(props) {
        const combined = combineProps({ onClick: () => {} }, props)
        return <div class="base">{combined.children}</div>
      }
    `
    const out = transform(src)
    expect(out).toContain('mergeClass')
    expect(out).toContain('"base"')
    expect(out).toContain('props.class')
    expect(countMergeClassCalls(out)).toBe(1)
  })
})

describe('compatibility with @solid-primitives/destructure', () => {
  it('medium risk: destructure extracts class into accessor', () => {
    const src = `
      function Card(props) {
        const { class: cls, style } = destructure(props)
        return <div class={cls()} style={style()}>{props.children}</div>
      }
    `
    const out = transform(src)
    // mergeClass(cls(), props.class) — cls() IS props.class via proxy
    // So this double-counts
    expect(out).toContain('mergeClass')
    expect(out).toContain('cls()')
    expect(out).toContain('props.class')
  })

  it('safe: destructure for non-class props, root has string class', () => {
    const src = `
      function Card(props) {
        const { title } = destructure(props)
        return <div class="base" title={title()}>{props.children}</div>
      }
    `
    const out = transform(src)
    expect(out).toContain('mergeClass')
    expect(out).toContain('"base"')
    expect(out).toContain('props.class')
    expect(countMergeClassCalls(out)).toBe(1)
  })
})

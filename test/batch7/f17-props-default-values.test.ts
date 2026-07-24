import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, RUNTIME, transform } from '../_helpers'

// A component may declare a default value for its props parameter via an
// AssignmentPattern (`props = <expr>`). The plugin must still recognise the
// parameter name (the left identifier of the assignment) and forward
// `props.class` / `props.style` to the root DOM element. The default value
// expression itself is left untouched in the parameter list.
describe('default props object on a function declaration', () => {
  it('forwards class and style when props defaults to {}', () => {
    const output = transform(
      `function Card(props = {}) { return <div class="c" style={{ color: 'red' }}>{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('mergeStyle')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
  })

  it('injects exactly one mergeClass and one mergeStyle call', () => {
    const output = transform(
      `function Card(props = {}) { return <div class="c">{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('adds the runtime import when a default props component is transformed', () => {
    const output = transform(
      `function Card(props = {}) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain(RUNTIME)
  })

  it('injects mergeClass(null, props.class) when no class attribute exists', () => {
    const output = transform(
      `function Card(props = {}) { return <div>{props.children}</div> }`,
    )
    expect(output).toMatch(/_mergeClass\(\s*null\s*,\s*props\.class\s*\)/)
    expect(output).toMatch(/_mergeStyle\(\s*null\s*,\s*props\.style\s*\)/)
  })

  it('preserves the = {} default in the parameter list', () => {
    const output = transform(
      `function Card(props = {}) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toMatch(/props\s*=\s*\{\s*\}/)
  })

  it('wraps the existing class literal as the base argument to mergeClass', () => {
    const output = transform(
      `function Card(props = {}) { return <div class="card">{props.children}</div> }`,
    )
    expect(output).toMatch(/_mergeClass\(\s*"card"\s*,\s*props\.class\s*\)/)
  })
})

describe('arrow and function expression with default props', () => {
  it('forwards class on an arrow with expression body and default props', () => {
    const output = transform(
      `const Card = (props = {}) => <div class="c">{props.children}</div>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toMatch(/props\s*=\s*\{\s*\}/)
  })

  it('forwards class and style on an arrow with a block body and default props', () => {
    const output = transform(
      `const Card = (props = {}) => { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.style')
  })

  it('forwards class on a function expression with default props', () => {
    const output = transform(
      `const Card = function(props = {}) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toMatch(/function\s*\(props\s*=\s*\{\s*\}\)/)
  })
})

describe('exported components with default props', () => {
  it('forwards class on an exported named function with default props', () => {
    const output = transform(
      `export function Card(props = {}) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toMatch(/export\s+function\s+Card/)
  })

  it('forwards class on a default-exported function with default props', () => {
    const output = transform(
      `export default function Card(props = {}) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toMatch(/export\s+default\s+function\s+Card/)
  })

  it('forwards class on an exported arrow const with default props', () => {
    const output = transform(
      `export const Card = (props = {}) => <div class="c">{props.children}</div>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toMatch(/export\s+const\s+Card/)
  })
})

// The default value expression can be any expression. Regardless of the
// expression kind (null, undefined, string, array, object, call, member
// access, template literal), the plugin must still forward and must leave the
// default expression intact in the parameter list.
describe('default value expression variants', () => {
  it('forwards and preserves props = null', () => {
    const output = transform(
      `function Card(props = null) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toMatch(/props\s*=\s*null/)
  })

  it('forwards and preserves props = undefined', () => {
    const output = transform(
      `function Card(props = undefined) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toMatch(/props\s*=\s*undefined/)
  })

  it('forwards and preserves props = "" (empty string)', () => {
    const output = transform(
      `function Card(props = "") { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toMatch(/props\s*=\s*""/)
  })

  it('forwards and preserves props = [] (empty array)', () => {
    const output = transform(
      `function Card(props = []) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toMatch(/props\s*=\s*\[\s*\]/)
  })

  it('forwards and preserves props = { theme: "dark" } (object with content)', () => {
    const output = transform(
      `function Card(props = { theme: 'dark' }) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('theme')
    expect(output).toContain('dark')
  })

  it('forwards and preserves props = createProps() (function call)', () => {
    const output = transform(
      `function Card(props = createProps()) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toMatch(/createProps\(\)/)
  })

  it('forwards and preserves props = defaults.card (member access)', () => {
    const output = transform(
      `function Card(props = defaults.card) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toMatch(/defaults\.card/)
  })

  it('forwards and preserves props = `card` (template literal)', () => {
    const output = transform(
      `function Card(props = \`card\`) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toMatch(/props\s*=\s*`card`/)
  })
})

describe('type annotations combined with defaults', () => {
  it('forwards and preserves an inline type annotation with default {}', () => {
    const output = transform(
      `function Card(props: { class?: string } = {}) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('class?:')
  })

  it('forwards and preserves a type-alias annotation with default {}', () => {
    const output = transform(
      `function Card(props: Props = {}) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toMatch(/props:\s*Props\s*=/)
  })

  it('forwards when the default is a non-empty typed object', () => {
    const output = transform(
      `function Card(props: { class?: string; style?: any } = { class: 'x' }) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('style?:')
  })
})

describe('non-standard parameter names with defaults', () => {
  it('forwards p.class when the parameter is named p with a default', () => {
    const output = transform(
      `function Card(p = {}) { return <div class="c">{p.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('p.class')
    expect(output).toContain('p.style')
    expect(output).not.toContain('props.class')
  })

  it('forwards config.class when the arrow parameter is named config with a default', () => {
    const output = transform(
      `const Card = (config = {}) => <div class="c">{config.children}</div>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('config.class')
    expect(output).not.toContain('props.class')
  })
})

// When the props parameter is a destructuring pattern (ObjectPattern) — even
// with default values inside — there is no single `props` identifier binding
// to reference. Injecting `props.class` would be broken, so the plugin must
// SKIP these components entirely: no mergeClass/mergeStyle, no runtime import.
describe('destructured defaults are not forwarded', () => {
  it('skips when class is destructured with a default value', () => {
    const output = transform(
      `function Card({ class: cls = 'default' }) { return <div class={cls}>{children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('mergeClass')
  })

  it('skips when style is destructured with a default value', () => {
    const output = transform(
      `function Card({ style = {} }) { return <div style={style}>{children}</div> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain('props.style')
    expect(output).not.toContain('mergeStyle')
  })

  it('skips when both class and style are destructured with defaults', () => {
    const output = transform(
      `function Card({ class: cls = 'default', style: st = {} }) { return <div class={cls} style={st}>{children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
  })

  it('skips when a destructured pattern has an outer default object', () => {
    const output = transform(
      `function Card({ style } = {}) { return <div style={style}>{children}</div> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain('props.style')
  })

  it('skips when an arrow destructures class with a default', () => {
    const output = transform(
      `const Card = ({ class: cls = 'default' }) => <div class={cls}>{children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(output).not.toContain('props.class')
  })
})

describe('style forwarding with default props', () => {
  it('injects both class and style when only style exists on root', () => {
    const output = transform(
      `function Card(props = {}) { return <div style={{ color: 'red' }}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('color')
  })

  it('merges both class and style when both exist on root, preserving base values', () => {
    const output = transform(
      `function Card(props = {}) { return <div class="card" style={{ color: 'blue' }}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('"card"')
    expect(output).toContain('blue')
  })
})

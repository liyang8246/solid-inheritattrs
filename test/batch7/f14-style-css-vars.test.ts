import { describe, expect, it } from 'vitest'
import { countMergeStyleCalls, transform } from '../_helpers'

// Exercises style attributes whose values are CSS custom properties
// (--var) across every value shape the plugin must pass verbatim as the
// first arg to _mergeStyle(existing, props.style). For each case we assert
// that a _mergeStyle( call is emitted, props.style is referenced as the
// incoming value, the original expression is preserved, and exactly one
// merge call is produced (single root element).
describe('f14: style with CSS custom properties', () => {
  it('forwards a single CSS custom property', () => {
    const output = transform(
      `function Card(props) { return <div style={{ '--color': 'red' }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('--color')
    expect(output).toContain('red')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a custom property holding a px length', () => {
    const output = transform(
      `function Card(props) { return <div style={{ '--gap': '16px' }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('--gap')
    expect(output).toContain('16px')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a custom property whose value is a signal getter function', () => {
    const output = transform(
      `function Card(props) { return <div style={{ '--size': () => size() }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('--size')
    expect(output).toContain('() => size()')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a custom property with a computed name (string concatenation)', () => {
    const output = transform(
      `function Card(props) { return <div style={{ ['--' + name]: val }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toMatch(/'--' \+ name/)
    expect(output).toContain('val')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a custom property with a computed template-literal name', () => {
    const output = transform(
      `function Card(props) { return <div style={{ [\`--\${prefix}\`]: 'val' }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toMatch(/--\$\{prefix\}/)
    expect(output).toContain('val')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a custom property whose value uses var() with a fallback', () => {
    const output = transform(
      `function Card(props) { return <div style={{ '--accent': 'var(--primary, blue)' }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('--accent')
    expect(output).toContain('var(--primary, blue)')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a custom property whose value is a bare var() reference', () => {
    const output = transform(
      `function Card(props) { return <div style={{ '--ref': 'var(--base)' }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('--ref')
    expect(output).toContain('var(--base)')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a custom property whose value uses a nested var() fallback', () => {
    const output = transform(
      `function Card(props) { return <div style={{ '--a': 'var(--b, var(--c, red))' }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('--a')
    expect(output).toContain('var(--b, var(--c, red))')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards custom properties declared inside a string style literal', () => {
    const output = transform(
      `function Card(props) { return <div style="--color:red;--gap:10px">{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('--color:red;--gap:10px')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a string style containing only a custom property', () => {
    const output = transform(
      `function Card(props) { return <div style="--primary:#333">{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('--primary:#333')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a custom property whose value is a signal accessor call', () => {
    const output = transform(
      `function Card(props) { return <div style={{ '--count': count() }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('--count')
    expect(output).toContain('count()')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a custom property whose value is a ternary', () => {
    const output = transform(
      `function Card(props) { return <div style={{ '--mode': dark ? 'dark' : 'light' }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('--mode')
    expect(output).toContain('dark')
    expect(output).toContain('light')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a custom property whose value is a template literal', () => {
    const output = transform(
      `function Card(props) { return <div style={{ '--w': \`size-\${n}\` }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('--w')
    expect(output).toMatch(/size-\$\{n\}/)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a custom property whose value is a member expression', () => {
    const output = transform(
      `function Card(props) { return <div style={{ '--m': theme.m }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('--m')
    expect(output).toContain('theme.m')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a custom property whose value is a non-style props member', () => {
    const output = transform(
      `function Card(props) { return <div style={{ '--z': props.z }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('--z')
    // props.z is not props.style, so forwarding is not skipped
    expect(output).toContain('props.z')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a custom property whose value is a function call', () => {
    const output = transform(
      `function Card(props) { return <div style={{ '--n': getNum() }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('--n')
    expect(output).toContain('getNum()')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a custom property whose value is numeric', () => {
    const output = transform(
      `function Card(props) { return <div style={{ '--w': 100 }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('--w')
    expect(output).toContain('100')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a custom property holding a hex color value', () => {
    const output = transform(
      `function Card(props) { return <div style={{ '--bg': '#ff0000' }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('--bg')
    expect(output).toContain('#ff0000')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a custom property holding an rgba color value', () => {
    const output = transform(
      `function Card(props) { return <div style={{ '--shadow': 'rgba(0,0,0,0.5)' }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('--shadow')
    expect(output).toContain('rgba(0,0,0,0.5)')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards multiple custom properties declared together', () => {
    const output = transform(
      `function Card(props) { return <div style={{ '--color': 'red', '--bg': 'blue', '--sz': '10px' }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('--color')
    expect(output).toContain('--bg')
    expect(output).toContain('--sz')
    expect(output).toContain('blue')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a custom property mixed with a regular CSS property', () => {
    const output = transform(
      `function Card(props) { return <div style={{ '--var': 'x', color: 'blue' }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('--var')
    expect(output).toContain('color')
    expect(output).toContain('blue')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a custom property with a boolean value', () => {
    const output = transform(
      `function Card(props) { return <div style={{ '--flag': true }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('--flag')
    expect(output).toContain('true')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a custom property with a null value', () => {
    const output = transform(
      `function Card(props) { return <div style={{ '--nil': null }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('--nil')
    expect(output).toContain('null')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a custom property with an array value', () => {
    const output = transform(
      `function Card(props) { return <div style={{ '--list': ['a', 'b'] }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('--list')
    expect(output).toMatch(/'a'/)
    expect(output).toMatch(/'b'/)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a custom property with a nested object value', () => {
    const output = transform(
      `function Card(props) { return <div style={{ '--obj': { a: 1 } }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('--obj')
    expect(output).toContain('a: 1')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a custom property alongside a spread element in the style object', () => {
    const output = transform(
      `function Card(props) { return <div style={{ ...theme, '--x': '1' }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('...theme')
    expect(output).toContain('--x')
    expect(output).toMatch(/'1'/)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a custom property whose value is a new expression', () => {
    const output = transform(
      `function Card(props) { return <div style={{ '--inst': new Theme() }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('--inst')
    expect(output).toContain('new Theme()')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a custom property whose value is a logical AND', () => {
    const output = transform(
      `function Card(props) { return <div style={{ '--c': cond && 'red' }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('--c')
    expect(output).toContain('cond')
    expect(output).toContain('red')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a custom property whose value is a logical OR', () => {
    const output = transform(
      `function Card(props) { return <div style={{ '--c': base || 'red' }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('--c')
    expect(output).toContain('base')
    expect(output).toContain('red')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a custom property whose value is an arrow returning a non-style props member', () => {
    const output = transform(
      `function Card(props) { return <div style={{ '--v': () => props.val }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('--v')
    // props.val is not props.style, so forwarding is not skipped
    expect(output).toContain('props.val')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a custom property key containing hyphens and numbers', () => {
    const output = transform(
      `function Card(props) { return <div style={{ '--color-2': '#fff' }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('--color-2')
    expect(output).toContain('#fff')
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a custom property together with class forwarding', () => {
    const output = transform(
      `function Card(props) { return <div class="card" style={{ '--gap': '10px' }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeStyle(')
    expect(output).toContain('props.style')
    expect(output).toContain('--gap')
    expect(output).toContain('10px')
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('"card"')
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

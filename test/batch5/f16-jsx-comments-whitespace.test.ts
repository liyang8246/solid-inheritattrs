import { describe, expect, it } from 'vitest'
import { transform } from '../blackbox/_helpers'

// The plugin operates on the AST, so JSX comments and formatting/whitespace
// variations must not change the transform outcome — Babel's parser handles
// them and they do not alter the attribute structure or root detection.
// These tests pin down that invariant and document how comments survive the
// round-trip through Babel's codegen.
describe('handles JSX comments, multi-line formatting, and whitespace variations', () => {
  it('forwards class with a JSX comment inside children', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{/* comment */}{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    // the JSX comment survives Babel codegen as an empty expression container
    expect(output).toContain('/* comment */')
  })

  it('forwards both class and style across multi-line attribute formatting', () => {
    const output = transform(`function Card(props) {
  return (
    <div
      class="c"
      style={{ color: 'red' }}
    >
      {props.children}
    </div>
  )
}`)
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toContain('mergeStyle')
    expect(output).toContain('props.style')
    expect(output).toContain('color')
    expect(output).toContain('red')
  })

  it('preserves leading/trailing whitespace inside a class string', () => {
    const output = transform(
      `function Card(props) { return <div class="  c  ">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    // the whitespace inside the string literal is preserved verbatim
    expect(output).toContain('"  c  "')
  })

  it('preserves a tab character inside a class string', () => {
    const output = transform(
      'function Card(props) { return <div class="a\tb">{props.children}</div> }',
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    // an actual tab survives between the two letters
    expect(output).toContain('a\tb')
  })

  it('preserves a newline character inside a class string', () => {
    const output = transform(
      'function Card(props) { return <div class="a\nb">{props.children}</div> }',
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    // an actual newline survives between the two letters
    expect(output).toContain('a\nb')
  })

  it('forwards class with an empty JSX expression in children', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    // empty expression container does not affect root detection and survives
    expect(output).toContain('{}')
  })

  it('forwards class with multiple JSX comments interleaved in children', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{/* a */}{/* b */}{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toContain('/* a */')
    expect(output).toContain('/* b */')
  })

  it('forwards both class and style with a block comment between attributes', () => {
    const output = transform(
      `function Card(props) { return <div class="c" /* inline */ style={{ color: 'red' }}>{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('mergeStyle')
    expect(output).toContain('props.style')
    // the inline block comment between attributes parses and survives codegen
    expect(output).toContain('/* inline */')
  })

  it('forwards the root element but not a nested element when comments are present', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{/* c */}<span>{/* c2 */}text</span></div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    // only the root <div> is transformed — exactly one mergeClass call
    const callCount = (output.match(/mergeClass\s*\(/g) ?? []).length
    expect(callCount).toBe(1)
    // the nested <span> is left untouched (no class/style forwarding applied)
    expect(output).toContain('<span>')
    expect(output).toContain('text')
  })

  it('forwards class when children are whitespace-only text', () => {
    const output = transform(
      `function Card(props) { return <div class="c">   </div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    // whitespace-only text children are preserved verbatim
    expect(output).toContain('>   </div>')
  })

  it('forwards class on a self-closing root with no children', () => {
    const output = transform(
      `function Card(props) { return <div class="c" /> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    // remains self-closing
    expect(output).toContain('/>')
  })

  it('forwards class to both branches of a multi-line ternary', () => {
    const output = transform(`function Card(props) {
  return props.cond
    ? <div class="a">A</div>
    : <div class="b">B</div>
}`)
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"a"')
    expect(output).toContain('"b"')
    // both branches forwarded → two mergeClass calls
    const callCount = (output.match(/mergeClass\s*\(/g) ?? []).length
    expect(callCount).toBe(2)
  })
})

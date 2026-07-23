import { describe, expect, it } from 'vitest'
import { transform } from './_helpers'

// When the props parameter is destructured, `props` is no longer a binding in
// the function body. The plugin injects `props.class` / `props.style` member
// accesses, so destructuring should make that injection unsafe — the plugin
// should SKIP rather than emit references to a non-existent `props` object.
// These tests encode that expectation; failures reveal the real behavior.
describe('destructured props parameter', () => {
  it('skips when class is destructured and renamed to cls', () => {
    const output = transform(
      `function Card({ children, class: cls }) { return <div class="card">{children}</div> }`,
    )
    // props is not a binding here; injecting props.class would be broken
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
  })

  it('skips when style is destructured out of props', () => {
    const output = transform(
      `function Card({ children, style }) { return <div style={{ color: 'red' }}>{children}</div> }`,
    )
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
  })

  it('skips when only a rest pattern captures the remaining props', () => {
    const output = transform(
      `function Card({ children, ...rest }) { return <div class="card">{children}</div> }`,
    )
    // rest.class exists, but there is no `props` identifier to reference
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
  })

  it('skips when both class and style are destructured alongside a rest pattern', () => {
    const output = transform(
      `function Card({ children, class: cls, style, ...rest }) { return <div class="card" style={{ color: 'red' }}>{children}</div> }`,
    )
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
  })

  it('skips when an arrow function destructures class into cls', () => {
    const output = transform(
      `const Card = ({ children, class: cls }) => <div class="card">{children}</div>`,
    )
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
  })

  it('skips when class is destructured with a default value', () => {
    const output = transform(
      `function Card({ class: cls = 'default', children }) { return <div class={cls}>{children}</div> }`,
    )
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
  })

  it('does not inject props.class when the destructured cls is already applied to root', () => {
    const output = transform(
      `function Card({ children, class: cls }) { return <div class={cls}>{children}</div> }`,
    )
    // user manually forwarded via cls; plugin must not inject props.class
    expect(output).not.toContain('props.class')
    // the manual forwarding identifier is preserved untouched
    expect(output).toContain('cls')
  })

  it('does not inject props.style when the destructured style is already applied to root', () => {
    const output = transform(
      `function Card({ children, style }) { return <div style={style}>{children}</div> }`,
    )
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
    // the user's own style={style} forwarding survives
    expect(output).toContain('style={style}')
  })

  it('does not inject props.class when class/style remain in rest (not destructured)', () => {
    const output = transform(
      `function Card({ children, ...rest }) { return <div class="card">{children}</div> }`,
    )
    // rest.class is available but the plugin emits props.class — unsafe here
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
    expect(output).not.toContain('mergeClass')
  })

  it('leaves the root element untouched when every prop is destructured and renamed', () => {
    const output = transform(
      `function Card({ children, class: cls, style: st }) { return <div class="card">{children}</div> }`,
    )
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
    expect(output).not.toContain('mergeClass')
  })

  it('does not inject mergeClass when props is destructured with no class/style binding', () => {
    const output = transform(
      `function Card({ children, id }) { return <div class="card">{children}</div> }`,
    )
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('mergeClass')
  })

  it('preserves the renamed destructuring binding through the transform', () => {
    const output = transform(
      `function Card({ children, class: cls }) { return <div class="card">{children}</div> }`,
    )
    // the `class: cls` rename in the parameter list is left intact
    expect(output).toContain('class: cls')
  })
})

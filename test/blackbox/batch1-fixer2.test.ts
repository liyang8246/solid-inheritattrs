import { describe, expect, it } from 'vitest'
import { transform } from './_helpers'

describe('solid-attr-forward — no class attribute on root element', () => {
  it('forwards props.class when root has only children and no attributes', () => {
    const output = transform(
      `function Card(props) { return <div>{props.children}</div> }`,
    )
    expect(output).toContain('props.class')
    expect(output).toContain('mergeClass')
  })

  it('forwards props.class when root has id and role but no class', () => {
    const output = transform(
      `function Region(props) { return <div id="main" role="region">{props.children}</div> }`,
    )
    expect(output).toContain('props.class')
    expect(output).toContain('mergeClass')
    // other attributes are preserved untouched
    expect(output).toContain('id="main"')
    expect(output).toContain('role="region"')
  })

  it('forwards props.class when root has style but no class', () => {
    const output = transform(
      `function Card(props) { return <div style={{ color: 'red' }}>{props.children}</div> }`,
    )
    // no class attribute → class forwarding is added
    expect(output).toContain('props.class')
    expect(output).toContain('mergeClass')
    // existing style is merged with props.style (both preserved)
    expect(output).toContain('props.style')
    expect(output).toContain('mergeStyle')
    expect(output).toContain('color')
    expect(output).toContain('red')
  })

  it('forwards props.class when root has an event handler but no class', () => {
    const output = transform(
      `function Button(props) { return <button onClick={props.onClick}>{props.children}</button> }`,
    )
    expect(output).toContain('props.class')
    expect(output).toContain('mergeClass')
    // event handler is preserved
    expect(output).toContain('onClick')
    expect(output).toContain('props.onClick')
  })

  it('forwards props.class for arrow function root without class', () => {
    const output = transform(
      `const Badge = (props) => <span>{props.children}</span>`,
    )
    expect(output).toContain('props.class')
    expect(output).toContain('mergeClass')
    expect(output).toContain('<span')
  })

  it('forwards props.class when root has data attributes but no class', () => {
    const output = transform(
      `function Card(props) { return <div data-testid="card">{props.children}</div> }`,
    )
    expect(output).toContain('props.class')
    expect(output).toContain('mergeClass')
    expect(output).toContain('data-testid="card"')
  })

  it('forwards props.class for self-closing root with no attributes', () => {
    const output = transform(
      `function Field(props) { return <input /> }`,
    )
    expect(output).toContain('props.class')
    expect(output).toContain('mergeClass')
  })

  it('forwards props.class for logical expression root without class', () => {
    const output = transform(
      `function Card(props) { return props.cond && <div>{props.children}</div> }`,
    )
    expect(output).toContain('props.class')
    expect(output).toContain('mergeClass')
  })

  it('props.class appears in output even though no original class existed', () => {
    const output = transform(
      `function Card(props) { return <div id="x" aria-label="card">{props.children}</div> }`,
    )
    // explicitly: the forwarded reference must be present despite no class attr
    expect(output).toMatch(/props\.class/)
    expect(output).toContain('mergeClass')
    // original attributes remain
    expect(output).toContain('id="x"')
    expect(output).toContain('aria-label="card"')
  })

  it('forwards props.class to both branches of a ternary when neither has class', () => {
    const output = transform(
      `function Card(props) { return props.cond ? <div>A</div> : <span>B</span> }`,
    )
    expect(output).toContain('props.class')
    expect(output).toContain('mergeClass')
    // two root elements → two mergeClass calls
    const callCount = (output.match(/mergeClass\s*\(/g) ?? []).length
    expect(callCount).toBe(2)
  })
})

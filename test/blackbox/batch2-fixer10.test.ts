import { describe, expect, it } from 'vitest'
import { transform } from './_helpers'

// These tests probe whether the plugin detects the props parameter by its
// actual declared name (correct) or hardcodes the literal identifier "props"
// (bug). For each non-standard parameter name we assert that the forwarded
// class member access uses that exact name, e.g. `p.class` for `function Card(p)`.

describe('non-standard props parameter names', () => {
  it('forwards class using a single-letter param name "p"', () => {
    const output = transform(
      `function Card(p) { return <div class="card">{p.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('"card"')
    expect(output).toContain('p.class')
  })

  it('forwards class using a full-word param name "properties"', () => {
    const output = transform(
      `function Card(properties) { return <div class="card">{properties.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('"card"')
    expect(output).toContain('properties.class')
  })

  it('forwards class using a camelCase param name "componentProps"', () => {
    const output = transform(
      `function Card(componentProps) { return <div class="card">{componentProps.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('"card"')
    expect(output).toContain('componentProps.class')
  })

  it('forwards class using a camelCase param name "myProps"', () => {
    const output = transform(
      `function Card(myProps) { return <div class="card">{myProps.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('"card"')
    expect(output).toContain('myProps.class')
  })

  it('forwards class even when the param is "_" and unused in the body', () => {
    const output = transform(
      `function Card(_) { return <div class="card">static</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('"card"')
    expect(output).toContain('_.class')
  })

  it('forwards class using a param name "data"', () => {
    const output = transform(
      `function Card(data) { return <div class="card">{data.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('"card"')
    expect(output).toContain('data.class')
  })

  it('forwards class using a param name "config"', () => {
    const output = transform(
      `function Card(config) { return <div class="card">{config.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('"card"')
    expect(output).toContain('config.class')
  })

  it('forwards class using a param name "args"', () => {
    const output = transform(
      `function Card(args) { return <div class="card">{args.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('"card"')
    expect(output).toContain('args.class')
  })

  it('forwards class using a dollar-prefixed param name "$props"', () => {
    const output = transform(
      `function Card($props) { return <div class="card">{$props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('"card"')
    // Must reference the actual $props binding, not a hardcoded "props".
    expect(output).toContain('$props.class')
  })

  it('forwards class using an uppercase param name "PROP"', () => {
    const output = transform(
      `function Card(PROP) { return <div class="card">{PROP.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('"card"')
    expect(output).toContain('PROP.class')
  })
})

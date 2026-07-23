import { transformSync } from '@babel/core'
import { describe, expect, it } from 'vitest'
import solidAttrForwardBabelPlugin from '../src/babel-plugin'

function transform(code: string): string {
  const result = transformSync(code, {
    plugins: [[solidAttrForwardBabelPlugin as any, {}]],
    parserOpts: {
      plugins: ['jsx', 'typescript'],
    },
    filename: 'test.tsx',
    babelrc: false,
    configFile: false,
  })
  return result?.code ?? ''
}

describe('solid-attr-forward babel plugin', () => {
  it('wraps existing class with mergeClass', () => {
    const output = transform(
      `function Card(props) { return <div class="card">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('"card"')
    expect(output).toContain('props.class')
  })

  it('adds class attribute when missing', () => {
    const output = transform(
      `function Card(props) { return <div>{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
  })

  it('wraps existing style with mergeStyle', () => {
    const output = transform(
      `function Card(props) { return <div style={{ color: 'red' }}>{props.children}</div> }`,
    )
    expect(output).toContain('mergeStyle')
    expect(output).toContain('props.style')
  })

  it('skips components without props parameter', () => {
    const output = transform(`function Logo() { return <svg /> }`)
    expect(output).not.toContain('mergeClass')
    expect(output).not.toContain('mergeStyle')
  })

  it('skips when class already references props.class', () => {
    const output = transform(
      `function Card(props) { return <div class={\`card \${props.class ?? ''}\`}>{props.children}</div> }`,
    )
    // Original class expression preserved (not wrapped in mergeClass call)
    expect(output).toContain('${props.class')
    expect(output).not.toMatch(/mergeClass\s*\(/)
  })

  it('injects runtime import', () => {
    const output = transform(
      `function Card(props) { return <div class="card">{props.children}</div> }`,
    )
    expect(output).toContain('import')
    expect(output).toContain('@liyang8246/solid-attr-forward/runtime')
    expect(output).toContain('mergeClass')
  })

  it('handles arrow functions with expression body', () => {
    const output = transform(
      `const Card = (props) => <div class="card">{props.children}</div>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
  })

  it('handles ternary return', () => {
    const output = transform(
      `function Card(props) { return props.cond ? <div class="a">A</div> : <div class="b">B</div> }`,
    )
    expect(output).toContain('mergeClass')
    // Both branches should have a mergeClass call (excludes import line)
    const callCount = (output.match(/mergeClass\s*\(/g) ?? []).length
    expect(callCount).toBe(2)
  })

  it('does not inject import when no components are transformed', () => {
    const output = transform(`const x = 42`)
    expect(output).not.toContain('@liyang8246/solid-attr-forward')
  })

  it('skips elements with spread attributes', () => {
    const output = transform(
      `function Card(props) { return <div {...props} class="card">{props.children}</div> }`,
    )
    expect(output).not.toContain('mergeClass')
  })
})

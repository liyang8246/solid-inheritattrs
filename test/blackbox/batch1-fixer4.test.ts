/* eslint-disable no-template-curly-in-string -- assertions intentionally match literal ${...} substrings in transformed code */
import { describe, expect, it } from 'vitest'
import { transform } from './_helpers'

describe('class forwarding - template literal class values', () => {
  it('preserves a simple single-interpolation template literal and forwards props.class', () => {
    const output = transform(
      `function Card(props) { return <div class={\`base \${variant}\`}>{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    // template literal structure preserved: static quasi + interpolation
    expect(output).toContain('base ')
    expect(output).toContain('${variant}')
  })

  it('preserves a template literal with multiple interpolations', () => {
    const output = transform(
      `function Button(props) { return <button class={\`btn \${variant} \${size}\`}>{props.children}</button> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('btn ')
    expect(output).toContain('${variant}')
    expect(output).toContain('${size}')
  })

  it('preserves a conditional expression nested inside the template', () => {
    const output = transform(
      `function Card(props) { return <div class={\`card \${isActive ? 'active' : ''}\`}>{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('card ')
    expect(output).toContain('isActive')
    expect(output).toMatch(/'active'/)
  })

  it('preserves a template literal that interpolates a different props member (props.theme)', () => {
    const output = transform(
      `function Box(props) { return <div class={\`theme-\${props.theme}\`}>{props.children}</div> }`,
    )
    // props.theme is NOT props.class, so forwarding still happens
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    // original template content preserved (including the props.theme access)
    expect(output).toContain('theme-')
    expect(output).toContain('props.theme')
  })

  it('preserves a template literal that interpolates a function call', () => {
    const output = transform(
      `function Tag(props) { return <span class={\`color-\${getColor()}\`}>{props.children}</span> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('color-')
    expect(output).toContain('getColor()')
  })

  it('preserves a nested template literal inside an interpolation', () => {
    const output = transform(
      `function Wrap(props) { return <div class={\`outer \${\`inner \${x}\`}\`}>{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('outer ')
    expect(output).toContain('inner ')
    expect(output).toContain('${x}')
  })

  it('preserves a template literal class on an arrow-function component', () => {
    const output = transform(
      `const Card = (props) => <div class={\`base \${variant}\`}>{props.children}</div>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('base ')
    expect(output).toContain('${variant}')
  })

  it('forwards props.class onto template-literal classes in both ternary branches', () => {
    const output = transform(
      `function Card(props) { return props.cond ? <div class={\`a \${x}\`}>A</div> : <div class={\`b \${y}\`}>B</div> }`,
    )
    expect(output).toContain('mergeClass')
    // both branches should be wrapped
    const callCount = (output.match(/mergeClass\s*\(/g) ?? []).length
    expect(callCount).toBe(2)
    expect(output).toContain('${x}')
    expect(output).toContain('${y}')
  })
})

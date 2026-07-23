import { describe, expect, it } from 'vitest'
import { transform } from './_helpers'

describe('class forwarding with dynamic expressions on root element', () => {
  it('preserves a variable reference and incorporates props.class', () => {
    const output = transform(`function Card(props) { return <div class={variant}>{props.children}</div> }`)
    expect(output).toContain('variant')
    expect(output).toContain('props.class')
  })

  it('preserves a function call and incorporates props.class', () => {
    const output = transform(`function Card(props) { return <div class={getClass()}>{props.children}</div> }`)
    expect(output).toContain('getClass()')
    expect(output).toContain('props.class')
  })

  it('preserves a ternary expression and incorporates props.class', () => {
    const output = transform(`function Card(props) { return <div class={isActive ? 'active' : 'inactive'}>{props.children}</div> }`)
    expect(output).toContain('isActive')
    expect(output).toContain('active')
    expect(output).toContain('inactive')
    expect(output).toContain('props.class')
  })

  it('preserves a logical AND expression and incorporates props.class', () => {
    const output = transform(`function Card(props) { return <div class={isActive && 'active'}>{props.children}</div> }`)
    expect(output).toContain('isActive')
    expect(output).toContain('active')
    expect(output).toContain('props.class')
  })

  it('preserves property access on props.theme and incorporates props.class', () => {
    const output = transform(`function Card(props) { return <div class={props.theme}>{props.children}</div> }`)
    expect(output).toContain('props.theme')
    expect(output).toContain('props.class')
  })

  it('preserves a method call on props and incorporates props.class', () => {
    const output = transform(`function Card(props) { return <div class={props.getClassName()}>{props.children}</div> }`)
    expect(output).toContain('props.getClassName()')
    expect(output).toContain('props.class')
  })

  it('preserves a complex nested expression and incorporates props.class', () => {
    const output = transform(`function Card(props) { return <div class={base + ' ' + (isActive ? 'on' : 'off')}>{props.children}</div> }`)
    expect(output).toContain('base')
    expect(output).toContain('isActive')
    expect(output).toContain('props.class')
  })

  it('preserves a dynamic class on an arrow function component and incorporates props.class', () => {
    const output = transform(`const Card = (props) => <div class={variant}>{props.children}</div>`)
    expect(output).toContain('variant')
    expect(output).toContain('props.class')
  })
})

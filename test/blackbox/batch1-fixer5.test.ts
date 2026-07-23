import { describe, expect, it } from 'vitest'
import { transform } from './_helpers'

describe('batch1-fixer5: both class and style on the same root element', () => {
  it('forwards props.class and props.style when root has string class + object style', () => {
    const output = transform(`function Card(props) { return <div class="card" style={{ color: 'red' }}>{props.children}</div> }`)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('card')
    expect(output).toContain('red')
  })

  it('forwards props.class and props.style when root has string class + string style', () => {
    const output = transform(`function Card(props) { return <div class="card" style="color: red">{props.children}</div> }`)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('card')
    expect(output).toContain('color: red')
  })

  it('forwards props.class and props.style when root has dynamic class + object style', () => {
    const output = transform(`function Card(props) { return <div class={variant} style={{ padding: '8px' }}>{props.children}</div> }`)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('variant')
    expect(output).toContain('padding')
  })

  it('forwards props.class and props.style when root has template class + dynamic style (arrow)', () => {
    const output = transform(`const Card = (props) => <div class={\`base \${x}\`} style={themeStyle}>{props.children}</div>`)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('base')
    expect(output).toContain('themeStyle')
  })

  it('adds both props.class and props.style when root has neither attribute', () => {
    const output = transform(`function Card(props) { return <div>{props.children}</div> }`)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
  })

  it('forwards both props.class and props.style when only class is present and style is missing', () => {
    const output = transform(`function Card(props) { return <div class="card">{props.children}</div> }`)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('card')
  })

  it('forwards both props.class and props.style when only style is present and class is missing', () => {
    const output = transform(`function Card(props) { return <div style={{ color: 'red' }}>{props.children}</div> }`)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('red')
  })

  it('ensures both props.class and props.style appear together in output for arrow component with both attrs', () => {
    const output = transform(`const Card = (props) => <div class="card" style="color: red">{props.children}</div>`)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('card')
    expect(output).toContain('color: red')
    expect(output.indexOf('props.class')).toBeGreaterThan(-1)
    expect(output.indexOf('props.style')).toBeGreaterThan(-1)
  })
})

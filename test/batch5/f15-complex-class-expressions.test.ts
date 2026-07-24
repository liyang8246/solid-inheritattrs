/* eslint-disable no-template-curly-in-string -- assertions intentionally match literal ${...} substrings in transformed code */
import { describe, expect, it } from 'vitest'
import { transform } from '../blackbox/_helpers'

describe('complex class expressions are preserved and forwarded', () => {
  it('preserves a tagged template literal and forwards props.class', () => {
    const output = transform(
      `function Card(props) { return <div class={css\`base \${variant}\`}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    // tagged template structure: tag function + first quasi + interpolation
    expect(output).toMatch(/css`/)
    expect(output).toContain('base ')
    expect(output).toContain('${variant}')
  })

  it('preserves a sequence expression and forwards props.class', () => {
    const output = transform(
      `function Card(props) { return <div class={(cond, 'active')}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('cond')
    expect(output).toContain('\'active\'')
  })

  it('preserves a new expression and forwards props.class', () => {
    const output = transform(
      `function Card(props) { return <div class={new ClassName()}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('new ClassName()')
  })

  it('preserves a binary expression and forwards props.class', () => {
    const output = transform(
      `function Card(props) { return <div class={'base' + '-' + variant}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('\'base\'')
    expect(output).toContain('\'-\'')
    expect(output).toContain('variant')
  })

  it('preserves a nested ternary (conditional chain) and forwards props.class', () => {
    const output = transform(
      `function Card(props) { return <div class={a ? b ? 'x' : 'y' : 'z'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('\'x\'')
    expect(output).toContain('\'y\'')
    expect(output).toContain('\'z\'')
  })

  it('preserves a logical chain (a && b && "active") and forwards props.class', () => {
    const output = transform(
      `function Card(props) { return <div class={a && b && 'active'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('a && b')
    expect(output).toContain('\'active\'')
  })

  it('preserves an assignment expression inside a sequence and forwards props.class', () => {
    const output = transform(
      `function Card(props) { return <div class={(x = 'a', x)}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('x = \'a\'')
  })

  it('preserves an object spread expression and forwards props.class', () => {
    const output = transform(
      `function Card(props) { return <div class={{ ...base, extra: true }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('...base')
    expect(output).toContain('extra')
    expect(output).toContain('true')
  })

  it('preserves a call expression and forwards props.class', () => {
    const output = transform(
      `function Card(props) { return <div class={getClass()}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('getClass()')
  })

  it('preserves a member chain (props.theme.color, not props.class) and forwards props.class', () => {
    // props.theme.color is NOT a props.class access, so the plugin still forwards
    const output = transform(
      `function Card(props) { return <div class={props.theme.color}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('props.theme.color')
  })

  it('preserves a template literal with multiple interpolations and forwards props.class', () => {
    const output = transform(
      `function Card(props) { return <div class={\`base \${variant} \${size}\`}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('base ')
    expect(output).toContain('${variant}')
    expect(output).toContain('${size}')
  })

  it('preserves an array .map().join() chain and forwards props.class', () => {
    const output = transform(
      `function Card(props) { return <div class={props.classes.map(c => c).join(' ')}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('props.classes.map')
    expect(output).toContain('.join(\' \')')
  })

  it('preserves an instantiated object method (new CSS().toString()) and forwards props.class', () => {
    const output = transform(
      `function Card(props) { return <div class={new CSS().toString()}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('new CSS()')
    expect(output).toContain('.toString()')
  })
})

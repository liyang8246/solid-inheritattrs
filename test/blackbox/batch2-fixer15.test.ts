import { describe, expect, it } from 'vitest'
import { transform } from './_helpers'

describe('typeScript generics and type annotations', () => {
  it('forwards props.class with a named type annotation on props', () => {
    const output = transform(
      `function Card(props: CardProps) { return <div class="card">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"card"')
    // type annotation survives parsing but does not block the transform
    expect(output).toContain('CardProps')
  })

  it('forwards props.class with a generic type parameter', () => {
    const output = transform(
      `function Card<T>(props: Props<T>) { return <div class="card">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"card"')
  })

  it('forwards props.class with a bounded generic type parameter', () => {
    const output = transform(
      `function Card<T extends Record<string, unknown>>(props: Props<T>) { return <div class="card">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"card"')
  })

  it('forwards props.class on an arrow function with an inline object type', () => {
    const output = transform(
      `const Card = (props: { children: any }) => <div class="card">{props.children}</div>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"card"')
  })

  it('forwards props.class when the inline type itself mentions class/style', () => {
    const output = transform(
      `function Card(props: { class?: string; style?: object }) { return <div class="base">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"base"')
  })

  it('forwards props.class with multiple generic type parameters', () => {
    const output = transform(
      `function Card<T, U>(props: Props<T, U>) { return <div class="card">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"card"')
  })

  it('forwards props.class with an intersection type annotation', () => {
    const output = transform(
      `function Card(props: Props & { extra: string }) { return <div class="card">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"card"')
  })

  it('forwards props.class on a typed const assignment with an untyped props param', () => {
    const output = transform(
      `const Card: React.FC<Props> = (props) => <div class="card">{props.children}</div>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"card"')
  })

  it('forwards props.class with a Readonly<T> wrapper type annotation', () => {
    const output = transform(
      `function Card(props: Readonly<Props>) { return <div class="card">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"card"')
  })

  it('forwards props.class with a default parameter value alongside a type', () => {
    const output = transform(
      `function Card(props: Props = { children: null }) { return <div class="card">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"card"')
  })
})

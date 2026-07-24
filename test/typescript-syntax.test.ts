import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, transform } from './_helpers'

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

// TypeScript syntax in component definitions. The transform runs with
// `parserOpts: { plugins: ['jsx', 'typescript'] }`, so all TS syntax parses.
// Type annotations on the props parameter are kept on the Identifier node
// (the plugin only inspects `params[0]` shape — Identifier vs AssignmentPattern),
// so a typed `props` param is still detected and forwarded. These tests pin
// that TS-only constructs (generics, intersections, unions, enums, `as const`,
// `satisfies`, type imports, non-null / optional chaining) do not block
// forwarding, and that the runtime import is still injected.

describe('typescript syntax in component definitions', () => {
  it('forwards with a named inline object type on props', () => {
    const output = transform(
      `function Card(props: { title: string }) { return <div class="c">{props.title}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
  })

  it('forwards with a named interface type reference on props', () => {
    const output = transform(
      `function Card(props: CardProps) { return <div class="c">{props.title}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.class')
  })

  it('forwards with a generic type parameter on the function', () => {
    const output = transform(
      `function Card<T>(props: T) { return <div class="c">{props.title}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.class')
  })

  it('forwards with a bounded generic type parameter', () => {
    const output = transform(
      `function Card<T extends { title: string }>(props: T) { return <div class="c">{props.title}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.class')
  })

  it('forwards with an inline type containing optional class/style members', () => {
    const output = transform(
      `function Card(props: { class?: string; style?: string }) { return <div class="c">{props.title}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
  })

  it('forwards for an arrow function with a typed props parameter', () => {
    const output = transform(
      `const Card = (props: { x: number }) => <div class="c">{props.x}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.class')
  })

  it('forwards for a generic arrow function (<T,> disambiguation)', () => {
    const output = transform(
      `const Card = <T,>(props: T) => <div class="c">{props.x}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.class')
  })

  it('skips class but forwards style when the class value is already props.class', () => {
    const output = transform(
      `function Card(props: { class: string }) { return <div class={props.class}>{props.children}</div> }`,
    )
    // class already references props.class -> skipped, style still injected
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.style')
    expect(output).not.toContain('mergeClass(')
  })

  it('forwards with a Partial<> utility type on props', () => {
    const output = transform(
      `function Card(props: Partial<CardProps>) { return <div class="c">{props.title}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.class')
  })

  it('forwards with a Record<> utility type on props', () => {
    const output = transform(
      `function Card(props: Record<string, unknown>) { return <div class="c">{props.x}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.class')
  })

  it('forwards with an intersection type on props', () => {
    const output = transform(
      `function Card(props: A & B) { return <div class="c">{props.x}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.class')
  })

  it('forwards with a union type on props', () => {
    const output = transform(
      `function Card(props: A | B) { return <div class="c">{props.x}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.class')
  })

  it('forwards with a Readonly<> utility type on props', () => {
    const output = transform(
      `function Card(props: Readonly<{ title: string }>) { return <div class="c">{props.title}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.class')
  })

  it('forwards when the body uses a type assertion (as string)', () => {
    const output = transform(
      `function Card(props) { const x = props.val as string; return <div class="c">{x}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.class')
  })

  it('forwards when the body uses a non-null assertion (props.val!)', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{props.val!}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.class')
  })

  it('forwards when the body uses optional chaining (props.data?.name)', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{props.data?.name}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.class')
  })

  it('forwards when the body references an enum member', () => {
    const output = transform(
      `enum Size { S, M, L } function Card(props) { return <div class="c">{Size[props.size]}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.class')
  })

  it('forwards and preserves a type-only import statement', () => {
    const output = transform(
      `import type { CardProps } from './types'\nfunction Card(props: CardProps) { return <div class="c">{props.title}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    // the user's type-only import survives (syntax-only plugin does not strip it)
    expect(output).toContain(`import type { CardProps } from './types'`)
    // the injected runtime import is also present
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
  })

  it('forwards when the body uses `as const`', () => {
    const output = transform(
      `function Card(props) { const cls = 'card' as const; return <div class={cls}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    // the local identifier `cls` is merged with props.class (not treated as already-forwarded)
    expect(output).toContain('cls')
  })

  it('forwards when the body uses `satisfies`', () => {
    const output = transform(
      `function Card(props) { const s = { color: 'red' } satisfies Style; return <div class="c" style={s}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
  })
})

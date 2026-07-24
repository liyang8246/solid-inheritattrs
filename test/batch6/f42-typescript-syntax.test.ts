import { describe, expect, it } from 'vitest'
import { transform } from '../blackbox/_helpers'

function countMergeClassCalls(output: string): number {
  return (output.match(/mergeClass\s*\(/g) ?? []).length
}

function countMergeStyleCalls(output: string): number {
  return (output.match(/mergeStyle\s*\(/g) ?? []).length
}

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
    expect(output).toContain('@liyang8246/solid-attr-forward/runtime')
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

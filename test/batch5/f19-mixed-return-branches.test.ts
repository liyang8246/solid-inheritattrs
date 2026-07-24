import { describe, expect, it } from 'vitest'
import { transform } from '../blackbox/_helpers'

/**
 * Mixed return branches: ternary / logical expressions where some branches are
 * JSX and some are non-JSX (call, string, number, null, undefined, boolean,
 * identifier, ...).
 *
 * Observed behaviour (blackbox): `collectJSXFromNode` only collects from
 * branches that resolve to a JSXElement / JSXFragment. Any branch that is a
 * CallExpression, StringLiteral, NumericLiteral, NullLiteral, Identifier,
 * BooleanLiteral, etc. is silently ignored — no root collected from it. For a
 * ternary `cond ? <div/> : expr`, if `expr` is non-JSX, only the `<div/>`
 * branch is forwarded. For a logical expression `left OP right`, only `right`
 * is inspected; if `right` is non-JSX, nothing is collected.
 *
 * When at least one root DOM element is collected, the runtime import is
 * injected and each collected element yields exactly one `_mergeClass(` and
 * one `_mergeStyle(` call. When zero roots are collected, no runtime import
 * is injected and `props.class` / `props.style` never appear.
 */
function countMergeClassCalls(output: string): number {
  return (output.match(/_mergeClass\s*\(/g) ?? []).length
}

const RUNTIME = '@liyang8246/solid-attr-forward/runtime'

describe('mixed return branches — ternary with one JSX + one non-JSX branch', () => {
  it('ternary: JSX consequent + call-expression alternate forwards only the JSX branch', () => {
    const output = transform(
      `function Card(props) { return props.cond ? <div class="a"/> : renderFallback() }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass("a"')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
    // The call-expression branch is left untouched
    expect(output).toContain('renderFallback()')
  })

  it('ternary: JSX consequent + string-literal alternate forwards only the JSX branch', () => {
    const output = transform(
      `function Card(props) { return props.cond ? <div class="a"/> : 'loading' }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass("a"')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
    expect(output).toContain('\'loading\'')
  })

  it('ternary: JSX consequent + number alternate forwards only the JSX branch', () => {
    const output = transform(
      `function Card(props) { return props.cond ? <div class="a"/> : 0 }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass("a"')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('ternary: JSX consequent + null alternate forwards only the JSX branch', () => {
    const output = transform(
      `function Card(props) { return props.cond ? <div class="a"/> : null }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass("a"')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('ternary: JSX consequent + undefined alternate forwards only the JSX branch', () => {
    const output = transform(
      `function Card(props) { return props.cond ? <div class="a"/> : undefined }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass("a"')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('ternary: JSX consequent + boolean alternate forwards only the JSX branch', () => {
    const output = transform(
      `function Card(props) { return props.cond ? <div class="a"/> : true }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass("a"')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('ternary: identifier consequent + JSX alternate forwards only the JSX branch', () => {
    // The `el` identifier branch is ignored; only the alternate <div/> is
    // collected. The JSX living in the const assignment is never a return
    // statement, so it is also untouched.
    const output = transform(
      `function Card(props) { const el = <div class="a"/>; return props.cond ? el : <div class="b"/> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass("b"')
    expect(output).not.toContain('_mergeClass("a"')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
    // The assignment JSX keeps its plain class attribute
    expect(output).toContain('class="a"')
    expect(output).not.toContain('class="b"')
  })
})

describe('mixed return branches — logical expressions', () => {
  it('logical AND with JSX right: forwards the JSX element', () => {
    const output = transform(
      `function Card(props) { return props.cond && <div class="a"/> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass("a"')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('logical AND with non-JSX (string) right: forwards nothing', () => {
    const output = transform(
      `function Card(props) { return props.cond && 'yes' }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(output).not.toContain('props.class')
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('\'yes\'')
  })

  it('logical OR with JSX right: forwards the JSX element', () => {
    const output = transform(
      `function Card(props) { return props.fallback || <div class="a"/> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass("a"')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('nullish coalescing with JSX right: forwards the JSX element', () => {
    const output = transform(
      `function Card(props) { return props.val ?? <div class="a"/> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass("a"')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('logical chain ending in non-JSX (string): forwards nothing', () => {
    const output = transform(
      `function Card(props) { return props.a && props.b && 'done' }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(output).not.toContain('props.class')
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('\'done\'')
  })
})

describe('mixed return branches — both branches non-JSX', () => {
  it('ternary with two string branches: forwards nothing, no runtime import', () => {
    const output = transform(
      `function Card(props) { return props.cond ? 'a' : 'b' }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('\'a\'')
    expect(output).toContain('\'b\'')
  })
})

describe('mixed return branches — nested ternary with mixed branches', () => {
  it('nested ternary: two JSX branches + string fallback forwards both JSX branches', () => {
    const output = transform(
      `function Card(props) { return props.a ? <div class="x"/> : props.b ? <div class="y"/> : 'none' }`,
    )
    // Both <div/> branches collected; the 'none' string ignored
    expect(countMergeClassCalls(output)).toBe(2)
    expect(output).toContain('_mergeClass("x"')
    expect(output).toContain('_mergeClass("y"')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
    expect(output).toContain('\'none\'')
    expect(output).not.toContain('class="x"')
    expect(output).not.toContain('class="y"')
  })
})

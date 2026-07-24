import { describe, expect, it } from 'vitest'
import { transform } from '../blackbox/_helpers'

/**
 * Deeply nested ternary (ConditionalExpression) and logical expression
 * (LogicalExpression) chains in return statements.
 *
 * Observed behaviour (blackbox): `collectJSXFromNode` recurses into both
 * branches of a ConditionalExpression and the right operand of a
 * LogicalExpression (any operator: &&, ||, ??). Each DOM element reached is
 * forwarded independently. Non-JSX branches (null, string, call expr, ...)
 * are silently ignored. A Fragment branch on a top-level component throws.
 */
function countMergeClassCalls(output: string): number {
  return (output.match(/_mergeClass\s*\(/g) ?? []).length
}

function countMergeStyleCalls(output: string): number {
  return (output.match(/_mergeStyle\s*\(/g) ?? []).length
}

const RUNTIME = '@liyang8246/solid-attr-forward/runtime'

describe('deeply nested ternary chains — branch counting', () => {
  it('2-level ternary (3 branches) forwards all 3 DOM roots', () => {
    const output = transform(
      `function Card(props) { return props.a ? <div class="b1"/> : props.b ? <div class="b2"/> : <div class="b3"/> }`,
    )
    expect(countMergeClassCalls(output)).toBe(3)
    expect(output).toContain('_mergeClass("b1"')
    expect(output).toContain('_mergeClass("b2"')
    expect(output).toContain('_mergeClass("b3"')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('3-level ternary (4 branches) forwards all 4 DOM roots', () => {
    const output = transform(
      `function Card(props) { return props.a ? <div class="b1"/> : props.b ? <div class="b2"/> : props.c ? <div class="b3"/> : <div class="b4"/> }`,
    )
    expect(countMergeClassCalls(output)).toBe(4)
    expect(output).toContain('_mergeClass("b1"')
    expect(output).toContain('_mergeClass("b2"')
    expect(output).toContain('_mergeClass("b3"')
    expect(output).toContain('_mergeClass("b4"')
    expect(output).toContain(RUNTIME)
  })

  it('4-level ternary (5 branches) forwards all 5 DOM roots', () => {
    const output = transform(
      `function Card(props) { return props.a ? <div class="b1"/> : props.b ? <div class="b2"/> : props.c ? <div class="b3"/> : props.d ? <div class="b4"/> : <div class="b5"/> }`,
    )
    expect(countMergeClassCalls(output)).toBe(5)
    expect(output).toContain('_mergeClass("b1"')
    expect(output).toContain('_mergeClass("b2"')
    expect(output).toContain('_mergeClass("b3"')
    expect(output).toContain('_mergeClass("b4"')
    expect(output).toContain('_mergeClass("b5"')
    expect(output).toContain(RUNTIME)
  })

  it('5-level ternary (6 branches) forwards all 6 DOM roots', () => {
    const output = transform(
      `function Card(props) { return props.a ? <div class="b1"/> : props.b ? <div class="b2"/> : props.c ? <div class="b3"/> : props.d ? <div class="b4"/> : props.e ? <div class="b5"/> : <div class="b6"/> }`,
    )
    expect(countMergeClassCalls(output)).toBe(6)
    expect(output).toContain('_mergeClass("b1"')
    expect(output).toContain('_mergeClass("b2"')
    expect(output).toContain('_mergeClass("b3"')
    expect(output).toContain('_mergeClass("b4"')
    expect(output).toContain('_mergeClass("b5"')
    expect(output).toContain('_mergeClass("b6"')
    expect(output).toContain(RUNTIME)
  })

  it('nested ternary in consequent only forwards all 3 DOM roots', () => {
    const output = transform(
      `function Card(props) { return props.a ? (props.b ? <div class="x"/> : <div class="y"/>) : <div class="z"/> }`,
    )
    expect(countMergeClassCalls(output)).toBe(3)
    expect(output).toContain('_mergeClass("x"')
    expect(output).toContain('_mergeClass("y"')
    expect(output).toContain('_mergeClass("z"')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('nested ternary in alternate only forwards all 3 DOM roots', () => {
    const output = transform(
      `function Card(props) { return props.a ? <div class="x"/> : (props.b ? <div class="y"/> : <div class="z"/>) }`,
    )
    expect(countMergeClassCalls(output)).toBe(3)
    expect(output).toContain('_mergeClass("x"')
    expect(output).toContain('_mergeClass("y"')
    expect(output).toContain('_mergeClass("z"')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })
})

describe('logical expression chains', () => {
  it('chain of logical AND ending in JSX forwards the single DOM root', () => {
    const output = transform(
      `function Card(props) { return props.a && props.b && props.c && <div class="d"/> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass("d"')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('chain of logical OR ending in JSX forwards the single DOM root', () => {
    const output = transform(
      `function Card(props) { return props.a || props.b || props.c || <div class="d"/> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass("d"')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('nullish coalescing chain ending in JSX forwards the single DOM root', () => {
    const output = transform(
      `function Card(props) { return props.a ?? props.b ?? <div class="c"/> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })
})

describe('mixed ternary + logical chains', () => {
  it('ternary consequent + logical AND alternate forwards both DOM roots', () => {
    const output = transform(
      `function Card(props) { return props.a ? <div class="x"/> : props.b && <div class="y"/> }`,
    )
    expect(countMergeClassCalls(output)).toBe(2)
    expect(output).toContain('_mergeClass("x"')
    expect(output).toContain('_mergeClass("y"')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('logical AND wrapping a ternary forwards both DOM roots', () => {
    const output = transform(
      `function Card(props) { return props.a && (props.b ? <div class="x"/> : <div class="y"/>) }`,
    )
    expect(countMergeClassCalls(output)).toBe(2)
    expect(output).toContain('_mergeClass("x"')
    expect(output).toContain('_mergeClass("y"')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('logical AND chain with ternary at the end forwards both DOM roots', () => {
    const output = transform(
      `function Card(props) { return props.a && props.b && (props.c ? <div class="x"/> : <div class="y"/>) }`,
    )
    expect(countMergeClassCalls(output)).toBe(2)
    expect(output).toContain('_mergeClass("x"')
    expect(output).toContain('_mergeClass("y"')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })
})

describe('ternary with non-JSX branches', () => {
  it('ternary with null alternate forwards only the JSX branch', () => {
    const output = transform(
      `function Card(props) { return props.a ? <div class="x"/> : null }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass("x"')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
    expect(output).toContain('null')
  })

  it('ternary with string alternate forwards only the JSX branch', () => {
    const output = transform(
      `function Card(props) { return props.a ? <div class="x"/> : 'none' }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass("x"')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
    expect(output).toContain('\'none\'')
  })

  it('ternary with call-expression alternate forwards only the JSX branch', () => {
    const output = transform(
      `function Card(props) { return props.a ? <div class="x"/> : fn() }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass("x"')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
    expect(output).toContain('fn()')
  })

  it('deep ternary with one null branch forwards both DOM roots', () => {
    const output = transform(
      `function Card(props) { return props.a ? <div class="x"/> : props.b ? <div class="y"/> : null }`,
    )
    expect(countMergeClassCalls(output)).toBe(2)
    expect(output).toContain('_mergeClass("x"')
    expect(output).toContain('_mergeClass("y"')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
    expect(output).toContain('null')
  })
})

describe('arrow expression bodies with ternary', () => {
  it('arrow with expression-body ternary forwards both DOM roots', () => {
    const output = transform(
      `const Card = (props) => props.a ? <div class="x"/> : <div class="y"/>`,
    )
    expect(countMergeClassCalls(output)).toBe(2)
    expect(output).toContain('_mergeClass("x"')
    expect(output).toContain('_mergeClass("y"')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })
})

describe('same-tag ternary and style preservation', () => {
  it('3-way ternary all same tag forwards all 3 and preserves every class string', () => {
    const output = transform(
      `function Card(props) { return props.a ? <div class="x"/> : props.b ? <div class="y"/> : <div class="z"/> }`,
    )
    expect(countMergeClassCalls(output)).toBe(3)
    expect(output).toContain('_mergeClass("x"')
    expect(output).toContain('_mergeClass("y"')
    expect(output).toContain('_mergeClass("z"')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('ternary where one branch carries style forwards both and keeps style on its branch', () => {
    const output = transform(
      `function Card(props) { return props.a ? <div class="x" style={{ c: 1 }}/> : <div class="y"/> }`,
    )
    expect(countMergeClassCalls(output)).toBe(2)
    expect(output).toContain('_mergeClass("x"')
    expect(output).toContain('_mergeClass("y"')
    // both branches get style forwarding (y branch had none → added with null base)
    expect(countMergeStyleCalls(output)).toBe(2)
    // the original style object {c:1} is preserved on the x branch
    expect(output).toMatch(/c:\s*1/)
    expect(output).toContain('_mergeStyle(null, props.style)')
    expect(output).toContain('props.style')
    expect(output).toContain(RUNTIME)
  })
})

describe('fragment branch throws on top-level component', () => {
  it('ternary with a Fragment alternate throws mentioning Fragment', () => {
    expect(() => transform(
      `function Card(props) { return props.a ? <div class="x"/> : <><span/></> }`,
    )).toThrow(/Fragment/)
  })
})

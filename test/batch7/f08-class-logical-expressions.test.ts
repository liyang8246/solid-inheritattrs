import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, transform } from '../_helpers'

// This file exercises class attribute values built from logical expressions
// (&&, ||, ??). The plugin wraps whatever expression sits in class={...}
// inside _mergeClass(<expr>, props.class) as long as the expression does NOT
// already contain a props.class member access (which would trigger the skip
// rule). None of the expressions below reference props.class, so every case
// forwards props.class onto the root DOM element exactly once.

describe('logical AND (&&) class expressions', () => {
  it('forwards a basic logical AND (cond && "active")', () => {
    const output = transform(
      `function Card(props) { return <div class={cond && 'active'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('cond')
    expect(output).toContain('\'active\'')
  })

  it('forwards a chained logical AND (a && b && "active")', () => {
    const output = transform(
      `function Card(props) { return <div class={a && b && 'active'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('a && b')
    expect(output).toContain('\'active\'')
  })

  it('forwards a four-operand logical AND chain (a && b && c && "active")', () => {
    const output = transform(
      `function Card(props) { return <div class={a && b && c && 'active'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('a && b && c')
    expect(output).toContain('\'active\'')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards a logical AND with a comparison (count > 0 && "active")', () => {
    const output = transform(
      `function Card(props) { return <div class={count > 0 && 'active'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('count')
    expect(output).toContain('\'active\'')
  })

  it('forwards a logical AND with strict equality (isActive === true && "active")', () => {
    const output = transform(
      `function Card(props) { return <div class={isActive === true && 'active'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('isActive')
    expect(output).toContain('true')
    expect(output).toContain('\'active\'')
  })

  it('forwards a logical AND with a function call (check() && "active")', () => {
    const output = transform(
      `function Card(props) { return <div class={check() && 'active'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('check()')
    expect(output).toContain('\'active\'')
  })

  it('forwards a logical AND with member access (props.theme && "active")', () => {
    const output = transform(
      `function Card(props) { return <div class={props.theme && 'active'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('props.theme')
    expect(output).toContain('\'active\'')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards a logical AND with typeof (typeof x === "string" && "active")', () => {
    const output = transform(
      `function Card(props) { return <div class={typeof x === 'string' && 'active'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('typeof x')
    expect(output).toContain('\'string\'')
    expect(output).toContain('\'active\'')
  })

  it('forwards a logical AND returning null (cond && null)', () => {
    const output = transform(
      `function Card(props) { return <div class={cond && null}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('cond')
    expect(output).toContain('null')
  })

  it('forwards a logical AND returning a boolean (cond && true)', () => {
    const output = transform(
      `function Card(props) { return <div class={cond && true}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('cond')
    expect(output).toContain('true')
  })

  it('forwards a logical AND returning a number (cond && 0)', () => {
    const output = transform(
      `function Card(props) { return <div class={cond && 0}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('cond')
    expect(output).toContain('0')
  })

  it('forwards a logical AND returning undefined (cond && undefined)', () => {
    const output = transform(
      `function Card(props) { return <div class={cond && undefined}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('cond')
    expect(output).toContain('undefined')
  })

  it('forwards a logical AND returning a template literal (cond && `active`)', () => {
    const output = transform(
      `function Card(props) { return <div class={cond && \`active\`}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('cond')
    expect(output).toContain('active')
  })

  it('forwards a logical AND returning an array (cond && ["a", "b"])', () => {
    const output = transform(
      `function Card(props) { return <div class={cond && ['a', 'b']}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('cond')
    expect(output).toContain('\'a\'')
    expect(output).toContain('\'b\'')
  })

  it('forwards a logical AND returning an object (cond && { active: true })', () => {
    const output = transform(
      `function Card(props) { return <div class={cond && { active: true }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('cond')
    expect(output).toContain('active')
    expect(output).toContain('true')
  })

  it('forwards a logical AND with string concatenation (cond && ("base " + variant))', () => {
    const output = transform(
      `function Card(props) { return <div class={cond && ('base ' + variant)}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('cond')
    expect(output).toContain('\'base \'')
    expect(output).toContain('variant')
  })

  it('forwards a logical AND with a nested ternary (cond && (x ? "a" : "b"))', () => {
    const output = transform(
      `function Card(props) { return <div class={cond && (x ? 'a' : 'b')}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('cond')
    expect(output).toContain('\'a\'')
    expect(output).toContain('\'b\'')
  })

  it('forwards a logical AND with an arrow function (cond && (() => "x"))', () => {
    const output = transform(
      `function Card(props) { return <div class={cond && (() => 'x')}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('cond')
    expect(output).toContain('\'x\'')
  })

  it('forwards a logical AND with a new expression (cond && new ClassName())', () => {
    const output = transform(
      `function Card(props) { return <div class={cond && new ClassName()}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('cond')
    expect(output).toContain('new ClassName()')
  })

  it('forwards a logical AND on an arrow-function component', () => {
    const output = transform(
      `const Card = (props) => <div class={cond && 'active'}>{props.children}</div>`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('cond')
    expect(output).toContain('\'active\'')
  })
})

describe('logical OR (||) class expressions', () => {
  it('forwards a basic logical OR (cond || "default")', () => {
    const output = transform(
      `function Card(props) { return <div class={cond || 'default'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('cond')
    expect(output).toContain('\'default\'')
  })

  it('forwards a chained logical OR (a || b || "default")', () => {
    const output = transform(
      `function Card(props) { return <div class={a || b || 'default'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('a || b')
    expect(output).toContain('\'default\'')
  })

  it('forwards a four-operand logical OR chain (a || b || c || "default")', () => {
    const output = transform(
      `function Card(props) { return <div class={a || b || c || 'default'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('a || b || c')
    expect(output).toContain('\'default\'')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards a logical OR with member access (props.theme || "default")', () => {
    const output = transform(
      `function Card(props) { return <div class={props.theme || 'default'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('props.theme')
    expect(output).toContain('\'default\'')
  })

  it('forwards a logical OR with a function call (getClass() || "default")', () => {
    const output = transform(
      `function Card(props) { return <div class={getClass() || 'default'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('getClass()')
    expect(output).toContain('\'default\'')
  })

  it('forwards a logical OR returning null (cond || null)', () => {
    const output = transform(
      `function Card(props) { return <div class={cond || null}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('cond')
    expect(output).toContain('null')
  })
})

describe('nullish coalescing (??) class expressions', () => {
  it('forwards a basic nullish coalescing (cond ?? "fallback")', () => {
    const output = transform(
      `function Card(props) { return <div class={cond ?? 'fallback'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('cond')
    expect(output).toContain('\'fallback\'')
  })

  it('forwards a nullish coalescing with member access (props.theme ?? "fallback")', () => {
    const output = transform(
      `function Card(props) { return <div class={props.theme ?? 'fallback'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('props.theme')
    expect(output).toContain('\'fallback\'')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards a nullish coalescing with a function call (getClass() ?? "fallback")', () => {
    const output = transform(
      `function Card(props) { return <div class={getClass() ?? 'fallback'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('getClass()')
    expect(output).toContain('\'fallback\'')
  })

  it('forwards a chained nullish coalescing (a ?? b ?? "fallback")', () => {
    const output = transform(
      `function Card(props) { return <div class={a ?? b ?? 'fallback'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('a ?? b')
    expect(output).toContain('\'fallback\'')
  })
})

describe('mixed and nested logical class expressions', () => {
  it('forwards a mixed AND/OR expression (a && b || c)', () => {
    const output = transform(
      `function Card(props) { return <div class={a && b || c}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('a && b')
    expect(output).toContain('|| c')
  })

  it('forwards a nested parenthesised logical ((a && b) || (c && d))', () => {
    const output = transform(
      `function Card(props) { return <div class={(a && b) || (c && d)}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('a && b')
    expect(output).toContain('c && d')
    expect(countMergeClassCalls(output)).toBe(1)
  })
})

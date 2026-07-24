import { describe, expect, it } from 'vitest'
import { transform } from '../blackbox/_helpers'

function countMergeClassCalls(output: string): number {
  return (output.match(/mergeClass\s*\(/g) ?? []).length
}

// Async functions and generators are still instances of
// FunctionDeclaration | FunctionExpression | ArrowFunctionExpression (with
// `async`/`generator` flags), so the plugin visits and transforms them the
// same way as regular component functions.
describe('async functions, generators, and IIFE patterns', () => {
  it('forwards props.class on an async function declaration', () => {
    const output = transform(
      `async function Comp(props) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    // the async modifier is preserved untouched
    expect(output).toMatch(/async\s+function\s+Comp/)
  })

  it('forwards props.class on an async arrow with expression body', () => {
    const output = transform(
      `const Comp = async (props) => <div class="c">{props.children}</div>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toMatch(/async/)
  })

  it('forwards props.class on an async arrow with a block body', () => {
    const output = transform(
      `const Comp = async (props) => { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toMatch(/async/)
  })

  it('forwards props.class on an async function expression assigned to const', () => {
    const output = transform(
      `const Comp = async function(props) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toMatch(/async\s+function/)
  })

  it('forwards props.class on an async function with an await before return', () => {
    const output = transform(
      `async function Comp(props) { await fetch(); return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    // await statement survives untouched and does not block forwarding
    expect(output).toContain('await')
    expect(output).toMatch(/async\s+function\s+Comp/)
  })

  it('forwards props.class on a function-expression IIFE', () => {
    const output = transform(
      `(function(props) { return <div class="c">{props.children}</div> })({})`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    // the IIFE invocation is preserved
    expect(output).toMatch(/\}\)\(\{\}\)/)
  })

  it('forwards props.class on an arrow IIFE', () => {
    const output = transform(
      `((props) => <div class="c">{props.children}</div>)({})`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
  })

  it('forwards props.class on an async function-expression IIFE', () => {
    const output = transform(
      `(async function(props) { return <div class="c">{props.children}</div> })()`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toMatch(/async\s+function/)
  })

  it('throws on an async function declaration with a non-DOM root', () => {
    // an async FunctionDeclaration is still a top-level component function,
    // so returning a non-DOM root must throw at compile time
    expect(() => transform(
      `async function Comp(props) { return <Show>{props.children}</Show> }`,
    )).toThrow(/non-DOM/)
  })

  it('forwards props.class on both branches of an async arrow ternary', () => {
    const output = transform(
      `const Comp = async (props) => props.cond ? <div class="a"/> : <div class="b"/>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"a"')
    expect(output).toContain('"b"')
    // both DOM branches are forwarded — exactly two mergeClass call sites
    expect(countMergeClassCalls(output)).toBe(2)
  })

  it('forwards props.class on a generator function declaration', () => {
    const output = transform(
      `function* Comp(props) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    // the generator marker is preserved untouched
    expect(output).toMatch(/function\s*\*\s*Comp/)
  })

  it('forwards props.class on an async generator function declaration', () => {
    const output = transform(
      `async function* Comp(props) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    // both async and generator markers are preserved
    expect(output).toMatch(/async\s+function\s*\*\s*Comp/)
  })
})

import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, RUNTIME, transform } from '../_helpers'

// Variable-declared function components are the most common SolidJS authoring
// style: `const Card = (props) => <div/>`, `const Card = function(props) {...}`,
// `let Card = ...`, `export const Card = ...`, and typed variants
// (`const Card: Component = ...`). All of these flow through the plugin's
// `FunctionDeclaration|FunctionExpression|ArrowFunctionExpression` visitor, and
// a function assigned to a top-level `const`/`let`/`var` declarator (or an
// `export const`) is treated as a top-level component: its DOM root gets
// class/style forwarding, and a non-DOM root throws at compile time.
//
// `transformComponent` inspects only `params[0]`:
//   - Identifier                                  -> forwarded (propsName = name)
//   - AssignmentPattern with Identifier left      -> forwarded (propsName = left.name)
//   - ObjectPattern / ArrayPattern / RestElement  -> NOT forwarded (no props binding)
// So destructured/rest params skip forwarding, while default params forward.

describe('const arrow function components', () => {
  it('forwards class on a const arrow with an expression body', () => {
    const output = transform(
      `const Card = (props) => <div class="x">{props.children}</div>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"x"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('forwards class on a const arrow with a block body', () => {
    const output = transform(
      `const Card = (props) => { return <div class="x">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"x"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards class on a const arrow with a parens-wrapped body', () => {
    const output = transform(
      `const Card = (props) => (<div class="x">{props.children}</div>)`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"x"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards class on a const arrow returning a self-closing element', () => {
    const output = transform(
      `const Card = (props) => <input class="x" />`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"x"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards both class and style when both are present on the root', () => {
    const output = transform(
      `const Card = (props) => <div class="x" style={{ color: 'red' }}>{props.children}</div>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('mergeStyle')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('"x"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards class using the first param of a two-param arrow', () => {
    const output = transform(
      `const Card = (props, ctx) => <div class="x">{props.children}</div>`,
    )
    expect(output).toContain('props.class')
    expect(output).not.toContain('ctx.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards class on a const arrow with statements before return', () => {
    const output = transform(
      `const Card = (props) => { const a = 1; const b = 2; return <div class="x">{a}{b}{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('const a = 1')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards class on both branches of a const arrow ternary', () => {
    const output = transform(
      `const Card = (props) => props.cond ? <div class="a"/> : <div class="b"/>`,
    )
    expect(output).toContain('props.class')
    expect(output).toContain('"a"')
    expect(output).toContain('"b"')
    expect(countMergeClassCalls(output)).toBe(2)
  })
})

describe('const function expression components', () => {
  it('forwards class on an anonymous function expression assigned to const', () => {
    const output = transform(
      `const Card = function(props) { return <div class="x">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"x"')
    expect(output).toMatch(/function\s*\(/)
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards class on a named function expression assigned to const', () => {
    const output = transform(
      `const Card = function Card(props) { return <div class="x">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"x"')
    expect(output).toMatch(/function\s+Card\s*\(/)
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards class on both branches of a named function expression ternary', () => {
    const output = transform(
      `const Card = function Card(props) { return props.cond ? <div class="a"/> : <div class="b"/> }`,
    )
    expect(output).toContain('props.class')
    expect(output).toContain('"a"')
    expect(output).toContain('"b"')
    expect(output).toMatch(/function\s+Card/)
    expect(countMergeClassCalls(output)).toBe(2)
  })

  it('forwards class on a function expression with statements before return', () => {
    const output = transform(
      `const Card = function(props) { const a = 1; return <div class="x">{a}{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('const a = 1')
    expect(countMergeClassCalls(output)).toBe(1)
  })
})

describe('let and var variable declarations', () => {
  it('forwards class on a let-assigned arrow function', () => {
    const output = transform(
      `let Card = (props) => <div class="x">{props.children}</div>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"x"')
    expect(output).toMatch(/let\s+Card/)
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards class on a let-assigned function expression', () => {
    const output = transform(
      `let Card = function(props) { return <div class="x">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"x"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards class on a var-assigned arrow function', () => {
    const output = transform(
      `var Card = (props) => <div class="x">{props.children}</div>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"x"')
    expect(output).toMatch(/var\s+Card/)
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards class on a var-assigned function expression', () => {
    const output = transform(
      `var Card = function(props) { return <div class="x">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"x"')
    expect(countMergeClassCalls(output)).toBe(1)
  })
})

describe('exported variable-declared components', () => {
  it('forwards class on an `export const` arrow function', () => {
    const output = transform(
      `export const Card = (props) => <div class="x">{props.children}</div>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"x"')
    expect(output).toMatch(/export\s+const\s+Card/)
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards class on an `export const` function expression', () => {
    const output = transform(
      `export const Card = function(props) { return <div class="x">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"x"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards class on an `export let` arrow function', () => {
    const output = transform(
      `export let Card = (props) => <div class="x">{props.children}</div>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"x"')
    expect(output).toMatch(/export\s+let\s+Card/)
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('throws on an `export const` arrow returning a non-DOM root', () => {
    const code = `export const Card = (props) => <Show/>`
    const fn = () => transform(code)
    expect(fn).toThrow(/non-DOM/)
    expect(fn).toThrow(/Card/)
    expect(fn).toThrow(/Show/)
  })
})

describe('typed const components (Component type annotations)', () => {
  it('forwards class on `const Card: Component = (props) => <div>`', () => {
    const output = transform(
      `const Card: Component = (props) => <div class="x">{props.children}</div>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"x"')
    expect(output).toContain('Component')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards class on `const Card: Component<{title:string}> = (props) => <div>`', () => {
    const output = transform(
      `const Card: Component<{ title: string }> = (props) => <div class="x">{props.children}</div>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"x"')
    expect(output).toContain('title')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards class on `const Card: Component = function(props) {...}`', () => {
    const output = transform(
      `const Card: Component = function(props) { return <div class="x">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"x"')
    expect(output).toContain('Component')
    expect(output).toMatch(/function\s*\(/)
    expect(countMergeClassCalls(output)).toBe(1)
  })
})

describe('const with type annotations and generics on props', () => {
  it('forwards class on a const arrow with a named type on props', () => {
    const output = transform(
      `const Card = (props: CardProps) => <div class="x">{props.children}</div>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"x"')
    expect(output).toContain('CardProps')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards class on a const arrow with an inline object type on props', () => {
    const output = transform(
      `const Card = (props: { class?: string }) => <div class="x">{props.children}</div>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"x"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards class on a generic const arrow `<T,>(props: T) => <div>`', () => {
    const output = transform(
      `const Card = <T,>(props: T) => <div class="x">{props.children}</div>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"x"')
    expect(countMergeClassCalls(output)).toBe(1)
  })
})

describe('const with default / destructured / rest params', () => {
  it('forwards class on a const arrow with a default param (props = {})', () => {
    const output = transform(
      `const Card = (props = {}) => <div class="x">{props.children}</div>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"x"')
    expect(output).toContain('props = {}')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('does NOT forward when the const arrow destructures props ({ children })', () => {
    const output = transform(
      `const Card = ({ children }) => <div class="x">{children}</div>`,
    )
    expect(output).not.toContain('mergeClass')
    expect(output).not.toContain('props.class')
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class="x"')
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('does NOT forward when the const arrow uses a rest param (...props)', () => {
    const output = transform(
      `const Card = (...props) => <div class="x">{props.children}</div>`,
    )
    expect(output).not.toContain('mergeClass')
    expect(output).not.toContain('props.class')
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class="x"')
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('does NOT forward when the const arrow uses a destructured default ({ class: cls } = {})', () => {
    const output = transform(
      `const Card = ({ class: cls } = {}) => <div class="x">{cls}</div>`,
    )
    expect(output).not.toContain('mergeClass')
    expect(output).not.toContain('props.class')
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class="x"')
    expect(countMergeClassCalls(output)).toBe(0)
  })
})

describe('variable-declared components throw on a non-DOM root', () => {
  it('throws on a const arrow returning a component root', () => {
    const code = `const Card = (props) => <Show/>`
    const fn = () => transform(code)
    expect(fn).toThrow(/non-DOM/)
    expect(fn).toThrow(/Card/)
    expect(fn).toThrow(/Show/)
  })

  it('throws on a named function expression returning a component root', () => {
    const code = `const Card = function Card(props) { return <Show/> }`
    const fn = () => transform(code)
    expect(fn).toThrow(/non-DOM/)
    expect(fn).toThrow(/Card/)
    expect(fn).toThrow(/Show/)
  })
})

import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, transform } from './_helpers'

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

// Background: Babel represents object method shorthand (`{ Card(props) {} }`)
// as an `ObjectMethod` node, and class methods (`{ render() {} }`) as a
// `ClassMethod` node. Neither is matched by the plugin visitor's
// `FunctionDeclaration|FunctionExpression|ArrowFunctionExpression` selector.
// Only object *properties* whose value is a function/arrow expression are
// visited (the value is a FunctionExpression/ArrowFunctionExpression, parent
// is an ObjectProperty — not top-level, so non-DOM roots are silently skipped
// rather than throwing).
describe('f07: object methods, class methods, getters and similar patterns', () => {
  it('object method shorthand with DOM root: NOT forwarded (ObjectMethod node is not visited)', () => {
    const output = transform(`const obj = { Card(props) { return <div class="c">{props.children}</div> } }`)
    // ObjectMethod is a distinct node type; the visitor never enters it.
    expect(output).not.toContain('_mergeClass')
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('@liyang8246/solid-inheritattrs/runtime')
  })

  it('object property with function expression and DOM root: forwarded (value is a FunctionExpression)', () => {
    const output = transform(`const obj = { Card: function(props) { return <div class="c">{props.children}</div> } }`)
    // The function expression is visited; parent is ObjectProperty (not top-level),
    // so the DOM root is still forwarded.
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("c", props.class)')
    expect(output).toContain('props.style')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('object property with arrow expression and DOM root: forwarded (value is an ArrowFunctionExpression)', () => {
    const output = transform(`const obj = { Card: (props) => <div class="c">{props.children}</div> }`)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("c", props.class)')
    expect(output).toContain('props.style')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('class method with DOM root: NOT forwarded (ClassMethod node is not visited)', () => {
    const output = transform(`class Foo { render(props) { return <div class="c">{props.children}</div> } }`)
    // ClassMethod is a distinct node type the visitor does not match.
    expect(output).not.toContain('_mergeClass')
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('@liyang8246/solid-inheritattrs/runtime')
  })

  it('static class method with DOM root: NOT forwarded (ClassMethod node is not visited)', () => {
    const output = transform(`class Foo { static render(props) { return <div class="c">{props.children}</div> } }`)
    expect(output).not.toContain('_mergeClass')
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('@liyang8246/solid-inheritattrs/runtime')
  })

  it('object method shorthand with NON-DOM root: does NOT throw (never visited)', () => {
    const code = `const obj = { Card(props) { return <Show /> } }`
    // Not a top-level function (and not visited at all), so no throw.
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(output).not.toContain('_mergeClass')
    expect(output).not.toContain('@liyang8246/solid-inheritattrs/runtime')
  })

  it('class method with NON-DOM root: does NOT throw (never visited)', () => {
    const code = `class Foo { render(props) { return <Show /> } }`
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(output).not.toContain('_mergeClass')
    expect(output).not.toContain('@liyang8246/solid-inheritattrs/runtime')
  })

  it('getter (no params): NOT forwarded (ClassMethod node, kind=get)', () => {
    const output = transform(`class Foo { get bar() { return <div class="c" /> } }`)
    expect(output).not.toContain('_mergeClass')
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('@liyang8246/solid-inheritattrs/runtime')
  })

  it('constructor with props param: NOT forwarded (ClassMethod node, kind=constructor)', () => {
    const output = transform(`class Foo { constructor(props) { return <div class="c" /> } }`)
    // Although it has a props param and a DOM root return, ClassMethod is not
    // visited by the FunctionExpression selector.
    expect(output).not.toContain('_mergeClass')
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('@liyang8246/solid-inheritattrs/runtime')
  })

  it('object method shorthand with ternary: NOT forwarded (ObjectMethod node is not visited)', () => {
    const output = transform(`const obj = { Card(props) { return props.cond ? <div class="a"/> : <div class="b"/> } }`)
    // Neither branch is forwarded because the enclosing method is an ObjectMethod.
    expect(output).not.toContain('_mergeClass')
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('@liyang8246/solid-inheritattrs/runtime')
    // original classes survive verbatim, unwrapped
    expect(output).toContain('class="a"')
    expect(output).toContain('class="b"')
  })

  it('nested object method inside a top-level component: only the top-level App root is forwarded', () => {
    const output = transform(`
function App(props) {
  const helpers = {
    renderCard(p) {
      return <div class="card">{p.children}</div>
    }
  };
  return <div class="app">{helpers.renderCard(props)}</div>
}`)
    // App is a top-level FunctionDeclaration with a DOM root -> forwarded.
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('_mergeClass("app", props.class)')
    expect(output).toContain('props.style')
    // renderCard is an ObjectMethod shorthand -> not visited -> stays a plain attribute
    expect(output).not.toContain('_mergeClass("card"')
    expect(output).toContain('class="card"')
    // exactly one of each helper call: only the App root, not the nested method
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

// Arrow function components come in two shapes that flow through
// `findRootJSXElements` differently:
//   - expression body  → the body node is inspected directly
//   - block body        → only top-level `return` statements are walked
// These tests cover both shapes across single elements, ternaries, logical
// expressions, async variants, default/destructured params, and multi-param
// arrows — asserting mergeClass presence, the props.class reference, and the
// correct forwarding behavior for each pattern.
describe('arrow function component patterns', () => {
  it('expression body — forwards props.class on a single div', () => {
    const output = transform(
      `const Comp = (props) => <div class="c">{props.children}</div>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('block body — forwards props.class on a single return', () => {
    const output = transform(
      `const Comp = (props) => { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('expression body — forwards props.class on both ternary branches', () => {
    const output = transform(
      `const Comp = (props) => props.x ? <div class="a"/> : <div class="b"/>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"a"')
    expect(output).toContain('"b"')
    expect(countMergeClassCalls(output)).toBe(2)
  })

  it('block body — forwards props.class on both ternary branches via return', () => {
    const output = transform(
      `const Comp = (props) => { return props.x ? <div class="a"/> : <div class="b"/> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"a"')
    expect(output).toContain('"b"')
    expect(countMergeClassCalls(output)).toBe(2)
  })

  it('expression body — forwards props.class on a logical AND root', () => {
    const output = transform(
      `const Comp = (props) => props.x && <div class="c"/>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('block body — forwards props.class on a logical AND return', () => {
    const output = transform(
      `const Comp = (props) => { return props.x && <div class="c"/> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('expression body — forwards props.class on all three nested-ternary branches', () => {
    const output = transform(
      `const Comp = (props) => props.a ? (props.b ? <div class="x"/> : <div class="y"/>) : <div class="z"/>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"x"')
    expect(output).toContain('"y"')
    expect(output).toContain('"z"')
    expect(countMergeClassCalls(output)).toBe(3)
  })

  it('block body — forwards props.class with a variable declaration before return', () => {
    const output = transform(
      `const Comp = (props) => { const x = 1; return <div class="c">{x}{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toContain('const x = 1')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('block body — forwards props.class with multiple statements before return', () => {
    const output = transform(
      `const Comp = (props) => { const a = 1; const b = 2; const sum = a + b; return <div class="c">{sum}{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toContain('const sum = a + b')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('expression body — forwards props.class on a logical OR root', () => {
    const output = transform(
      `const Comp = (props) => props.fallback || <div class="c"/>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('expression body — forwards props.class on a nullish-coalescing root', () => {
    const output = transform(
      `const Comp = (props) => props.val ?? <div class="c"/>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('block body — forwards only the last direct return (early return inside if is skipped)', () => {
    const output = transform(
      `const Comp = (props) => { if (props.cond) return <div class="early">{props.children}</div>; return <div class="main">{props.children}</div> }`,
    )
    // The early return is nested inside an IfStatement, so it is NOT a direct
    // top-level return of the block body — only the final return is forwarded.
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"main"')
    expect(output).toContain('"early"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('expression body — forwards props.class on a self-closing element', () => {
    const output = transform(
      `const Comp = (props) => <input class="c" />`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('block body — does not forward when there is no return statement', () => {
    const output = transform(
      `const Comp = (props) => { const x = 1 }`,
    )
    expect(output).not.toContain('mergeClass')
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
    expect(output).not.toContain('@liyang8246/solid-inheritattrs/runtime')
  })

  it('expression body — forwards props.class when body is wrapped in parentheses', () => {
    const output = transform(
      `const Comp = (props) => (<div class="c">{props.children}</div>)`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('async arrow expression body — forwards props.class', () => {
    const output = transform(
      `const Comp = async (props) => <div class="c">{props.children}</div>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toMatch(/async/)
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('async arrow block body — forwards props.class', () => {
    const output = transform(
      `const Comp = async (props) => { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toMatch(/async/)
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('arrow with default param — forwards props.class using the param name', () => {
    const output = transform(
      `const Comp = (props = {}) => <div class="c">{props.children}</div>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toContain('props = {}')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('arrow with destructured param — does NOT forward (no props binding)', () => {
    const output = transform(
      `const Comp = ({ children }) => <div class="c">{children}</div>`,
    )
    expect(output).not.toContain('mergeClass')
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
    expect(output).not.toContain('@liyang8246/solid-inheritattrs/runtime')
    // the user's own class and children survive untouched
    expect(output).toContain('"c"')
    expect(output).toContain('{children}')
  })

  it('arrow with two params — forwards props.class using the first param', () => {
    const output = transform(
      `const Comp = (props, ctx) => <div class="c">{props.children}</div>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    // the second param is preserved untouched
    expect(output).toContain('ctx')
    expect(countMergeClassCalls(output)).toBe(1)
  })
})

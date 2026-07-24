import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, RUNTIME, transform } from '../_helpers'

// Arrow function components come in two body shapes that flow through
// `findRootJSXElements` differently:
//   - expression body  -> the body node is inspected directly
//   - block body        -> only direct top-level `return` statements are walked
// These tests exercise both shapes across single elements, async arrows,
// early returns, control-flow blocks (if/else, try/catch, switch, for),
// declaration kinds (const/let/var), exports, and TypeScript param shapes.

describe('arrow expression vs block body basics', () => {
  it('expression body — forwards props.class on a single div', () => {
    const output = transform(
      `const Comp = (props) => <div class="c">{props.children}</div>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('block body — forwards props.class on a single return', () => {
    const output = transform(
      `const Comp = (props) => { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('expression body wrapped in parentheses — forwards props.class', () => {
    const output = transform(
      `const Comp = (props) => (<div class="c">{props.children}</div>)`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('expression body self-closing element — forwards props.class', () => {
    const output = transform(
      `const Comp = (props) => <input class="c" />`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })
})

describe('async arrow function bodies', () => {
  it('async arrow expression body with direct JSX — forwards props.class', () => {
    const output = transform(
      `const Comp = async (props) => <div class="c">{props.children}</div>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toMatch(/async/)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('async arrow block body returning JSX — forwards props.class', () => {
    const output = transform(
      `const Comp = async (props) => { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toMatch(/async/)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('async arrow with an await before return — forwards props.class', () => {
    const output = transform(
      `const Comp = async (props) => { await fetch(); return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toContain('await')
    expect(output).toMatch(/async/)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('async arrow returning Promise.resolve(<div>) — NOT forwarded (CallExpression is not a DOM root)', () => {
    // The body is a CallExpression; the plugin does not recurse into call
    // results, so the nested <div> is never collected as a root element.
    const output = transform(
      `const Comp = async (props) => Promise.resolve(<div class="c">{props.children}</div>)`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
    expect(output).not.toContain(RUNTIME)
    // the original JSX survives untouched
    expect(output).toContain('class="c"')
    expect(output).toContain('Promise.resolve')
  })
})

describe('arrow block body with early returns and control flow', () => {
  it('early return + final direct return — forwards only the direct final return', () => {
    const output = transform(
      `const Comp = (props) => { if (props.loading) return <div class="early">L</div>; return <div class="main">{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass("main"')
    expect(output).not.toContain('_mergeClass("early"')
    expect(output).toContain('class="early"')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('if/else returns — forwards neither branch (no direct return)', () => {
    const output = transform(
      `const Comp = (props) => { if (props.x) { return <div class="a">A</div> } else { return <div class="b">B</div> } }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class="a"')
    expect(output).toContain('class="b"')
  })

  it('try/catch returns — forwards neither branch (no direct return)', () => {
    const output = transform(
      `const Comp = (props) => { try { return <div class="ok">{props.children}</div> } catch { return <div class="err">e</div> } }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain('props.class')
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class="ok"')
    expect(output).toContain('class="err"')
  })

  it('switch returns — forwards neither case (no direct return)', () => {
    const output = transform(
      `const Comp = (props) => { switch(props.t) { case 'a': return <div class="a">A</div>; default: return <div class="b">B</div> } }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain('props.class')
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class="a"')
    expect(output).toContain('class="b"')
  })

  it('for-loop early return + final direct return — forwards only the direct final return', () => {
    const output = transform(
      `const Comp = (props) => { for (const x of props.items) { if (x) return <div class="found">F</div> } return <div class="none">{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass("none"')
    expect(output).not.toContain('_mergeClass("found"')
    expect(output).toContain('class="found"')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('nested if (no return) + final direct return — forwards the final direct return', () => {
    const output = transform(
      `const Comp = (props) => { if (props.x) { console.log('x') } return <div class="c">{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('props.class')
    expect(output).toContain('console.log')
    expect(output).toContain(RUNTIME)
  })

  it('multiple direct returns — forwards every direct return', () => {
    const output = transform(
      `const Comp = (props) => { return <div class="a">A</div>; return <div class="b">B</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(output).toContain('_mergeClass("a"')
    expect(output).toContain('_mergeClass("b"')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })
})

describe('arrow block body with statements before return', () => {
  it('variable declaration before return — forwards props.class', () => {
    const output = transform(
      `const Comp = (props) => { const x = 1; return <div class="c">{x}{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toContain('const x = 1')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('multiple statements before return — forwards props.class', () => {
    const output = transform(
      `const Comp = (props) => { const a = 1; const b = 2; const sum = a + b; return <div class="c">{sum}{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toContain('const sum = a + b')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('comments before return — forwards props.class', () => {
    const output = transform(
      `const Comp = (props) => { /* render */ return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })
})

describe('arrow block body with non-forwarded return shapes', () => {
  it('block body with no return statement — not forwarded', () => {
    const output = transform(
      `const Comp = (props) => { const x = 1 }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
    expect(output).not.toContain(RUNTIME)
  })

  it('block body returning null — not forwarded', () => {
    const output = transform(
      `const Comp = (props) => { return null }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(output).not.toContain('props.class')
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('null')
  })

  it('returning a variable identifier (JSX lives in an assignment) — not forwarded', () => {
    const output = transform(
      `const Comp = (props) => { const el = <div class="a"/>; return el }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(output).not.toContain('props.class')
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class="a"')
    expect(output).toContain('return el')
  })

  it('arrow with no params — not forwarded', () => {
    const output = transform(
      `const Comp = () => <div class="c">x</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(output).not.toContain('props.class')
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class="c"')
  })
})

describe('arrow declaration kinds (const / let / var)', () => {
  it('const arrow — forwards props.class', () => {
    const output = transform(
      `const Comp = (props) => <div class="c">{props.children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toContain(RUNTIME)
  })

  it('let arrow — forwards props.class', () => {
    const output = transform(
      `let Comp = (props) => <div class="c">{props.children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toContain(RUNTIME)
  })

  it('var arrow — forwards props.class', () => {
    const output = transform(
      `var Comp = (props) => <div class="c">{props.children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toContain(RUNTIME)
  })
})

describe('exported arrow components', () => {
  it('exported const arrow — forwards props.class', () => {
    const output = transform(
      `export const Comp = (props) => <div class="c">{props.children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toContain(RUNTIME)
    expect(output).toMatch(/export\s+const\s+Comp/)
  })

  it('export default arrow — forwards props.class', () => {
    const output = transform(
      `export default (props) => <div class="c">{props.children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toContain(RUNTIME)
    expect(output).toMatch(/export\s+default/)
  })
})

describe('arrow with TypeScript param annotations', () => {
  it('arrow with a typed props param — forwards props.class', () => {
    const output = transform(
      `const Card = (props: { x: number }) => <div class="c">{props.x}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain(RUNTIME)
  })

  it('arrow with a generic type parameter (<T,>) — forwards props.class', () => {
    const output = transform(
      `const Card = <T,>(props: T) => <div class="c">{props.x}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('arrow with destructured params — NOT forwarded (no props binding)', () => {
    const output = transform(
      `const Card = ({ children }) => <div class="c">{children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('"c"')
    expect(output).toContain('{children}')
  })
})

describe('arrow param shapes', () => {
  it('arrow with two params — forwards props.class using the first param', () => {
    const output = transform(
      `const Comp = (props, ctx) => <div class="c">{props.children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toContain('ctx')
    expect(output).toContain(RUNTIME)
  })

  it('arrow with a default param — forwards props.class using the param name', () => {
    const output = transform(
      `const Comp = (props = {}) => <div class="c">{props.children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toContain('props = {}')
    expect(output).toContain(RUNTIME)
  })
})

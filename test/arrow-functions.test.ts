import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, hasWarnCall, RUNTIME, transform } from './_helpers'

// Arrow function components are the most common SolidJS component shape.
// The babel plugin visits `ArrowFunctionExpression`, reads the props param
// (identifier or `AssignmentPattern`), then collects root JSX from either the
// expression body or direct `return` statements of a block body.
//
// These 64 tests cover: expression vs block bodies, async arrows, early
// returns and control-flow shapes, statements-before-return, ternary/logical
// return expressions, non-forwarded return shapes, declaration kinds
// (const/let/var), exports, TypeScript param annotations, nested arrows,
// skip rules, and warn injection for non-DOM roots.

describe('expression body basics', () => {
  it('expression body — forwards class and style on a div', () => {
    const output = transform(
      `const Comp = (props) => <div class="x">{props.children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('"x"')
    expect(output).toContain(RUNTIME)
  })

  it('block body — forwards class and style on a single return', () => {
    const output = transform(
      `const Comp = (props) => { return <div class="x">{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('return')
    expect(output).toContain(RUNTIME)
  })

  it('parenthesized expression body — forwards', () => {
    const output = transform(
      `const Comp = (props) => (<div class="x">{props.children}</div>)`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('self-closing element expression body — forwards', () => {
    const output = transform(
      `const Comp = (props) => <input class="x" />`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('<input')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('expression body with no class/style attrs — injects both as null', () => {
    const output = transform(
      `const Comp = (props) => <div>{props.children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass(null, props.class)')
    expect(output).toContain('_mergeStyle(null, props.style)')
    expect(output).toContain(RUNTIME)
  })

  it('expression body returning a span (different DOM tag) — forwards', () => {
    const output = transform(
      `const Comp = (props) => <span class="x">{props.children}</span>`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('<span')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })
})

describe('class and style value variations', () => {
  it('style as a string value — forwards style and injects class', () => {
    const output = transform(
      `const Comp = (props) => <div style="color: red">{props.children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('color: red')
    expect(output).toContain('props.style')
    expect(output).toContain(RUNTIME)
  })

  it('style with a CSS custom property — forwards', () => {
    const output = transform(
      `const Comp = (props) => <div style={{ '--gap': '10px' }}>{props.children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('--gap')
    expect(output).toContain('10px')
    expect(output).toContain('props.style')
    expect(output).toContain(RUNTIME)
  })

  it('class as an array expression — forwards', () => {
    const output = transform(
      `const Comp = (props) => <div class={['a', 'b']}>{props.children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(`['a', 'b']`)
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('class with a member access value — forwards', () => {
    const output = transform(
      `const Comp = (props) => <div class={props.theme}>{props.children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.theme')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('class and style together on one element — forwards both', () => {
    const output = transform(
      `const Comp = (props) => <div class="c" style={{ color: 'red' }}>{props.children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('"c"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain(RUNTIME)
  })

  it('template literal class value — forwards', () => {
    const output = transform(
      `const Comp = (props) => <div class={\`a b c\`}>{props.children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('a b c')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })
})

describe('async arrow bodies', () => {
  it('async arrow expression body — forwards', () => {
    const output = transform(
      `const Comp = async (props) => <div class="x">{props.children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toMatch(/async/)
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('async arrow block body — forwards', () => {
    const output = transform(
      `const Comp = async (props) => { return <div class="x">{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toMatch(/async/)
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('async arrow with an await before return — forwards', () => {
    const output = transform(
      `const Comp = async (props) => { await fetch(); return <div class="x">{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('await')
    expect(output).toMatch(/async/)
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('async arrow returning Promise.resolve(<div>) — NOT forwarded (CallExpression body)', () => {
    const output = transform(
      `const Comp = async (props) => Promise.resolve(<div class="x">{props.children}</div>)`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain('props.class')
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('Promise.resolve')
    expect(output).toContain('class="x"')
  })
})

describe('early returns and control flow', () => {
  it('early return + final direct return — forwards only the final direct return', () => {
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

  it('if/else block returns — forwards neither branch (returns nested in blocks)', () => {
    const output = transform(
      `const Comp = (props) => { if (props.x) { return <div class="a">A</div> } else { return <div class="b">B</div> } }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain('props.class')
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class="a"')
    expect(output).toContain('class="b"')
  })

  it('try/catch returns — forwards neither branch', () => {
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

  it('switch returns — forwards neither case', () => {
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

  it('for-loop early return + final direct return — forwards only the final direct return', () => {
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

  it('while-loop return + final direct return — forwards only the final direct return', () => {
    const output = transform(
      `const Comp = (props) => { while (props.x) { return <div class="loop">L</div> } return <div class="main">{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass("main"')
    expect(output).not.toContain('_mergeClass("loop"')
    expect(output).toContain('class="loop"')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('nested if (no return) + final direct return — forwards the final direct return', () => {
    const output = transform(
      `const Comp = (props) => { if (props.x) { console.log('x') } return <div class="c">{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('console.log')
    expect(output).toContain('props.class')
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

describe('statements before return', () => {
  it('variable declaration before return — forwards', () => {
    const output = transform(
      `const Comp = (props) => { const x = 1; return <div class="c">{x}{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('const x = 1')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('multiple statements before return — forwards', () => {
    const output = transform(
      `const Comp = (props) => { const a = 1; const b = 2; const sum = a + b; return <div class="c">{sum}{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('const sum = a + b')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('comments before return — forwards', () => {
    const output = transform(
      `const Comp = (props) => { /* render */ return <div class="c">{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('expression statement before return — forwards', () => {
    const output = transform(
      `const Comp = (props) => { doThing(); return <div class="c">{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('doThing()')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })
})

describe('return expression', () => {
  it('ternary return — forwards both branches', () => {
    const output = transform(
      `const Comp = (props) => props.cond ? <div class="a">A</div> : <div class="b">B</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(output).toContain('_mergeClass("a"')
    expect(output).toContain('_mergeClass("b"')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('logical && return — forwards the right side', () => {
    const output = transform(
      `const Comp = (props) => props.cond && <div class="x">{props.children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.cond')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('logical || return — forwards the right side', () => {
    const output = transform(
      `const Comp = (props) => props.fallback || <div class="x">{props.children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.fallback')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('parenthesized return in block body — forwards', () => {
    const output = transform(
      `const Comp = (props) => { return (<div class="c">{props.children}</div>) }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })
})

describe('non-forwarded return shapes', () => {
  it('block body with no return — not forwarded', () => {
    const output = transform(
      `const Comp = (props) => { const x = 1 }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain('props.class')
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

  it('block body returning a variable (JSX in an assignment) — not forwarded', () => {
    const output = transform(
      `const Comp = (props) => { const el = <div class="a"/>; return el }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain('props.class')
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class="a"')
    expect(output).toContain('return el')
  })

  it('expression body returning a variable identifier — not forwarded', () => {
    const output = transform(
      `const Comp = (props) => props.el`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain('props.class')
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('props.el')
  })
})

describe('declaration kinds', () => {
  it('const arrow — forwards', () => {
    const output = transform(
      `const Comp = (props) => <div class="c">{props.children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('let arrow — forwards', () => {
    const output = transform(
      `let Comp = (props) => <div class="c">{props.children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('var arrow — forwards', () => {
    const output = transform(
      `var Comp = (props) => <div class="c">{props.children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })
})

describe('exported arrows', () => {
  it('exported const arrow (expression body) — forwards', () => {
    const output = transform(
      `export const Comp = (props) => <div class="c">{props.children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toMatch(/export\s+const\s+Comp/)
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('export default arrow (expression body) — forwards', () => {
    const output = transform(
      `export default (props) => <div class="c">{props.children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toMatch(/export\s+default/)
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('export default arrow with block body — forwards', () => {
    const output = transform(
      `export default (props) => { return <div class="c">{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toMatch(/export\s+default/)
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('exported const arrow with block body — forwards', () => {
    const output = transform(
      `export const Comp = (props) => { return <div class="c">{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toMatch(/export\s+const\s+Comp/)
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })
})

describe('typed params and generics', () => {
  it('typed props param — forwards', () => {
    const output = transform(
      `const Card = (props: { x: number }) => <div class="c">{props.x}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain(RUNTIME)
  })

  it('generic type parameter (<T,>) — forwards', () => {
    const output = transform(
      `const Card = <T,>(props: T) => <div class="c">{props.x}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('destructured params — NOT forwarded (no props binding)', () => {
    const output = transform(
      `const Card = ({ children }) => <div class="c">{children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('"c"')
  })

  it('default param (props = {}) — forwards', () => {
    const output = transform(
      `const Comp = (props = {}) => <div class="c">{props.children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props = {}')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('rest params — NOT forwarded (no identifier param)', () => {
    const output = transform(
      `const Comp = (...rest) => <div class="c">{rest[0]}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain('props.class')
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('rest[0]')
  })

  it('no params — NOT forwarded', () => {
    const output = transform(
      `const Comp = () => <div class="c">x</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain('props.class')
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class="c"')
  })
})

describe('param shapes', () => {
  it('two params — forwards using the first param', () => {
    const output = transform(
      `const Comp = (props, ctx) => <div class="c">{props.children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('ctx')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('three params — forwards using the first param', () => {
    const output = transform(
      `const Comp = (props, ctx, emit) => <div class="c">{props.children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('emit')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('non-standard param name (p) — forwards using that name', () => {
    const output = transform(
      `const Comp = (p) => <div class="c">{p.children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('p.class')
    expect(output).toContain('p.style')
    expect(output).not.toContain('props.class')
    expect(output).toContain(RUNTIME)
  })
})

describe('nested arrow functions', () => {
  it('nested arrow helper with no params — helper skipped, outer forwarded', () => {
    const output = transform(
      `const Comp = (props) => { const helper = () => <div class="h">H</div>; return <div class="main">{helper()}{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass("main"')
    expect(output).not.toContain('_mergeClass("h"')
    expect(output).toContain('class="h"')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('nested arrow map callback with identifier param — both forwarded', () => {
    const output = transform(
      `const Comp = (props) => <div class="c">{props.items.map(i => <span>{i}</span>)}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(output).toContain('props.class')
    expect(output).toContain('i.class')
    expect(output).toContain(RUNTIME)
  })

  it('nested arrow render helper with identifier param — both forwarded', () => {
    const output = transform(
      `const Comp = (props) => { const render = (p) => <span class="s">{p.x}</span>; return <div class="main">{render(props)}{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(output).toContain('_mergeClass("s"')
    expect(output).toContain('_mergeClass("main"')
    expect(output).toContain('p.class')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('nested arrow returning a non-DOM component — does not throw, outer forwarded', () => {
    const output = transform(
      `const Comp = (props) => { const helper = (p) => <Card class="c">{p.x}</Card>; return <div class="main">{helper(props)}{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('_mergeClass("main"')
    expect(output).toContain('class="c"')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })
})

describe('skip rules', () => {
  it('spread attribute — skip entirely (user manages props)', () => {
    const output = transform(
      `const Comp = (props) => <div {...props} />`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain('props.class')
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...props}')
  })

  it('already forwarded class — class skipped, style still added', () => {
    const output = transform(
      `const Comp = (props) => <div class={props.class}>{props.children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('class={props.class}')
    expect(output).toContain('props.style')
    expect(output).toContain(RUNTIME)
  })

  it('already forwarded style — style skipped, class still added', () => {
    const output = transform(
      `const Comp = (props) => <div style={props.style}>{props.children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).toContain('style={props.style}')
    expect(output).toContain('props.class')
    expect(output).toContain(RUNTIME)
  })

  it('already forwarded both — neither forwarded, no runtime import', () => {
    const output = transform(
      `const Comp = (props) => <div class={props.class} style={props.style}>{props.children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class={props.class}')
    expect(output).toContain('style={props.style}')
  })
})

describe('non-DOM root warn injection', () => {
  it('fragment root — injects warn with Fragment', () => {
    const output = transform(`const Comp = (props) => <><div class="c">x</div></>`)
    expect(hasWarnCall(output)).toBe(true)
    expect(output).toMatch(/"Fragment"/)
  })

  it('non-DOM (capitalized) root — injects warn', () => {
    const output = transform(`const Comp = (props) => <Card class="c">{props.children}</Card>`)
    expect(hasWarnCall(output)).toBe(true)
  })
})

describe('runtime import injection', () => {
  it('runtime import is injected exactly once when forwarding occurs', () => {
    const output = transform(
      `const Comp = (props) => <div class="c">{props.children}</div>`,
    )
    const occurrences = (output.match(new RegExp(RUNTIME, 'g')) ?? []).length
    expect(occurrences).toBe(1)
    expect(output).toContain('import { mergeClass as _mergeClass, mergeStyle as _mergeStyle }')
  })

  it('runtime import is NOT injected when nothing is forwarded', () => {
    const output = transform(
      `const Comp = () => <div class="c">x</div>`,
    )
    expect(output).not.toContain(RUNTIME)
    expect(output).not.toContain('mergeClass')
    expect(output).not.toContain('mergeStyle')
  })
})

import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, transform } from '../_helpers'

// Named function declarations (`function Card(props) { ... }`) are the canonical
// SolidJS component shape. They are visited by the plugin's
// `FunctionDeclaration` selector; the first parameter is inspected for a props
// binding (Identifier or AssignmentPattern), and the DIRECT `ReturnStatement`s
// of the body block are scanned for root JSX elements. Returns nested inside
// if/else/switch/try/catch/for blocks are NOT traversed. Each collected DOM
// root yields exactly one `_mergeClass(` (forwarding props.class) and one
// `_mergeStyle(` (forwarding props.style) call site.

describe('basic named function declarations', () => {
  it('forwards props.class on a self-closing div root', () => {
    const output = transform(
      `function Card(props) { return <div class="x"/> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"x"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards props.class on a div root that renders props.children', () => {
    const output = transform(
      `function Card(props) { return <div class="x">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"x"')
    expect(output).toContain('props.children')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards props.class with a null base when the root has no class attribute', () => {
    const output = transform(
      `function Card(props) { return <div>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(null, props.class)')
    expect(output).toContain('props.style')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards both class and style when the root carries both attributes', () => {
    const output = transform(
      `function Card(props) { return <div class="c" style={{ color: 'red' }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('color')
    expect(output).toContain('red')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('forwards a boolean class shorthand wrapping it as true', () => {
    const output = transform(
      `function Card(props) { return <div class>{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    // boolean shorthand `class` becomes _mergeClass(true, props.class)
    expect(output).toContain('_mergeClass(true,')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards a class given as a string expression container', () => {
    const output = transform(
      `function Card(props) { return <div class={'dyn'}>{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('dyn')
    expect(countMergeClassCalls(output)).toBe(1)
  })
})

describe('statements before the return statement', () => {
  it('forwards the root with variable declarations before the return', () => {
    const output = transform(
      `function Card(props) { const a = 1; const b = 2; return <div class="c">{a}{b}{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('const a = 1')
    expect(output).toContain('const b = 2')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards the root after a for-of loop', () => {
    const output = transform(
      `function Card(props) { for (const x of props.items) { console.log(x) } return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('for (const x of props.items)')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards the root after a while loop', () => {
    const output = transform(
      `function Card(props) { let i = 0; while (i < props.n) { i++ } return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('while (i < props.n)')
    expect(countMergeClassCalls(output)).toBe(1)
  })
})

describe('return patterns — early, conditional, multiple, nested', () => {
  it('early return inside an if-guard is skipped; only the direct final return is forwarded', () => {
    const output = transform(
      `function Card(props) { if (props.loading) return <div class="loading">{props.children}</div>; return <div class="card">{props.children}</div> }`,
    )
    // only the direct final return is forwarded; the if-guarded return is nested
    expect(output).toContain('_mergeClass("card"')
    expect(output).not.toContain('_mergeClass("loading"')
    expect(output).toContain('class="loading"')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('conditional (ternary) return forwards both DOM branches', () => {
    const output = transform(
      `function Card(props) { return props.cond ? <div class="a"/> : <div class="b"/> }`,
    )
    expect(output).toContain('_mergeClass("a"')
    expect(output).toContain('_mergeClass("b"')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(2)
  })

  it('multiple direct returns each forward their root', () => {
    const output = transform(
      `function Card(props) { return <div class="a"/>; return <div class="b"/> }`,
    )
    // both direct return statements are inspected, so both roots are forwarded
    expect(output).toContain('_mergeClass("a"')
    expect(output).toContain('_mergeClass("b"')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(2)
  })

  it('nested ternary return forwards all three DOM branches', () => {
    const output = transform(
      `function Card(props) { return props.a ? <div class="x"/> : props.b ? <div class="y"/> : <div class="z"/> }`,
    )
    expect(output).toContain('_mergeClass("x"')
    expect(output).toContain('_mergeClass("y"')
    expect(output).toContain('_mergeClass("z"')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(3)
  })

  it('logical AND return forwards the single DOM operand', () => {
    const output = transform(
      `function Card(props) { return props.cond && <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('logical OR return forwards the single DOM operand', () => {
    const output = transform(
      `function Card(props) { return props.fallback || <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('nullish coalescing return forwards the single DOM operand', () => {
    const output = transform(
      `function Card(props) { return props.val ?? <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })
})

describe('block-scoped returns that are NOT forwarded', () => {
  it('try/catch returns are nested — neither branch is forwarded', () => {
    const output = transform(
      `function Card(props) { try { return <div class="ok">{props.children}</div> } catch { return <div class="err">Error</div> } }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
    expect(output).not.toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('class="ok"')
    expect(output).toContain('class="err"')
  })

  it('switch returns are nested — neither case is forwarded', () => {
    const output = transform(
      `function Card(props) { switch (props.type) { case 'a': return <div class="a"/>; default: return <div class="b"/> } }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('class="a"')
    expect(output).toContain('class="b"')
  })

  it('returning null collects no DOM root — nothing is forwarded', () => {
    const output = transform(
      `function Card(props) { return null }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('null')
  })

  it('a function with no return statement forwards nothing', () => {
    const output = transform(
      `function Card(props) { console.log(props) }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('console.log')
  })
})

describe('function modifiers — async, generator, exports', () => {
  it('forwards props.class on an async function declaration, preserving async', () => {
    const output = transform(
      `async function Card(props) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toMatch(/async\s+function\s+Card/)
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards props.class on a generator function declaration, preserving the star', () => {
    const output = transform(
      `function* Card(props) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toMatch(/function\s*\*\s*Card/)
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards props.class on an async generator function declaration', () => {
    const output = transform(
      `async function* Card(props) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toMatch(/async\s+function\s*\*\s*Card/)
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards props.class on a named export function declaration', () => {
    const output = transform(
      `export function Card(props) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toMatch(/export\s+function\s+Card/)
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards props.class on a default-exported named function declaration', () => {
    const output = transform(
      `export default function Card(props) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toMatch(/export\s+default\s+function\s+Card/)
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards props.class on a default-exported anonymous function declaration', () => {
    const output = transform(
      `export default function(props) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toMatch(/export\s+default\s+function/)
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards props.class when props has a default parameter value', () => {
    const output = transform(
      `function Card(props = {}) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('props = {}')
    expect(countMergeClassCalls(output)).toBe(1)
  })
})

describe('typescript annotations on named function declarations', () => {
  it('forwards props.class with a named type annotation on props', () => {
    const output = transform(
      `function Card(props: CardProps) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('CardProps')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards props.class with a generic type parameter on the function', () => {
    const output = transform(
      `function Card<T>(props: Props<T>) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards props.class with a bounded generic type parameter', () => {
    const output = transform(
      `function Card<T extends { title: string }>(props: T) { return <div class="c">{props.title}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })
})

describe('nested functions and closures inside named components', () => {
  it('forwards the outer root and also forwards a nested named function with its own props param', () => {
    const output = transform(
      `function Card(props) { function Inner(p) { return <div class="inner">{p.children}</div> }; return <div class="card">{props.children}</div> }`,
    )
    // Card root forwarded against props.class
    expect(output).toContain('_mergeClass("card"')
    expect(output).toContain('props.class')
    // Inner (nested FunctionDeclaration with param p) is also visited and forwarded
    expect(output).toContain('_mergeClass("inner"')
    expect(output).toContain('p.class')
    expect(countMergeClassCalls(output)).toBe(2)
  })

  it('forwards a class that closes over a local variable, merging it with props.class', () => {
    const output = transform(
      `function Card(props) { const base = 'card-base'; return <div class={base}>{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('base')
    expect(output).toContain('card-base')
    expect(countMergeClassCalls(output)).toBe(1)
  })
})

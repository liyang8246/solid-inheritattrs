import { describe, expect, it } from 'vitest'
import { transform } from './_helpers'

/**
 * Multiple return statements / early returns.
 *
 * Observed behaviour (blackbox): the plugin only transforms a ReturnStatement
 * that is a DIRECT child of the component function's body block. Returns that
 * are nested inside `if` / `else` / `switch` / `for` / `try` / `catch` blocks
 * are NOT touched, and when nothing is transformed no runtime import is
 * injected. Each transformed root element yields exactly one `_mergeClass(`
 * call (forwarding `props.class`) and one `_mergeStyle(` call (forwarding
 * `props.style`).
 */
function countMergeClassCalls(output: string): number {
  return (output.match(/_mergeClass\s*\(/g) ?? []).length
}

function countMergeStyleCalls(output: string): number {
  return (output.match(/_mergeStyle\s*\(/g) ?? []).length
}

const RUNTIME = '@liyang8246/solid-attr-forward/runtime'

describe('multiple return statements / early returns', () => {
  it('early return + normal return: forwards only the direct (final) return', () => {
    // 2 root elements in source, but only the direct final return is forwarded.
    const output = transform(
      `function Card(props) { if (props.loading) return <div class="loading">Loading...</div>; return <div class="card">{props.children}</div> }`,
    )
    // Direct return is wrapped (class merged with props.class, style injected)
    expect(output).toContain('_mergeClass("card"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // Early return inside the `if` is left untouched
    expect(output).not.toContain('_mergeClass("loading"')
    expect(output).toContain('class="loading"')
    expect(output).not.toContain('class="card"')
    // Exactly one root forwarded => one mergeClass + one mergeStyle
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('three returns (two guards + final): forwards only the final direct return', () => {
    // 3 root elements in source; only the direct final return is forwarded.
    const output = transform(
      `function Card(props) { if (props.cond) return <div class="a">A</div>; if (props.cond2) return <div class="b">B</div>; return <div class="c">C</div> }`,
    )
    // Only "c" (direct return) is forwarded
    expect(output).toContain('_mergeClass("c"')
    expect(output).not.toContain('class="c"')
    // The two guarded returns keep their plain class attributes
    expect(output).toContain('class="a"')
    expect(output).toContain('class="b"')
    expect(output).not.toContain('_mergeClass("a"')
    expect(output).not.toContain('_mergeClass("b"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('guard clause: forwards only the direct return, not the guard return', () => {
    // 2 root elements; only the direct final return is forwarded.
    const output = transform(
      `function Card(props) { if (!props.data) return <div class="empty">No data</div>; return <div class="card">{props.data}</div> }`,
    )
    expect(output).toContain('_mergeClass("card"')
    expect(output).not.toContain('_mergeClass("empty"')
    expect(output).toContain('class="empty"')
    expect(output).not.toContain('class="card"')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('if/else returns: forwards neither branch (no direct return)', () => {
    // 2 root elements, both nested in if/else blocks => 0 forwarded.
    const output = transform(
      `function Card(props) { if (props.x) { return <div class="a">A</div> } else { return <div class="y">Y</div> } }`,
    )
    // Nothing is wrapped, no props forwarding, no runtime import at all
    expect(output).not.toContain('_mergeClass')
    expect(output).not.toContain('_mergeStyle')
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
    expect(output).not.toContain(RUNTIME)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    // Both branches keep their plain class attributes
    expect(output).toContain('class="a"')
    expect(output).toContain('class="y"')
  })

  it('switch returns: forwards neither case (no direct return)', () => {
    // 2 root elements, both inside switch cases => 0 forwarded.
    const output = transform(
      `function Card(props) { switch(props.type) { case 'a': return <div class="a">A</div>; default: return <div class="b">B</div> } }`,
    )
    expect(output).not.toContain('_mergeClass')
    expect(output).not.toContain('_mergeStyle')
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
    expect(output).not.toContain(RUNTIME)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).toContain('class="a"')
    expect(output).toContain('class="b"')
  })

  it('variable assignment then return: forwards nothing (return is an identifier)', () => {
    // The ternary JSX lives in a VariableDeclarator, not a return; `return el`
    // is an identifier return => 0 forwarded.
    const output = transform(
      `function Card(props) { const el = props.cond ? <div class="a"/> : <div class="b"/>; return el }`,
    )
    expect(output).not.toContain('_mergeClass')
    expect(output).not.toContain('_mergeStyle')
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
    expect(output).not.toContain(RUNTIME)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    // The JSX in the assignment is untouched, return statement unchanged
    expect(output).toContain('class="a"')
    expect(output).toContain('class="b"')
    expect(output).toContain('return el')
  })

  it('try/catch returns: forwards neither branch (no direct return)', () => {
    // 2 root elements, both nested in try/catch blocks => 0 forwarded.
    const output = transform(
      `function Card(props) { try { return <div class="ok">{props.data}</div> } catch { return <div class="err">Error</div> } }`,
    )
    expect(output).not.toContain('_mergeClass')
    expect(output).not.toContain('_mergeStyle')
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
    expect(output).not.toContain(RUNTIME)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).toContain('class="ok"')
    expect(output).toContain('class="err"')
  })

  it('loop early return + final direct return: forwards only the direct return', () => {
    // 2 root elements; the return inside `for > if` is nested, the final
    // return is direct => 1 forwarded.
    const output = transform(
      `function Card(props) { for (const x of props.items) { if (x.cond) return <div class="found">{x}</div> } return <div class="none">None</div> }`,
    )
    expect(output).toContain('_mergeClass("none"')
    expect(output).not.toContain('_mergeClass("found"')
    expect(output).toContain('class="found"')
    expect(output).not.toContain('class="none"')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('early return + direct ternary return: forwards both branches of the direct return only', () => {
    // 3 root elements in source; the early return is nested (skipped), the
    // direct ternary return has 2 branches => 2 forwarded.
    const output = transform(
      `function Card(props) { if (props.loading) return <div class="loading">L</div>; return props.cond ? <div class="a">A</div> : <div class="b">B</div> }`,
    )
    // Both branches of the direct ternary return are forwarded
    expect(output).toContain('_mergeClass("a"')
    expect(output).toContain('_mergeClass("b"')
    expect(output).not.toContain('class="a"')
    expect(output).not.toContain('class="b"')
    // The early return is left untouched
    expect(output).not.toContain('_mergeClass("loading"')
    expect(output).toContain('class="loading"')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(output).toContain(RUNTIME)
  })

  it('early return with class + direct return without class: forwards the classless direct return only', () => {
    // 2 root elements; only the direct return is forwarded. Its root has no
    // class, so mergeClass receives null plus props.class.
    const output = transform(
      `function Card(props) { if (props.x) return <div class="early">E</div>; return <div>{props.children}</div> }`,
    )
    // Direct return (no class attr) gets null + props.class / null + props.style
    expect(output).toContain('_mergeClass(null, props.class)')
    expect(output).toContain('_mergeStyle(null, props.style)')
    // The early return keeps its plain class
    expect(output).not.toContain('_mergeClass("early"')
    expect(output).toContain('class="early"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })
})

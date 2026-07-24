import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, RUNTIME, transform } from './_helpers'

function countMC(output: string): number {
  return (output.match(/mergeClass\(/g) ?? []).length
}

describe('non-JSX return values are handled gracefully', () => {
  it('does not crash and skips forwarding when the component returns null', () => {
    const output = transform(`function Card(props) { return null }`)
    expect(typeof output).toBe('string')
    expect(output.length).toBeGreaterThan(0)
    expect(output).not.toContain('mergeClass')
    expect(output).not.toContain('mergeStyle')
  })

  it('does not crash and skips forwarding when the component returns undefined', () => {
    const output = transform(`function Card(props) { return undefined }`)
    expect(typeof output).toBe('string')
    expect(output.length).toBeGreaterThan(0)
    expect(output).not.toContain('mergeClass')
    expect(output).not.toContain('mergeStyle')
  })

  it('does not crash and skips forwarding when the component returns a string', () => {
    const output = transform(`function Card(props) { return 'hello' }`)
    expect(typeof output).toBe('string')
    expect(output).toContain('hello')
    expect(output).not.toContain('mergeClass')
    expect(output).not.toContain('mergeStyle')
  })

  it('does not crash and skips forwarding when the component returns a number', () => {
    const output = transform(`function Card(props) { return 42 }`)
    expect(typeof output).toBe('string')
    expect(output).toContain('42')
    expect(output).not.toContain('mergeClass')
    expect(output).not.toContain('mergeStyle')
  })

  it('does not crash and skips forwarding when the component returns a variable (not JSX)', () => {
    const output = transform(`function Card(props) { return props.data }`)
    expect(typeof output).toBe('string')
    expect(output).toContain('props.data')
    expect(output).not.toContain('mergeClass')
    expect(output).not.toContain('mergeStyle')
  })

  it('does not crash and skips forwarding when the component has no return statement', () => {
    const output = transform(`function Card(props) { console.log(props); }`)
    expect(typeof output).toBe('string')
    expect(output).toContain('console.log')
    expect(output).not.toContain('mergeClass')
    expect(output).not.toContain('mergeStyle')
  })

  it('forwards class on the JSX branch of a ternary whose else branch is null', () => {
    const output = transform(
      `function Card(props) { return props.cond ? <div class="x"/> : null }`,
    )
    expect(typeof output).toBe('string')
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"x"')
    // Only one JSX branch exists, so exactly one mergeClass call.
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards class on the JSX branch when null comes first in the ternary', () => {
    const output = transform(
      `function Card(props) { return props.cond ? null : <div class="x"/> }`,
    )
    expect(typeof output).toBe('string')
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"x"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards class on the JSX branch of a ternary with a string fallback', () => {
    const output = transform(
      `function Card(props) { return props.cond ? <div class="x"/> : 'fallback' }`,
    )
    expect(typeof output).toBe('string')
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"x"')
    expect(output).toContain('fallback')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('does not crash on an early-return JSX followed by a trailing null return', () => {
    const output = transform(
      `function Card(props) { if (props.cond) return <div class="x"/>; return null }`,
    )
    expect(typeof output).toBe('string')
    expect(output).toContain('props.cond')
    expect(output).toContain('"x"')
    // The plugin examines the trailing `return null` (no JSX) and does not
    // traverse into the if-block, so forwarding is skipped entirely.
    expect(output).not.toContain('mergeClass')
    expect(countMergeClassCalls(output)).toBe(0)
  })

  it('forwards class on every JSX branch of a nested ternary with a null terminal', () => {
    const output = transform(
      `function Card(props) { return props.cond ? <div class="x"/> : props.cond2 ? <span class="y"/> : null }`,
    )
    expect(typeof output).toBe('string')
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"x"')
    expect(output).toContain('"y"')
    // Two JSX branches (div + span), so exactly two mergeClass calls.
    expect(countMergeClassCalls(output)).toBe(2)
  })
})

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

/**
 * Deeply nested ternary chains and logical expressions.
 *
 * Observed contract (blackbox): each root DOM element that the plugin
 * forwards yields exactly one `_mergeClass(` call (forwarding props.class)
 * and one `_mergeStyle(` call (forwarding props.style). Root elements are
 * collected recursively from ConditionalExpression (both consequent +
 * alternate) and LogicalExpression (both operands). A JSXFragment in ANY
 * root position (including ternary/logical branches) causes the plugin to
 * THROW a compile-time error, and nested (non-root) elements are left
 * untouched. This file exercises deep nesting of those patterns and
 * asserts precise merge-call counts.
 */
describe('deeply nested ternary chains and logical expressions', () => {
  it('two-level ternary: forwards all three button branches', () => {
    // 3 root DOM elements (3 buttons), one per branch => 3 forwarded.
    const output = transform(
      `function Button(props) {
        return props.variant === 'primary'
          ? <button class="btn-primary">Click</button>
          : props.variant === 'secondary'
            ? <button class="btn-secondary">Click</button>
            : <button class="btn-default">Click</button>
      }`,
    )
    expect(output).toContain('_mergeClass("btn-primary"')
    expect(output).toContain('_mergeClass("btn-secondary"')
    expect(output).toContain('_mergeClass("btn-default"')
    // The original class="..." attribute form is replaced on every root.
    expect(output).not.toContain('class="btn-primary"')
    expect(output).not.toContain('class="btn-secondary"')
    expect(output).not.toContain('class="btn-default"')
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    expect(output).toContain('_mergeStyle(null, props.style)')
    expect(countMergeClassCalls(output)).toBe(3)
    expect(countMergeStyleCalls(output)).toBe(3)
    expect(output).toContain(RUNTIME)
  })

  it('three-level ternary: forwards all four size branches', () => {
    // 4 root DOM elements (4 spans), one per branch => 4 forwarded.
    const output = transform(
      `function Size(props) {
        return props.size === 's'
          ? <span class="size-sm">S</span>
          : props.size === 'm'
            ? <span class="size-md">M</span>
            : props.size === 'l'
              ? <span class="size-lg">L</span>
              : <span class="size-xl">XL</span>
      }`,
    )
    expect(output).toContain('_mergeClass("size-sm"')
    expect(output).toContain('_mergeClass("size-md"')
    expect(output).toContain('_mergeClass("size-lg"')
    expect(output).toContain('_mergeClass("size-xl"')
    expect(output).not.toContain('class="size-sm"')
    expect(output).not.toContain('class="size-md"')
    expect(output).not.toContain('class="size-lg"')
    expect(output).not.toContain('class="size-xl"')
    expect(countMergeClassCalls(output)).toBe(4)
    expect(countMergeStyleCalls(output)).toBe(4)
    expect(output).toContain(RUNTIME)
  })

  it('nested ternary inside ternary (2x2 grid): forwards all four cells', () => {
    // 4 root DOM elements: active+header(th), active(td), inactive+header(th),
    // inactive(td) => 4 forwarded.
    const output = transform(
      `function Cell(props) {
        return props.active
          ? (props.header
              ? <th class="cell-active-header">H</th>
              : <td class="cell-active">A</td>)
          : (props.header
              ? <th class="cell-inactive-header">IH</th>
              : <td class="cell-inactive">IA</td>)
      }`,
    )
    expect(output).toContain('_mergeClass("cell-active-header"')
    expect(output).toContain('_mergeClass("cell-active"')
    expect(output).toContain('_mergeClass("cell-inactive-header"')
    expect(output).toContain('_mergeClass("cell-inactive"')
    expect(countMergeClassCalls(output)).toBe(4)
    expect(countMergeStyleCalls(output)).toBe(4)
    expect(output).toContain(RUNTIME)
  })

  it('logical AND: forwards the single root overlay, leaves nested children alone', () => {
    // 1 root DOM element (overlay div); spinner + text are nested => 1 forwarded.
    const output = transform(
      `function Loader(props) {
        return props.loading && (
          <div class="loading-overlay">
            <div class="spinner" />
            <p class="loading-text">Loading...</p>
          </div>
        )
      }`,
    )
    expect(output).toContain('_mergeClass("loading-overlay"')
    expect(output).not.toContain('class="loading-overlay"')
    // Nested elements are NOT roots: keep their plain class attributes untouched.
    expect(output).toContain('class="spinner"')
    expect(output).toContain('class="loading-text"')
    expect(output).not.toContain('_mergeClass("spinner"')
    expect(output).not.toContain('_mergeClass("loading-text"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('logical OR fallback: forwards the JSX operand of ||', () => {
    // 1 root DOM element (empty div) on the right of || => 1 forwarded.
    const output = transform(
      `function Content(props) {
        return props.children || (
          <div class="empty">
            <p class="empty-title">No content</p>
            <p class="empty-hint">Add something to get started</p>
          </div>
        )
      }`,
    )
    expect(output).toContain('_mergeClass("empty"')
    expect(output).not.toContain('class="empty"')
    expect(output).toContain('class="empty-title"')
    expect(output).toContain('class="empty-hint"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('nullish coalescing: forwards the JSX operand of ??', () => {
    // 1 root DOM element (placeholder div) on the right of ?? => 1 forwarded.
    const output = transform(
      `function Message(props) {
        return props.content ?? (
          <div class="placeholder">
            <span class="placeholder-icon">?</span>
            <span class="placeholder-text">No message</span>
          </div>
        )
      }`,
    )
    expect(output).toContain('_mergeClass("placeholder"')
    expect(output).not.toContain('class="placeholder"')
    expect(output).toContain('class="placeholder-icon"')
    expect(output).toContain('class="placeholder-text"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('mixed ternary + logical AND: forwards both JSX branches', () => {
    // consequent = <div class="banner-a"> (1 root)
    // alternate  = props.fallback && <div class="banner-b"> (logical, 1 root)
    // => 2 forwarded.
    const output = transform(
      `function Banner(props) {
        return props.cond
          ? <div class="banner-a">A</div>
          : props.fallback && <div class="banner-b">B</div>
      }`,
    )
    expect(output).toContain('_mergeClass("banner-a"')
    expect(output).toContain('_mergeClass("banner-b"')
    expect(output).not.toContain('class="banner-a"')
    expect(output).not.toContain('class="banner-b"')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(output).toContain(RUNTIME)
  })

  it('ternary with a function-call branch: forwards only the direct JSX branch', () => {
    // consequent = renderCustom(props) (CallExpression, no static JSX) => 0
    // alternate  = <article class="article-default"> (JSX) => 1
    // => 1 forwarded. The plugin does not traverse into call results.
    const output = transform(
      `function Article(props) {
        return props.variant === 'custom'
          ? renderCustom(props)
          : (
            <article class="article-default">
              <h1 class="article-title">{props.title}</h1>
              <div class="article-body">{props.children}</div>
            </article>
          )
      }`,
    )
    expect(output).toContain('_mergeClass("article-default"')
    expect(output).not.toContain('class="article-default"')
    // Nested elements keep their plain class attributes.
    expect(output).toContain('class="article-title"')
    expect(output).toContain('class="article-body"')
    // The call expression is preserved verbatim, not transformed.
    expect(output).toContain('renderCustom(props)')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('ternary where one branch is a Fragment: throws because Fragment is a non-DOM root', () => {
    // consequent = <section class="section-main"> (DOM root)
    // alternate = <>...two divs...</> (Fragment, a non-DOM root)
    // The plugin throws on any Fragment in a root position (including ternary
    // branches), so the whole transform fails at compile time.
    const code = `function Section(props) {
      return props.cond
        ? <section class="section-main">{props.children}</section>
        : (
          <>
            <div class="section-empty1">No data</div>
            <div class="section-empty2">Add some</div>
          </>
        )
    }`
    expect(() => transform(code)).toThrow(/Fragment/)
  })

  it('ternary with deeply nested JSX per branch: forwards only the outer roots', () => {
    // 2 root DOM elements (the full div + the compact section). All inner
    // elements are nested children => 2 forwarded.
    const output = transform(
      `function Layout(props) {
        return props.layout === 'full'
          ? (
            <div class="layout-full">
              <header class="layout-header">{props.title}</header>
              <main class="layout-body">{props.children}</main>
              <footer class="layout-footer">{props.copyright}</footer>
            </div>
          )
          : (
            <section class="layout-compact">
              <h2 class="compact-title">{props.title}</h2>
              <div class="compact-content">{props.children}</div>
              <small class="compact-copy">{props.copyright}</small>
            </section>
          )
      }`,
    )
    expect(output).toContain('_mergeClass("layout-full"')
    expect(output).toContain('_mergeClass("layout-compact"')
    expect(output).not.toContain('class="layout-full"')
    expect(output).not.toContain('class="layout-compact"')
    // Every nested child keeps its plain class attribute (not a root).
    expect(output).toContain('class="layout-header"')
    expect(output).toContain('class="layout-body"')
    expect(output).toContain('class="layout-footer"')
    expect(output).toContain('class="compact-title"')
    expect(output).toContain('class="compact-content"')
    expect(output).toContain('class="compact-copy"')
    expect(output).not.toContain('_mergeClass("layout-header"')
    expect(output).not.toContain('_mergeClass("compact-title"')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(output).toContain(RUNTIME)
  })

  it('chain of logical AND: forwards only the terminal JSX operand', () => {
    // Parsed as (((a && b) && c) && <div>). Only the rightmost operand is a
    // JSX element => 1 root forwarded. The boolean operands contribute nothing.
    const output = transform(
      `function Guarded(props) {
        return props.a && props.b && props.c && (
          <div class="guarded-deep">
            <span class="guarded-label">All true</span>
            <p class="guarded-detail">{props.detail}</p>
          </div>
        )
      }`,
    )
    expect(output).toContain('_mergeClass("guarded-deep"')
    expect(output).not.toContain('class="guarded-deep"')
    expect(output).toContain('class="guarded-label"')
    expect(output).toContain('class="guarded-detail"')
    expect(output).not.toContain('_mergeClass("guarded-label"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('deeply mixed nested ternary + logical: forwards all four branches', () => {
    // consequent = nested ternary: span + div => 2 roots
    // alternate  = nested ternary: <div class="mode-view"> (1) + logical
    //             `props.fallback && <section>` (1) => 2 roots
    // => 4 forwarded total.
    const output = transform(
      `function Mode(props) {
        return props.mode === 'edit'
          ? (props.inline
              ? <span class="mode-edit-inline">Edit</span>
              : <div class="mode-edit-block">Edit</div>)
          : (props.mode === 'view'
              ? <div class="mode-view">View</div>
              : props.fallback && <section class="mode-fallback">FB</section>)
      }`,
    )
    expect(output).toContain('_mergeClass("mode-edit-inline"')
    expect(output).toContain('_mergeClass("mode-edit-block"')
    expect(output).toContain('_mergeClass("mode-view"')
    expect(output).toContain('_mergeClass("mode-fallback"')
    expect(output).not.toContain('class="mode-edit-inline"')
    expect(output).not.toContain('class="mode-view"')
    expect(countMergeClassCalls(output)).toBe(4)
    expect(countMergeStyleCalls(output)).toBe(4)
    expect(output).toContain(RUNTIME)
  })

  it('arrow function with a two-level nested ternary: forwards all three branches', () => {
    // Arrow expression body, 3 root spans across the ternary chain => 3 forwarded.
    const output = transform(
      `const Badge = (props) =>
        props.tone === 'success'
          ? <span class="badge-success">OK</span>
          : props.tone === 'warn'
            ? <span class="badge-warn">!</span>
            : <span class="badge-info">i</span>`,
    )
    expect(output).toContain('_mergeClass("badge-success"')
    expect(output).toContain('_mergeClass("badge-warn"')
    expect(output).toContain('_mergeClass("badge-info"')
    expect(output).not.toContain('class="badge-success"')
    expect(output).not.toContain('class="badge-warn"')
    expect(output).not.toContain('class="badge-info"')
    expect(countMergeClassCalls(output)).toBe(3)
    expect(countMergeStyleCalls(output)).toBe(3)
    expect(output).toContain(RUNTIME)
  })

  it('logical AND whose right operand is a Fragment: throws because Fragment is a non-DOM root', () => {
    // consequent = <div class="optional-a"> (DOM root)
    // alternate  = props.showEmpty && <>empty</> (logical, right = Fragment)
    // The Fragment in a root position causes the plugin to throw at compile
    // time, so the whole transform fails.
    const code = `function Optional(props) {
      return props.cond
        ? <div class="optional-a">A</div>
        : props.showEmpty && <>empty</>
    }`
    expect(() => transform(code)).toThrow(/Fragment/)
  })
})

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

// Counts injected mergeClass(...) call sites in the transformed output.
// Each forwarded `class` attribute yields exactly one call; the runtime
// import line uses `mergeClass as _mergeClass` (no `(`) so it is excluded
// from the count, and `mergeStyle(` never matches `mergeClass(`.
describe('logical expression returns (&&, ||, ??)', () => {
  // The plugin only collects JSX from the RIGHT operand of a LogicalExpression;
  // the left operand is never traversed. These tests pin that behavior.

  it('1. props.x && <div class="c"/> forwards class once', () => {
    const output = transform(
      `function C(props) { return props.x && <div class="c">{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(1)
  })

  it('2. props.x || <div class="c"/> forwards class once', () => {
    const output = transform(
      `function C(props) { return props.x || <div class="c">{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(1)
  })

  it('3. props.x ?? <div class="c"/> forwards class once', () => {
    const output = transform(
      `function C(props) { return props.x ?? <div class="c">{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(1)
  })

  it('4. chain of && collects only the rightmost <div/>', () => {
    const output = transform(
      `function C(props) { return props.a && props.b && <div class="c">{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(1)
  })

  it('5. chain of || collects only the rightmost <div/>', () => {
    const output = transform(
      `function C(props) { return props.a || props.b || <div class="c">{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(1)
  })

  it('6. mixed && then || collects only the right of ||', () => {
    const output = transform(
      `function C(props) { return props.a && props.b || <div class="c">{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(1)
  })

  it('7. chain of ?? collects only the rightmost <div/>', () => {
    const output = transform(
      `function C(props) { return props.a ?? props.b ?? <div class="c">{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(1)
  })

  it('8. && with non-boolean (truthy) left operand still forwards', () => {
    const output = transform(
      `function C(props) { return props.value && <div class="a">{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(1)
  })

  it('9. ternary whose condition is a logical expression forwards both branches', () => {
    const output = transform(
      `function C(props) { return props.cond && props.x ? <div class="a"/> : <div class="b"/> }`,
    )
    expect(countMC(output)).toBe(2)
  })

  it('10. && whose right is a parenthesized ternary forwards both branches', () => {
    const output = transform(
      `function C(props) { return props.a && (props.b ? <div class="x"/> : <div class="y"/>) }`,
    )
    expect(countMC(output)).toBe(2)
  })

  it('11. && whose right is a parenthesized <div/> forwards once', () => {
    const output = transform(
      `function C(props) { return props.a && (<div class="c">{props.children}</div>) }`,
    )
    expect(countMC(output)).toBe(1)
  })

  it('12. (a && <div/a>) || <div/b/> collects only <div/b/>', () => {
    const output = transform(
      `function C(props) { return props.a && <div class="a"/> || <div class="b"/> }`,
    )
    expect(countMC(output)).toBe(1)
  })

  it('13. && with string right operand produces no mergeClass', () => {
    const output = transform(
      `function C(props) { return props.a && 'string' }`,
    )
    expect(countMC(output)).toBe(0)
  })

  it('14. && with null right operand produces no mergeClass', () => {
    const output = transform(
      `function C(props) { return props.a && null }`,
    )
    expect(countMC(output)).toBe(0)
  })

  it('15. && with call expression right operand produces no mergeClass', () => {
    const output = transform(
      `function C(props) { return props.a && fn() }`,
    )
    expect(countMC(output)).toBe(0)
  })

  it('16. && with array literal right operand produces no mergeClass', () => {
    const output = transform(
      `function C(props) { return props.a && [1, 2, 3] }`,
    )
    expect(countMC(output)).toBe(0)
  })

  it('17. arrow with expression body and && forwards once', () => {
    const output = transform(
      `const C = (props) => props.x && <div class="c">{props.children}</div>`,
    )
    expect(countMC(output)).toBe(1)
  })

  it('18. arrow with expression body and || forwards once', () => {
    const output = transform(
      `const C = (props) => props.x || <div class="c">{props.children}</div>`,
    )
    expect(countMC(output)).toBe(1)
  })

  it('19. block-body function with && return forwards once', () => {
    const output = transform(
      `function C(props) { return props.x && <div class="c"/> }`,
    )
    expect(countMC(output)).toBe(1)
  })

  it('20. && with Fragment right operand throws on top-level component', () => {
    expect(() =>
      transform(`function C(props) { return props.x && <><span/><span/></> }`),
    ).toThrow(/Fragment/)
  })
})

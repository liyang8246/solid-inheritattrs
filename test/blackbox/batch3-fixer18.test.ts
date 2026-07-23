import { describe, expect, it } from 'vitest'
import { transform } from './_helpers'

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

function countMergeClassCalls(output: string): number {
  return (output.match(/_mergeClass\s*\(/g) ?? []).length
}

function countMergeStyleCalls(output: string): number {
  return (output.match(/_mergeStyle\s*\(/g) ?? []).length
}

const RUNTIME = '@liyang8246/solid-attr-forward/runtime'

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

import { describe, expect, it } from 'vitest'
import { transform } from './_helpers'

function countMergeClassCalls(output: string): number {
  return (output.match(/mergeClass\s*\(/g) ?? []).length
}

function countMergeStyleCalls(output: string): number {
  return (output.match(/mergeStyle\s*\(/g) ?? []).length
}

// This batch probes two hard cases for compile-time root-element detection:
//
// 1. VARIABLE ASSIGNMENT BEFORE RETURN. The plugin's contract (per the spec)
//    is to find the root JSX element *in the return statement*. When a
//    component stashes its JSX in a `const`/`let` and then does `return el`,
//    the return argument is a bare Identifier — not a JSXElement/ternary/
//    logical. Resolving that identifier back to its JSX initializer would
//    require scope analysis the plugin does not perform, so forwarding is
//    expected to be skipped.
//
// 2. DYNAMIC (POLYMORPHIC) TAGS. A capitalised JSX tag like `<Tag>` is, by
//    JSX convention, a *component reference*. However the plugin does NOT
//    filter root elements by tag case — it forwards onto ANY returned
//    JSXElement regardless of whether the tag is lowercase or capitalised,
//    and without statically resolving `const Tag = 'div'`. For string-bound
//    DOM tags this is correct (the runtime element really is a div); for a
//    true component the forwarded class/style simply become child props.

describe('variable assignment before return is not traced to its JSX', () => {
  it('does not forward when JSX is assigned to a const and returned by name', () => {
    const output = transform(
      `function Card(props) { const el = <div class="card">{props.children}</div>; return el }`,
    )
    // The return is a bare Identifier (`el`); the plugin only inspects the
    // return argument and does not resolve the binding -> no forwarding.
    expect(countMergeClassCalls(output)).toBe(0)
    expect(output).not.toContain('props.class')
    // Original class string is left verbatim.
    expect(output).toContain('class="card"')
  })

  it('does not forward for an arrow with a block body that returns a JSX variable', () => {
    const output = transform(
      `const Card = (props) => { const el = <div class="card">{props.children}</div>; return el }`,
    )
    // Same indirection via an arrow function's block body.
    expect(countMergeClassCalls(output)).toBe(0)
    expect(output).not.toContain('props.class')
    expect(output).toContain('class="card"')
  })

  it('does not forward for if/else assignment to a let variable', () => {
    const output = transform(
      `function Card(props) { let el; if (props.cond) { el = <div class="a"/> } else { el = <div class="b"/> }; return el }`,
    )
    // `return el` is an Identifier; neither branch becomes a detected root.
    expect(countMergeClassCalls(output)).toBe(0)
    expect(output).not.toContain('props.class')
    // Both branch class strings survive untouched.
    expect(output).toContain('class="a"')
    expect(output).toContain('class="b"')
    // props.cond from the source is fine; props.class must not appear.
    expect(output).toContain('props.cond')
  })

  it('does not forward when a ternary of JSX is held in a variable before return', () => {
    const output = transform(
      `function Card(props) { const el = props.cond ? <div class="a"/> : <div class="b"/>; return el }`,
    )
    // Even though the variable *holds* a ternary of JSX, the return statement
    // itself returns an Identifier. The plugin does not resolve the binding.
    expect(countMergeClassCalls(output)).toBe(0)
    expect(output).not.toContain('props.class')
    expect(output).toContain('class="a"')
    expect(output).toContain('class="b"')
    expect(output).toContain('props.cond')
  })

  it('does not forward for a nested ternary held in a variable before return', () => {
    const output = transform(
      `function Card(props) { const el = props.a ? (props.b ? <div class="ab"/> : <div class="a"/>) : <div class="none"/>; return el }`,
    )
    // Three candidate JSX elements, all buried in a variable initializer
    // that the return only references by name -> none become roots.
    expect(countMergeClassCalls(output)).toBe(0)
    expect(output).not.toContain('props.class')
    expect(output).toContain('class="ab"')
    expect(output).toContain('class="none"')
  })

  it('does not forward when the variable JSX uses a complex class expression', () => {
    const output = transform(
      `function Card(props) { const el = <div class={props.theme === 'dark' ? 'dark' : 'light'}>{props.children}</div>; return el }`,
    )
    // return is an Identifier -> not traced -> no mergeClass injected.
    expect(countMergeClassCalls(output)).toBe(0)
    expect(output).not.toContain('props.class')
    // The complex class expression is preserved verbatim.
    expect(output).toContain('props.theme')
    expect(output).toContain('\'dark\'')
    expect(output).toContain('\'light\'')
  })

  it('does not forward style either when JSX is held in a variable', () => {
    const output = transform(
      `function Card(props) { const el = <div style={{ color: 'red' }}>{props.children}</div>; return el }`,
    )
    // Same indirection defeats style forwarding as well as class forwarding.
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(output).not.toContain('props.style')
    expect(output).not.toContain('props.class')
    // The inline style object survives untouched.
    expect(output).toContain('color')
    expect(output).toContain('\'red\'')
  })
})

describe('contrast: a direct ternary in the return IS forwarded', () => {
  it('forwards onto both branches of a ternary returned directly (no variable)', () => {
    const output = transform(
      `function Card(props) { return props.cond ? <div class="a"/> : <div class="b"/> }`,
    )
    // When the ternary is the return argument itself (not hidden behind a
    // variable), both branches are detected as root elements -> forwarded.
    // This contrast establishes that it is the variable indirection above
    // that defeats detection, not the ternary shape.
    expect(countMergeClassCalls(output)).toBe(2)
    expect(output).toContain('_mergeClass("a"')
    expect(output).toContain('_mergeClass("b"')
    expect(output).toContain('props.class')
    expect(output).toContain('@liyang8246/solid-attr-forward/runtime')
  })
})

describe('multiple JSX variables: only the returned wrapper root is forwarded', () => {
  it('forwards the returned wrapper but leaves sibling JSX variables alone', () => {
    const output = transform(
      `function Card(props) { const header = <header class="hdr">Title</header>; const body = <main class="body">{props.children}</main>; return <div class="container">{header}{body}</div> }`,
    )
    // The return's root is <div class="container"> -> forwarded.
    expect(output).toContain('_mergeClass("container"')
    expect(output).toContain('props.class')
    // The variable-assigned <header>/<main> live in the function body, not
    // the return, so they are NOT root elements -> not forwarded.
    expect(output).toContain('class="hdr"')
    expect(output).toContain('class="body"')
    expect(output).not.toContain('_mergeClass("hdr"')
    expect(output).not.toContain('_mergeClass("body"')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards the container but not JSX pushed into an array', () => {
    const output = transform(
      `function Card(props) { const content = []; if (props.a) content.push(<div class="a"/>); if (props.b) content.push(<div class="b"/>); return <div class="container">{content}</div> }`,
    )
    // The return root is <div class="container"> -> forwarded.
    expect(output).toContain('_mergeClass("container"')
    expect(output).toContain('props.class')
    // The pushed <div class="a/b"/> sit inside CallExpression statements,
    // not the return root -> not forwarded.
    expect(output).toContain('class="a"')
    expect(output).toContain('class="b"')
    expect(output).not.toContain('_mergeClass("a"')
    expect(output).not.toContain('_mergeClass("b"')
    expect(countMergeClassCalls(output)).toBe(1)
  })
})

// Capitalised JSX tags (<Tag>, <Box>, ...) are component references by JSX
// convention, NOT DOM elements. Per the spec, a non-DOM root causes the plugin
// to throw a compile-time error rather than forward class/style. The plugin
// does not statically resolve `const Tag = 'div'` to recover a DOM tag — any
// capitalised root is treated as a component and rejected. The tests below
// confirm the transform throws for these polymorphic-tag patterns.

describe('dynamic (polymorphic) tag names: capitalised roots are non-DOM and throw', () => {
  it('throws for a capitalised <Tag> bound to a string literal', () => {
    // `<Tag>` is capitalised -> component root -> the plugin throws instead of
    // forwarding, even though `Tag` is statically bound to the DOM string 'div'.
    expect(() =>
      transform(
        `function Card(props) { const Tag = 'div'; return <Tag class="dynamic">{props.children}</Tag> }`,
      ),
    ).toThrow(/non-DOM/)
  })

  it('throws for a capitalised <Tag> backed by a runtime fallback expression', () => {
    // Even with a runtime fallback (props.as || 'div'), `<Tag>` is still a
    // capitalised -> component root -> throws.
    expect(() =>
      transform(
        `function Card(props) { const Tag = props.as || 'div'; return <Tag class="dynamic">{props.children}</Tag> }`,
      ),
    ).toThrow(/non-DOM/)
  })

  it('throws for a computed tag reassigned through an intermediate variable', () => {
    // Two hops of indirection (`tag` -> `Tag`); `<Tag>` remains a capitalised
    // component root -> throws.
    expect(() =>
      transform(
        `function Card(props) { const tag = props.href ? 'a' : 'button'; const Tag = tag; return <Tag class="btn">{props.children}</Tag> }`,
      ),
    ).toThrow(/non-DOM/)
  })

  it('throws for a capitalised tag bound to a component', () => {
    // `<Box>` is a capitalised component root -> throws, regardless of whether
    // Box is a real component or anything else.
    expect(() =>
      transform(
        `import { Box } from './Box'; function Card(props) { return <Box class="b">{props.children}</Box> }`,
      ),
    ).toThrow(/non-DOM/)
  })
})

describe('delegation to a helper function returning JSX', () => {
  it('forwards the helper root but not the wrapper that calls it', () => {
    const output = transform(
      `function getEl(props) { return <div class="card">{props.children}</div> } const Card = (props) => { return getEl(props) }`,
    )
    // getEl is its own component function with a direct JSXElement return ->
    // its root <div class="card"> is forwarded.
    expect(output).toContain('_mergeClass("card"')
    expect(output).toContain('props.class')
    expect(output).toContain('@liyang8246/solid-attr-forward/runtime')
    // Card returns a CallExpression (getEl(props)), not JSX/ternary/logical
    // -> no root element detectable -> Card itself is not forwarded.
    expect(output).toContain('getEl(props)')
    // Exactly one forwarding site (getEl only).
    expect(countMergeClassCalls(output)).toBe(1)
  })
})

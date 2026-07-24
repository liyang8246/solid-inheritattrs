import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, transform } from './_helpers'

// A Fragment (<>...</> or <Fragment>) is NOT a DOM element — it renders no
// node, so `class`/`style` cannot attach to it. The plugin's contract is to
// merge onto the "root DOM element". When the root is a Fragment there is no
// such element, so the plugin throws a compile-time error rather than
// guessing (e.g. applying to the first child, which would be surprising and
// often wrong). These tests probe that the plugin throws — across the full
// range of Fragment root shapes — instead of silently skipping or mangling.

describe('fragment roots (<>...</>)', () => {
  it('throws when the root is a fragment with two children', () => {
    expect(() =>
      transform(`function Card(props) { return <><div class="a">A</div><div class="b">B</div></> }`),
    ).toThrow(/Fragment/)
  })

  it('throws for a lone fragment child instead of promoting it to the merge root', () => {
    expect(() =>
      transform(`function Card(props) { return <><div class="a">A</div></> }`),
    ).toThrow(/Fragment/)
  })

  it('throws when the root is a fragment with three children', () => {
    expect(() =>
      transform(`function Card(props) { return <><span>1</span><span>2</span><span>3</span></> }`),
    ).toThrow(/Fragment/)
  })

  it('throws when a fragment wraps only props.children', () => {
    expect(() =>
      transform(`function Card(props) { return <>{props.children}</> }`),
    ).toThrow(/Fragment/)
  })

  it('throws when the root is a fragment containing only text', () => {
    expect(() =>
      transform(`function Card(props) { return <>text content</> }`),
    ).toThrow(/Fragment/)
  })

  it('throws before injecting the runtime import when the root is a fragment', () => {
    // Throwing means no transformation occurs, so the runtime helper import is
    // never emitted and neither helper name appears anywhere in the output.
    expect(() =>
      transform(`function Card(props) { return <><div class="a">A</div><div class="b">B</div></> }`),
    ).toThrow(/Fragment/)
  })

  it('throws when a fragment contains a conditional child', () => {
    expect(() =>
      transform(`function Card(props) { return <><div class="a">A</div>{props.show && <div class="b">B</div>}</> }`),
    ).toThrow(/Fragment/)
  })

  it('throws for an arrow function returning a fragment', () => {
    expect(() =>
      transform(`const Card = (props) => <><div class="x">{props.children}</div></>`),
    ).toThrow(/Fragment/)
  })

  it('throws for a nested fragment (fragment inside fragment)', () => {
    expect(() =>
      transform(`function Card(props) { return <><><div class="x"/></></> }`),
    ).toThrow(/Fragment/)
  })

  it('throws for a fragment root with a styled child', () => {
    expect(() =>
      transform(`function Card(props) { return <><div style={{ color: 'red' }}>A</div></> }`),
    ).toThrow(/Fragment/)
  })
})

describe('explicit <Fragment> roots', () => {
  it('does not treat an explicit Fragment element as a DOM root', () => {
    // <Fragment> is a component, not a DOM element — the plugin throws rather
    // than attaching class/style to it or guessing at a child element.
    expect(() =>
      transform(`import { Fragment } from 'solid-js'; function Card(props) { return <Fragment><div class="x"/></Fragment> }`),
    ).toThrow(/Fragment/)
  })

  it('does not add a class attribute onto the <Fragment> element itself', () => {
    // Throwing means no class/style attribute is ever injected onto the
    // <Fragment> element.
    expect(() =>
      transform(`import { Fragment } from 'solid-js'; function Card(props) { return <Fragment><span>hi</span></Fragment> }`),
    ).toThrow(/Fragment/)
  })
})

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
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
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
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    // Card returns a CallExpression (getEl(props)), not JSX/ternary/logical
    // -> no root element detectable -> Card itself is not forwarded.
    expect(output).toContain('getEl(props)')
    // Exactly one forwarding site (getEl only).
    expect(countMergeClassCalls(output)).toBe(1)
  })
})

// These tests target the content and format of the compile-time error
// messages the plugin throws when a top-level component function returns a
// non-DOM root (a component tag or a Fragment). Only top-level functions
// throw; the error must name the component and the offending tag(s).

describe('error messages for non-DOM roots', () => {
  describe('component name is extracted into the error', () => {
    it('uses the FunctionDeclaration name', () => {
      expect(() => transform('function MyCard(props) { return <Show /> }')).toThrow(/Component "MyCard"/)
    })

    it('uses the VariableDeclarator name for an arrow function', () => {
      expect(() => transform('const MyCard = (props) => <Show />')).toThrow(/Component "MyCard"/)
    })

    it('uses the VariableDeclarator name for a function expression', () => {
      expect(() => transform('const MyCard = function(props) { return <Show /> }')).toThrow(/Component "MyCard"/)
    })

    it('labels an anonymous default export function as "default export"', () => {
      expect(() => transform('export default function(props) { return <Show /> }')).toThrow(/Component "default export"/)
    })

    it('labels a default export arrow function as "default export"', () => {
      expect(() => transform('export default (props) => <Show />')).toThrow(/Component "default export"/)
    })

    it('uses the named export function name', () => {
      expect(() => transform('export function MyComp(props) { return <Show /> }')).toThrow(/Component "MyComp"/)
    })
  })

  describe('offending tag name is included in the error', () => {
    it('lists the capitalized tag for a SolidJS component root', () => {
      expect(() => transform('function Card(props) { return <Show /> }')).toThrow(/<Show>/)
    })

    it('lists every non-DOM tag across ternary branches', () => {
      const code = 'function Card(props) { return props.cond ? <Show /> : <For /> }'
      expect(() => transform(code)).toThrow(/<Show>/)
      expect(() => transform(code)).toThrow(/<For>/)
    })

    it('renders a JSXMemberExpression tag as dotted path', () => {
      expect(() => transform('function Card(props) { return <Foo.Bar /> }')).toThrow(/<Foo\.Bar>/)
    })

    it('lists a user-defined capitalized component tag', () => {
      expect(() => transform('function Card(props) { return <MyWidget /> }')).toThrow(/<MyWidget>/)
    })
  })

  describe('error message format', () => {
    it('is prefixed with the [solid-inheritattrs] marker', () => {
      expect(() => transform('function Card(props) { return <Show /> }')).toThrow(/\[solid-inheritattrs\]/)
    })

    it('uses the Fragment wording and never the non-DOM wording for a Fragment root', () => {
      let message = ''
      try {
        transform('function Card(props) { return <>x</> }')
      }
      catch (e) {
        message = (e as Error).message
      }
      expect(message).toMatch(/Fragment/)
      expect(message).not.toMatch(/non-DOM/)
    })
  })

  describe('side effects when the error is thrown', () => {
    it('throws before the runtime import is injected (no output produced)', () => {
      let output = ''
      let threw = false
      try {
        output = transform('function Card(props) { return <Show /> }')
      }
      catch {
        threw = true
      }
      expect(threw).toBe(true)
      // Nothing was emitted — the throw happens during the component visitor,
      // before the Program.exit visitor that prepends the runtime import.
      expect(output).toBe('')
      expect(output).not.toContain('@liyang8246/solid-inheritattrs/runtime')
    })
  })
})

describe('batch5-f11: nested non-DOM roots are silently skipped (no throw)', () => {
  it('map callback returning <Show> is silently skipped; only the root <div> is forwarded', () => {
    const code = 'function Card(props) { return <div class="c">{props.items.map(i => <Show when={i}>{i}</Show>)}</div> }'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('render helper returning <For> is silently skipped; root <div> is forwarded without throwing', () => {
    const code = 'function Card(props) { const renderList = () => <For each={props.items}>{i => <li>{i}</li>}</For>; return <div class="c">{renderList()}</div> }'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('props.class')
  })

  it('inline Fragment inside JSX children does not throw; root <div> is forwarded', () => {
    const code = 'function Card(props) { return <div class="c">{props.cond && (<>empty</>)}</div> }'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(output).toContain('_mergeClass("c"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('event handler returning <Modal> is silently skipped; root <div> is forwarded', () => {
    const code = 'function Card(props) { const handler = (e) => <Modal data={e} />; return <div class="c" onClick={handler}>{props.children}</div> }'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('nested function declaration returning <Show> is silently skipped; root <div> is forwarded', () => {
    const code = 'function Card(props) { function Inner(p) { return <Show when={p.x}/> }; return <div class="c"><Inner x={props.x} /></div> }'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(output).toContain('_mergeClass("c"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('contrast: top-level <Show> root DOES throw a non-DOM error', () => {
    const code = 'function Card(props) { return <Show /> }'
    expect(() => transform(code)).toThrow(/non-DOM/)
    expect(() => transform(code)).toThrow(/Show/)
    expect(() => transform(code)).toThrow(/Card/)
  })

  it('contrast: top-level Fragment root DOES throw a Fragment error', () => {
    const code = 'function Card(props) { return <>x</> }'
    expect(() => transform(code)).toThrow(/Fragment/)
    expect(() => transform(code)).toThrow(/Card/)
  })

  it('multiple nested non-DOM roots are all silently skipped; only the root <div> is forwarded', () => {
    const code = 'function Card(props) { const a = () => <Show/>; const b = () => <For each={[]}>{() => null}</For>; return <div class="c">{a()}{b()}</div> }'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('<Show')
    expect(output).toContain('<For')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('nested function with a DOM root IS forwarded: both root <div> elements get mergeClass', () => {
    const code = 'function Card(props) { const renderHeader = (p) => <div class="hdr">{p.title}</div>; return <div class="c">{renderHeader(props)}</div> }'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('_mergeClass("hdr"')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  it('deeply nested non-DOM inside a map callback block body is silently skipped', () => {
    const code = 'function Card(props) { return <div class="c">{[1,2].map(i => { const helper = () => <Show when={i}/>; return helper() })}</div> }'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(output).toContain('_mergeClass("c"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('nested arrow with props returning a Fragment is silently skipped; root <div> is forwarded', () => {
    const code = 'function Card(props) { const empties = props.items.map(p => <>x</>); return <div class="c">{empties}</div> }'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(output).toContain('_mergeClass("c"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

describe('getComponentName via non-DOM root errors', () => {
  it('extracts name from named function declaration', () => {
    const code = `function MyCard(props) { return <Show /> }`
    expect(() => transform(code)).toThrow(/MyCard/)
  })

  it('extracts name from arrow function assigned to const', () => {
    const code = `const MyCard = (props) => <Show />`
    expect(() => transform(code)).toThrow(/MyCard/)
  })

  it('extracts name from function expression assigned to const', () => {
    const code = `const MyCard = function(props) { return <Show /> }`
    expect(() => transform(code)).toThrow(/MyCard/)
  })

  it('extracts name from default-exported named function', () => {
    const code = `export default function MyCard(props) { return <Show /> }`
    expect(() => transform(code)).toThrow(/MyCard/)
  })

  it('reports "default export" for default-exported anonymous function', () => {
    const code = `export default function(props) { return <Show /> }`
    expect(() => transform(code)).toThrow(/default export/)
  })

  it('reports "default export" for default-exported arrow function', () => {
    const code = `export default (props) => <Show />`
    expect(() => transform(code)).toThrow(/default export/)
  })

  it('extracts name from named export function', () => {
    const code = `export function MyComp(props) { return <Show /> }`
    expect(() => transform(code)).toThrow(/MyComp/)
  })

  it('extracts name from exported const arrow', () => {
    const code = `export const MyComp = (props) => <Show />`
    expect(() => transform(code)).toThrow(/MyComp/)
  })

  it('extracts name from hoisted function referenced by export specifier', () => {
    const code = `function MyComp(props) { return <Show /> }; export { MyComp }`
    expect(() => transform(code)).toThrow(/MyComp/)
  })

  it('handles dollar-sign in component name', () => {
    const code = `function $Card(props) { return <Show /> }`
    expect(() => transform(code)).toThrow(/\$Card/)
  })

  it('handles underscore in component name', () => {
    const code = `function _Card(props) { return <Show /> }`
    expect(() => transform(code)).toThrow(/_Card/)
  })

  it('handles number-suffixed component name', () => {
    const code = `function Card2(props) { return <Show /> }`
    expect(() => transform(code)).toThrow(/Card2/)
  })
})

// f43 — Non-DOM roots that throw compile-time errors.
//
// Only top-level component functions throw when their root JSX is not a DOM
// element. A "non-DOM root" is any of:
//   - a capitalized tag (SolidJS built-in like <Show> or a user component)
//   - a JSXMemberExpression tag (<Foo.Bar>, <ui.Card>, <a.b.c>)
//   - a JSXFragment (<>...</>)
//
// For every case the error must: (a) be thrown, (b) mention "non-DOM" (or
// "Fragment" for an actual fragment root), (c) include the offending tag name,
// and (d) include the component name.

describe('f43 — non-DOM roots throw compile-time errors', () => {
  describe('built-in SolidJS components as root', () => {
    it('throws when <Show> is the root', () => {
      const code = 'function ShowRoot(props) { return <Show when={props.cond}>{props.children}</Show> }'
      expect(() => transform(code)).toThrow(/non-DOM/)
      expect(() => transform(code)).toThrow(/<Show>/)
      expect(() => transform(code)).toThrow(/Component "ShowRoot"/)
    })

    it('throws when <For> is the root', () => {
      const code = 'function ForRoot(props) { return <For each={props.items}>{(item) => item}</For> }'
      expect(() => transform(code)).toThrow(/non-DOM/)
      expect(() => transform(code)).toThrow(/<For>/)
      expect(() => transform(code)).toThrow(/Component "ForRoot"/)
    })

    it('throws when <Switch> is the root', () => {
      const code = 'function SwitchRoot(props) { return <Switch fallback={null}>{props.children}</Switch> }'
      expect(() => transform(code)).toThrow(/non-DOM/)
      expect(() => transform(code)).toThrow(/<Switch>/)
      expect(() => transform(code)).toThrow(/Component "SwitchRoot"/)
    })

    it('throws when <Match> is the root', () => {
      const code = 'function MatchRoot(props) { return <Match when={props.cond}>{props.children}</Match> }'
      expect(() => transform(code)).toThrow(/non-DOM/)
      expect(() => transform(code)).toThrow(/<Match>/)
      expect(() => transform(code)).toThrow(/Component "MatchRoot"/)
    })

    it('throws when <Index> is the root', () => {
      const code = 'function IndexRoot(props) { return <Index each={props.items}>{(item) => item}</Index> }'
      expect(() => transform(code)).toThrow(/non-DOM/)
      expect(() => transform(code)).toThrow(/<Index>/)
      expect(() => transform(code)).toThrow(/Component "IndexRoot"/)
    })

    it('throws when <ErrorBoundary> is the root', () => {
      const code = 'function Boundary(props) { return <ErrorBoundary fallback={null}>{props.children}</ErrorBoundary> }'
      expect(() => transform(code)).toThrow(/non-DOM/)
      expect(() => transform(code)).toThrow(/<ErrorBoundary>/)
      expect(() => transform(code)).toThrow(/Component "Boundary"/)
    })

    it('throws when <Dynamic> is the root', () => {
      const code = 'function DynamicRoot(props) { return <Dynamic component={props.comp} /> }'
      expect(() => transform(code)).toThrow(/non-DOM/)
      expect(() => transform(code)).toThrow(/<Dynamic>/)
      expect(() => transform(code)).toThrow(/Component "DynamicRoot"/)
    })

    it('throws when <Portal> is the root', () => {
      const code = 'function PortalRoot(props) { return <Portal mount={props.mount}>{props.children}</Portal> }'
      expect(() => transform(code)).toThrow(/non-DOM/)
      expect(() => transform(code)).toThrow(/<Portal>/)
      expect(() => transform(code)).toThrow(/Component "PortalRoot"/)
    })

    it('throws when <Suspense> is the root', () => {
      const code = 'function SuspenseRoot(props) { return <Suspense fallback={null}>{props.children}</Suspense> }'
      expect(() => transform(code)).toThrow(/non-DOM/)
      expect(() => transform(code)).toThrow(/<Suspense>/)
      expect(() => transform(code)).toThrow(/Component "SuspenseRoot"/)
    })
  })

  describe('user-defined capitalized components as root', () => {
    it('throws when <Card> is the root', () => {
      const code = 'const CardRoot = (props) => <Card title={props.title}>{props.children}</Card>'
      expect(() => transform(code)).toThrow(/non-DOM/)
      expect(() => transform(code)).toThrow(/<Card>/)
      expect(() => transform(code)).toThrow(/Component "CardRoot"/)
    })

    it('throws when <MyWidget> is the root', () => {
      const code = 'const WidgetRoot = function (props) { return <MyWidget data={props.data} /> }'
      expect(() => transform(code)).toThrow(/non-DOM/)
      expect(() => transform(code)).toThrow(/<MyWidget>/)
      expect(() => transform(code)).toThrow(/Component "WidgetRoot"/)
    })

    it('throws when <Header> is the root', () => {
      const code = 'export function HeaderRoot(props) { return <Header>{props.title}</Header> }'
      expect(() => transform(code)).toThrow(/non-DOM/)
      expect(() => transform(code)).toThrow(/<Header>/)
      expect(() => transform(code)).toThrow(/Component "HeaderRoot"/)
    })
  })

  describe('member expression tags as root', () => {
    it('throws when <Foo.Bar> is the root', () => {
      const code = 'function MemberRoot(props) { return <Foo.Bar class="c">{props.children}</Foo.Bar> }'
      expect(() => transform(code)).toThrow(/non-DOM/)
      expect(() => transform(code)).toThrow(/<Foo\.Bar>/)
      expect(() => transform(code)).toThrow(/Component "MemberRoot"/)
    })

    it('throws when <ui.Card> is the root', () => {
      const code = 'function UICardRoot(props) { return <ui.Card style={{ color: "red" }}>{props.children}</ui.Card> }'
      expect(() => transform(code)).toThrow(/non-DOM/)
      expect(() => transform(code)).toThrow(/<ui\.Card>/)
      expect(() => transform(code)).toThrow(/Component "UICardRoot"/)
    })

    it('throws when <a.b.c> is the root', () => {
      const code = 'function DeepMember(props) { return <a.b.c class="c">{props.children}</a.b.c> }'
      expect(() => transform(code)).toThrow(/non-DOM/)
      expect(() => transform(code)).toThrow(/<a\.b\.c>/)
      expect(() => transform(code)).toThrow(/Component "DeepMember"/)
    })
  })

  describe('fragments as root', () => {
    it('throws for a <>...</> fragment root with the Fragment wording', () => {
      const code = 'function FragRoot(props) { return <>{props.a}{props.b}</> }'
      expect(() => transform(code)).toThrow(/Fragment/)
      expect(() => transform(code)).toThrow(/Component "FragRoot"/)
    })

    it('throws for a <Fragment> element root as a non-DOM component (not a fragment)', () => {
      // <Fragment> (capitalized) is a plain JSXElement, NOT a JSXFragment.
      // It is treated as a non-DOM component tag and reported with <Fragment>.
      const code = 'function FragElementRoot(props) { return <Fragment>{props.children}</Fragment> }'
      expect(() => transform(code)).toThrow(/non-DOM/)
      expect(() => transform(code)).toThrow(/<Fragment>/)
      expect(() => transform(code)).toThrow(/Component "FragElementRoot"/)
    })
  })

  describe('mixed DOM and non-DOM roots in ternary', () => {
    it('throws when the alternate branch of a ternary is a non-DOM <Show>', () => {
      const code = 'function MixedA(props) { return props.cond ? <div class="a" /> : <Show /> }'
      expect(() => transform(code)).toThrow(/non-DOM/)
      expect(() => transform(code)).toThrow(/<Show>/)
      expect(() => transform(code)).toThrow(/Component "MixedA"/)
    })

    it('throws when the consequent branch of a ternary is a non-DOM <Show>', () => {
      const code = 'function MixedB(props) { return props.cond ? <Show /> : <div class="a" /> }'
      expect(() => transform(code)).toThrow(/non-DOM/)
      expect(() => transform(code)).toThrow(/<Show>/)
      expect(() => transform(code)).toThrow(/Component "MixedB"/)
    })

    it('throws with both tag names when both ternary branches are non-DOM', () => {
      const code = 'function BothNonDom(props) { return props.cond ? <Show /> : <For /> }'
      expect(() => transform(code)).toThrow(/non-DOM/)
      expect(() => transform(code)).toThrow(/<Show>/)
      expect(() => transform(code)).toThrow(/<For>/)
      expect(() => transform(code)).toThrow(/Component "BothNonDom"/)
    })
  })
})

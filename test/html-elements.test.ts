import { describe, expect, it } from 'vitest'
import { transform } from './_helpers'

// Blackbox tests: class forwarding should work regardless of which HTML
// element is the component's root DOM element. For each element we verify:
//   - props.class is referenced in the output (forwarding happened)
//   - the original class string literal is preserved (not dropped)
//   - the merge helper (mergeClass) is present in the output

describe('class forwarding on various HTML root elements', () => {
  it('forwards props.class onto a root <span> with existing class', () => {
    const output = transform(
      `function Text(props) { return <span class="text">{props.children}</span> }`,
    )
    expect(output).toContain('props.class')
    expect(output).toContain('"text"')
    expect(output).toContain('mergeClass')
  })

  it('forwards props.class onto a root <section> with existing class', () => {
    const output = transform(
      `function Section(props) { return <section class="section">{props.children}</section> }`,
    )
    expect(output).toContain('props.class')
    expect(output).toContain('"section"')
    expect(output).toContain('mergeClass')
  })

  it('forwards props.class onto a root <button> with existing class', () => {
    const output = transform(
      `function Button(props) { return <button class="btn">{props.children}</button> }`,
    )
    expect(output).toContain('props.class')
    expect(output).toContain('"btn"')
    expect(output).toContain('mergeClass')
  })

  it('forwards props.class onto a root <header> with existing class', () => {
    const output = transform(
      `function Header(props) { return <header class="header">{props.children}</header> }`,
    )
    expect(output).toContain('props.class')
    expect(output).toContain('"header"')
    expect(output).toContain('mergeClass')
  })

  it('forwards props.class onto a root <nav> with existing class', () => {
    const output = transform(
      `function Nav(props) { return <nav class="nav">{props.children}</nav> }`,
    )
    expect(output).toContain('props.class')
    expect(output).toContain('"nav"')
    expect(output).toContain('mergeClass')
  })

  it('forwards props.class onto a root <article> with existing class', () => {
    const output = transform(
      `function Post(props) { return <article class="post">{props.children}</article> }`,
    )
    expect(output).toContain('props.class')
    expect(output).toContain('"post"')
    expect(output).toContain('mergeClass')
  })

  it('forwards props.class onto a root <ul> with existing class', () => {
    const output = transform(
      `function List(props) { return <ul class="list">{props.children}</ul> }`,
    )
    expect(output).toContain('props.class')
    expect(output).toContain('"list"')
    expect(output).toContain('mergeClass')
  })

  it('forwards props.class onto a self-closing root <img>', () => {
    const output = transform(
      `function Avatar(props) { return <img class="avatar" /> }`,
    )
    expect(output).toContain('props.class')
    expect(output).toContain('"avatar"')
    expect(output).toContain('mergeClass')
  })

  it('forwards props.class onto a root <form> with existing class', () => {
    const output = transform(
      `function Form(props) { return <form class="form">{props.children}</form> }`,
    )
    expect(output).toContain('props.class')
    expect(output).toContain('"form"')
    expect(output).toContain('mergeClass')
  })
})

describe('special HTML and SVG elements as root', () => {
  it('forwards class on an <svg> root', () => {
    const output = transform(
      `function Icon(props) { return <svg class="icon">{props.children}</svg> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('"icon"')
  })

  it('forwards class on a <canvas> root', () => {
    const output = transform(
      `function Draw(props) { return <canvas class="cv">{props.children}</canvas> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('"cv"')
  })

  it('forwards class on a <video> root', () => {
    const output = transform(
      `function Player(props) { return <video class="vid">{props.children}</video> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('"vid"')
  })

  it('forwards class on an <audio> root', () => {
    const output = transform(
      `function Audio(props) { return <audio class="aud">{props.children}</audio> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('"aud"')
  })

  it('forwards class on a <details> root', () => {
    const output = transform(
      `function Accordion(props) { return <details class="acc">{props.children}</details> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('"acc"')
  })

  it('forwards class on a <dialog> root', () => {
    const output = transform(
      `function Dialog(props) { return <dialog class="dlg">{props.children}</dialog> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('"dlg"')
  })

  it('forwards class on a <picture> root', () => {
    const output = transform(
      `function Pic(props) { return <picture class="pic">{props.children}</picture> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('"pic"')
  })

  it('forwards class on a <template> root', () => {
    const output = transform(
      `function Tpl(props) { return <template class="tpl">{props.children}</template> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('"tpl"')
  })

  it('forwards class on a <math> root', () => {
    const output = transform(
      `function Formula(props) { return <math class="m">{props.children}</math> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('"m"')
  })

  it('forwards class on an SVG <path> root', () => {
    const output = transform(
      `function Path(props) { return <path class="p" d="M0,0" /> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('"p"')
  })

  it('forwards class on an SVG <circle> root', () => {
    const output = transform(
      `function Circle(props) { return <circle class="c" r="5" /> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
  })

  it('forwards class on an SVG <rect> root', () => {
    const output = transform(
      `function Rect(props) { return <rect class="r" width="10" /> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('"r"')
  })

  it('forwards class on a custom lowercase <my-widget> root', () => {
    const output = transform(
      `function Widget(props) { return <my-widget class="w">{props.children}</my-widget> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('"w"')
  })

  it('forwards class on an SVG <g> group root', () => {
    const output = transform(
      `function Group(props) { return <g class="grp">{props.children}</g> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('"grp"')
  })
})

// Tests for JSX tag forms that are NOT plain lowercase JSXIdentifiers:
//   - JSXMemberExpression tags like <Foo.Bar>, <ui.Card>, <a.b.c>
//   - JSXNamespacedName tags like <svg:svg>, <xml:span>
//
// isDOMElement() only returns true for a JSXIdentifier starting with a
// lowercase letter. Both member-expression and namespaced tags fail that
// check, so they are treated as non-DOM roots. For top-level component
// functions this means the plugin throws a compile-time error.
//
// getJSXTagName() preserves the dotted path for member expressions
// (e.g. "Foo.Bar") but falls through to "unknown" for namespaced names,
// so the error message reports <unknown> for the latter.

describe('f18 — JSX member expression tags (<Foo.Bar>)', () => {
  it('throws when a top-level component returns <Foo.Bar> as root', () => {
    const code = 'function Card(props) { return <Foo.Bar class="c">{props.children}</Foo.Bar> }'
    expect(() => transform(code)).toThrow(/Foo\.Bar/)
  })

  it('throws when a top-level component returns <ui.Card> as root', () => {
    const code = 'function Card(props) { return <ui.Card class="c">{props.children}</ui.Card> }'
    expect(() => transform(code)).toThrow(/ui\.Card/)
  })

  it('throws when a top-level component returns <Solid.For> as root', () => {
    const code = 'function List(props) { return <Solid.For each={[]}>{() => null}</Solid.For> }'
    expect(() => transform(code)).toThrow(/Solid\.For/)
  })

  it('throws when a top-level component returns <Components.Header> as root', () => {
    const code = 'function App(props) { return <Components.Header>{props.title}</Components.Header> }'
    expect(() => transform(code)).toThrow(/Components\.Header/)
  })

  it('throws for a deeply nested member expression tag <a.b.c> as root', () => {
    const code = 'function Card(props) { return <a.b.c class="c">{props.children}</a.b.c> }'
    expect(() => transform(code)).toThrow(/a\.b\.c/)
  })

  it('throws for a member expression tag that only carries style', () => {
    const code = 'function Card(props) { return <Foo.Bar style={{ color: \'red\' }}>{props.children}</Foo.Bar> }'
    expect(() => transform(code)).toThrow(/Foo\.Bar/)
  })

  it('throws for member expression tags in both ternary branches', () => {
    const code = 'function Card(props) { return props.cond ? <Foo.A/> : <Foo.B/> }'
    expect(() => transform(code)).toThrow(/Foo\.A/)
    expect(() => transform(code)).toThrow(/Foo\.B/)
  })

  it('includes the component name in the error for a member-expression root', () => {
    const code = 'function Card(props) { return <Foo.Bar class="c">{props.children}</Foo.Bar> }'
    expect(() => transform(code)).toThrow(/Component "Card"/)
  })
})

describe('f18 — member expression tags nested (not top-level) are skipped', () => {
  it('does not throw and forwards the root <div> when <Foo.Item> is inside a map callback', () => {
    const code = 'function Card(props) { return <div class="c">{props.items.map(i => <Foo.Item data={i} />)}</div> }'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(output).toMatch(/mergeClass\(\s*"c"\s*,\s*props\.class\s*\)/)
    expect(output).toMatch(/mergeStyle\(\s*null\s*,\s*props\.style\s*\)/)
  })

  it('does not throw and forwards the root <div> when a helper returns <Foo.Bar>', () => {
    const code = 'function Card(props) { const helper = (p) => <Foo.Bar class="c">{p.x}</Foo.Bar>; return <div class="c">{helper(props)}</div> }'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(output).toMatch(/mergeClass\(\s*"c"\s*,\s*props\.class\s*\)/)
    expect(output).toMatch(/mergeStyle\(\s*null\s*,\s*props\.style\s*\)/)
    // the helper's <Foo.Bar> must be left untouched (no merge call on it)
    expect(output).not.toContain('props.x.class')
  })
})

describe('f18 — JSX namespaced name tags (<svg:svg>)', () => {
  // JSXNamespacedName parses fine with Babel's `jsx` parser plugin.
  // isDOMElement() returns false for it (not a JSXIdentifier), so it is a
  // non-DOM root. getJSXTagName() falls through to "unknown" for
  // JSXNamespacedName, so the error reports <unknown> rather than <svg:svg>.

  it('throws when a top-level component returns <svg:svg> as root', () => {
    const code = 'function Icon(props) { return <svg:svg class="i">{props.children}</svg:svg> }'
    expect(() => transform(code)).toThrow(/non-DOM/)
  })

  it('throws when a top-level component returns <xml:span> as root', () => {
    const code = 'function X(props) { return <xml:span class="i">{props.children}</xml:span> }'
    expect(() => transform(code)).toThrow(/non-DOM/)
  })

  it('reports the namespaced tag as <unknown> in the error message', () => {
    const code = 'function Icon(props) { return <svg:svg class="i">{props.children}</svg:svg> }'
    expect(() => transform(code)).toThrow(/<unknown>/)
    expect(() => transform(code)).toThrow(/Component "Icon"/)
  })
})

describe('html element variety forwarding', () => {
  const cases: Array<{ tag: string, selfClosing?: boolean }> = [
    { tag: 'div' },
    { tag: 'span' },
    { tag: 'button' },
    { tag: 'input', selfClosing: true },
    { tag: 'form' },
    { tag: 'section' },
    { tag: 'article' },
    { tag: 'header' },
    { tag: 'footer' },
    { tag: 'nav' },
    { tag: 'aside' },
    { tag: 'main' },
    { tag: 'ul' },
    { tag: 'ol' },
    { tag: 'li' },
    { tag: 'table' },
    { tag: 'p' },
    { tag: 'label' },
  ]

  for (const { tag, selfClosing } of cases) {
    it(`forwards class/style to <${tag}> root`, () => {
      const source = selfClosing
        ? `function Comp(props) { return <${tag} class="cls" /> }`
        : `function Comp(props) { return <${tag} class="cls">{props.children}</${tag}> }`
      const output = transform(source)

      // mergeClass call present with original class string preserved
      expect(output).toContain('_mergeClass("cls"')

      // forwards props.class and props.style
      expect(output).toContain('props.class')
      expect(output).toContain('props.style')

      // original class string preserved
      expect(output).toContain('"cls"')

      // exactly one mergeClass call (import uses `_mergeClass,` not `_mergeClass(`)
      const mergeClassCalls = output.match(/_mergeClass\(/g) ?? []
      expect(mergeClassCalls).toHaveLength(1)
    })
  }
})

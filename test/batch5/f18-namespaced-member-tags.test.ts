import { describe, expect, it } from 'vitest'
import { transform } from '../blackbox/_helpers'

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

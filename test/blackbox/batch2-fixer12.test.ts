import { describe, expect, it } from 'vitest'
import { transform } from './_helpers'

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

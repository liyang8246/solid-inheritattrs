import { describe, expect, it } from 'vitest'
import { transform } from '../_helpers'

// Blackbox tests: class and style forwarding must work regardless of which
// HTML element is the component's root DOM element. This file covers the
// semantic/sectioning + text-grouping elements:
//   header, footer, nav, main, section, article, aside, address,
//   h1, h2, h3, h4, h5, h6, blockquote, pre
//
// For each element there are two tests:
//   1. class forwarding  -> mergeClass present, props.class referenced, original class preserved
//   2. style forwarding   -> mergeStyle present, props.style referenced, original style preserved

describe('class forwarding on semantic & text HTML root elements', () => {
  it('forwards props.class onto a root <header>', () => {
    const output = transform(
      `function Header(props) { return <header class="site-header">{props.children}</header> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"site-header"')
  })

  it('forwards props.class onto a root <footer>', () => {
    const output = transform(
      `function Footer(props) { return <footer class="site-footer">{props.children}</footer> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"site-footer"')
  })

  it('forwards props.class onto a root <nav>', () => {
    const output = transform(
      `function Nav(props) { return <nav class="navbar">{props.children}</nav> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"navbar"')
  })

  it('forwards props.class onto a root <main>', () => {
    const output = transform(
      `function Main(props) { return <main class="content-main">{props.children}</main> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"content-main"')
  })

  it('forwards props.class onto a root <section>', () => {
    const output = transform(
      `function Section(props) { return <section class="section-box">{props.children}</section> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"section-box"')
  })

  it('forwards props.class onto a root <article>', () => {
    const output = transform(
      `function Article(props) { return <article class="article-body">{props.children}</article> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"article-body"')
  })

  it('forwards props.class onto a root <aside>', () => {
    const output = transform(
      `function Aside(props) { return <aside class="sidebar">{props.children}</aside> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"sidebar"')
  })

  it('forwards props.class onto a root <address>', () => {
    const output = transform(
      `function Address(props) { return <address class="address-block">{props.children}</address> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"address-block"')
  })

  it('forwards props.class onto a root <h1>', () => {
    const output = transform(
      `function H1(props) { return <h1 class="heading-1">{props.children}</h1> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"heading-1"')
  })

  it('forwards props.class onto a root <h2>', () => {
    const output = transform(
      `function H2(props) { return <h2 class="heading-2">{props.children}</h2> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"heading-2"')
  })

  it('forwards props.class onto a root <h3>', () => {
    const output = transform(
      `function H3(props) { return <h3 class="heading-3">{props.children}</h3> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"heading-3"')
  })

  it('forwards props.class onto a root <h4>', () => {
    const output = transform(
      `function H4(props) { return <h4 class="heading-4">{props.children}</h4> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"heading-4"')
  })

  it('forwards props.class onto a root <h5>', () => {
    const output = transform(
      `function H5(props) { return <h5 class="heading-5">{props.children}</h5> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"heading-5"')
  })

  it('forwards props.class onto a root <h6>', () => {
    const output = transform(
      `function H6(props) { return <h6 class="heading-6">{props.children}</h6> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"heading-6"')
  })

  it('forwards props.class onto a root <blockquote>', () => {
    const output = transform(
      `function Quote(props) { return <blockquote class="quote">{props.children}</blockquote> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"quote"')
  })

  it('forwards props.class onto a root <pre>', () => {
    const output = transform(
      `function Pre(props) { return <pre class="code-block">{props.children}</pre> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"code-block"')
  })
})

describe('style forwarding on semantic & text HTML root elements', () => {
  it('forwards props.style onto a root <header>', () => {
    const output = transform(
      `function Header(props) { return <header style={{ color: 'navy' }}>{props.children}</header> }`,
    )
    expect(output).toContain('mergeStyle')
    expect(output).toContain('props.style')
    expect(output).toContain('navy')
  })

  it('forwards props.style onto a root <footer>', () => {
    const output = transform(
      `function Footer(props) { return <footer style={{ color: 'gray' }}>{props.children}</footer> }`,
    )
    expect(output).toContain('mergeStyle')
    expect(output).toContain('props.style')
    expect(output).toContain('gray')
  })

  it('forwards props.style onto a root <nav>', () => {
    const output = transform(
      `function Nav(props) { return <nav style={{ color: 'black' }}>{props.children}</nav> }`,
    )
    expect(output).toContain('mergeStyle')
    expect(output).toContain('props.style')
    expect(output).toContain('black')
  })

  it('forwards props.style onto a root <main>', () => {
    const output = transform(
      `function Main(props) { return <main style={{ color: 'white' }}>{props.children}</main> }`,
    )
    expect(output).toContain('mergeStyle')
    expect(output).toContain('props.style')
    expect(output).toContain('white')
  })

  it('forwards props.style onto a root <section>', () => {
    const output = transform(
      `function Section(props) { return <section style={{ color: 'blue' }}>{props.children}</section> }`,
    )
    expect(output).toContain('mergeStyle')
    expect(output).toContain('props.style')
    expect(output).toContain('blue')
  })

  it('forwards props.style onto a root <article>', () => {
    const output = transform(
      `function Article(props) { return <article style={{ color: 'dark' }}>{props.children}</article> }`,
    )
    expect(output).toContain('mergeStyle')
    expect(output).toContain('props.style')
    expect(output).toContain('dark')
  })

  it('forwards props.style onto a root <aside>', () => {
    const output = transform(
      `function Aside(props) { return <aside style={{ color: 'green' }}>{props.children}</aside> }`,
    )
    expect(output).toContain('mergeStyle')
    expect(output).toContain('props.style')
    expect(output).toContain('green')
  })

  it('forwards props.style onto a root <address>', () => {
    const output = transform(
      `function Address(props) { return <address style={{ color: 'brown' }}>{props.children}</address> }`,
    )
    expect(output).toContain('mergeStyle')
    expect(output).toContain('props.style')
    expect(output).toContain('brown')
  })

  it('forwards props.style onto a root <h1>', () => {
    const output = transform(
      `function H1(props) { return <h1 style={{ color: 'red' }}>{props.children}</h1> }`,
    )
    expect(output).toContain('mergeStyle')
    expect(output).toContain('props.style')
    expect(output).toContain('red')
  })

  it('forwards props.style onto a root <h2>', () => {
    const output = transform(
      `function H2(props) { return <h2 style={{ color: 'orange' }}>{props.children}</h2> }`,
    )
    expect(output).toContain('mergeStyle')
    expect(output).toContain('props.style')
    expect(output).toContain('orange')
  })

  it('forwards props.style onto a root <h3>', () => {
    const output = transform(
      `function H3(props) { return <h3 style={{ color: 'yellow' }}>{props.children}</h3> }`,
    )
    expect(output).toContain('mergeStyle')
    expect(output).toContain('props.style')
    expect(output).toContain('yellow')
  })

  it('forwards props.style onto a root <h4>', () => {
    const output = transform(
      `function H4(props) { return <h4 style={{ color: 'purple' }}>{props.children}</h4> }`,
    )
    expect(output).toContain('mergeStyle')
    expect(output).toContain('props.style')
    expect(output).toContain('purple')
  })

  it('forwards props.style onto a root <h5>', () => {
    const output = transform(
      `function H5(props) { return <h5 style={{ color: 'pink' }}>{props.children}</h5> }`,
    )
    expect(output).toContain('mergeStyle')
    expect(output).toContain('props.style')
    expect(output).toContain('pink')
  })

  it('forwards props.style onto a root <h6>', () => {
    const output = transform(
      `function H6(props) { return <h6 style={{ color: 'teal' }}>{props.children}</h6> }`,
    )
    expect(output).toContain('mergeStyle')
    expect(output).toContain('props.style')
    expect(output).toContain('teal')
  })

  it('forwards props.style onto a root <blockquote>', () => {
    const output = transform(
      `function Quote(props) { return <blockquote style={{ color: 'maroon' }}>{props.children}</blockquote> }`,
    )
    expect(output).toContain('mergeStyle')
    expect(output).toContain('props.style')
    expect(output).toContain('maroon')
  })

  it('forwards props.style onto a root <pre>', () => {
    const output = transform(
      `function Pre(props) { return <pre style={{ color: 'olive' }}>{props.children}</pre> }`,
    )
    expect(output).toContain('mergeStyle')
    expect(output).toContain('props.style')
    expect(output).toContain('olive')
  })
})

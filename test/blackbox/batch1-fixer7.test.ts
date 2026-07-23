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

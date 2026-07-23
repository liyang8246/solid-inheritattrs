import { describe, expect, it } from 'vitest'
import { transform } from './_helpers'

describe('basic class string forwarding', () => {
  it('forwards props.class for a single class on Card', () => {
    const output = transform(
      `function Card(props) { return <div class="card">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"card"')
  })

  it('preserves original class and forwards props.class for Button', () => {
    const output = transform(
      `function Button(props) { return <button class="btn">{props.children}</button> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"btn"')
  })

  it('forwards props.class with multiple space-separated classes', () => {
    const output = transform(
      `function Button(props) { return <button class="btn primary active">{props.children}</button> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"btn primary active"')
  })

  it('handles hyphenated class name on Panel', () => {
    const output = transform(
      `function Panel(props) { return <section class="my-component">{props.children}</section> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"my-component"')
  })

  it('forwards props.class for a single class on List', () => {
    const output = transform(
      `function List(props) { return <ul class="list">{props.children}</ul> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"list"')
  })

  it('preserves multiple classes on Header and forwards props.class', () => {
    const output = transform(
      `function Header(props) { return <header class="header title">{props.children}</header> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"header title"')
  })

  it('handles hyphenated class on Sidebar', () => {
    const output = transform(
      `function Sidebar(props) { return <aside class="side-bar">{props.children}</aside> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"side-bar"')
  })

  it('forwards props.class for a single class on Modal', () => {
    const output = transform(
      `function Modal(props) { return <div class="modal">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"modal"')
  })

  it('handles mixed classes including hyphenated tokens on NavItem', () => {
    const output = transform(
      `function NavItem(props) { return <li class="nav-item active">{props.children}</li> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"nav-item active"')
  })

  it('preserves original class and forwards props.class for Avatar', () => {
    const output = transform(
      `function Avatar(props) { return <img class="avatar" /> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"avatar"')
  })
})

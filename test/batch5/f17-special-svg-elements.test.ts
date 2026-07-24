import { describe, expect, it } from 'vitest'
import { transform } from '../blackbox/_helpers'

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

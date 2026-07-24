import { describe, expect, it } from 'vitest'
import { transform } from '../blackbox/_helpers'

describe('attribute ordering preserved during transform', () => {
  it('keeps class before style when class is first', () => {
    const output = transform(
      `function Card(props) { return <div class="c" style="x">{props.children}</div> }`,
    )
    expect(output.indexOf('class=')).toBeLessThan(output.indexOf('style='))
    expect(output).toContain('mergeClass')
    expect(output).toContain('mergeStyle')
  })

  it('keeps style before class when style is first', () => {
    const output = transform(
      `function Card(props) { return <div style="x" class="c">{props.children}</div> }`,
    )
    expect(output.indexOf('style=')).toBeLessThan(output.indexOf('class='))
    expect(output).toContain('mergeClass')
    expect(output).toContain('mergeStyle')
  })

  it('keeps class in the middle between id and role', () => {
    const output = transform(
      `function Card(props) { return <div id="x" class="c" role="r">{props.children}</div> }`,
    )
    expect(output.indexOf('id=')).toBeLessThan(output.indexOf('class='))
    expect(output.indexOf('class=')).toBeLessThan(output.indexOf('role='))
    // style was missing and is pushed to the end (after role)
    expect(output.indexOf('role=')).toBeLessThan(output.indexOf('style='))
  })

  it('pushes class to the end when class is missing', () => {
    const output = transform(
      `function Card(props) { return <div id="x" role="r">{props.children}</div> }`,
    )
    expect(output.indexOf('role=')).toBeLessThan(output.indexOf('class='))
    expect(output.indexOf('class=')).toBeLessThan(output.indexOf('style='))
    expect(output).toContain('mergeClass(null')
    expect(output).toContain('mergeStyle(null')
  })

  it('pushes style to the end when style is missing', () => {
    const output = transform(
      `function Card(props) { return <div id="x" class="c">{props.children}</div> }`,
    )
    expect(output.indexOf('id=')).toBeLessThan(output.indexOf('class='))
    expect(output.indexOf('class=')).toBeLessThan(output.indexOf('style='))
    expect(output).toContain('mergeStyle(null')
  })

  it('pushes both class then style to the end when both are missing', () => {
    const output = transform(
      `function Card(props) { return <div id="x">{props.children}</div> }`,
    )
    expect(output.indexOf('id=')).toBeLessThan(output.indexOf('class='))
    expect(output.indexOf('class=')).toBeLessThan(output.indexOf('style='))
    expect(output).toContain('mergeClass(null')
    expect(output).toContain('mergeStyle(null')
  })

  it('keeps class first among many attributes', () => {
    const output = transform(
      `function Card(props) { return <div class="c" id="x" data-y="1" onClick={fn}>{props.children}</div> }`,
    )
    expect(output.indexOf('class=')).toBeLessThan(output.indexOf('id='))
    expect(output.indexOf('class=')).toBeLessThan(output.indexOf('data-y='))
    expect(output.indexOf('class=')).toBeLessThan(output.indexOf('onClick='))
    // style was missing, pushed to the very end
    expect(output.indexOf('onClick=')).toBeLessThan(output.indexOf('style='))
    expect(output).toContain('mergeClass')
  })

  it('keeps class in last position among original attributes', () => {
    const output = transform(
      `function Card(props) { return <div id="x" data-y="1" onClick={fn} class="c">{props.children}</div> }`,
    )
    expect(output.indexOf('id=')).toBeLessThan(output.indexOf('class='))
    expect(output.indexOf('data-y=')).toBeLessThan(output.indexOf('class='))
    expect(output.indexOf('onClick=')).toBeLessThan(output.indexOf('class='))
    // style was missing and is pushed after class
    expect(output.indexOf('class=')).toBeLessThan(output.indexOf('style='))
    expect(output).toContain('mergeClass')
  })

  it('keeps class between data attributes', () => {
    const output = transform(
      `function Card(props) { return <div data-a="1" class="c" data-b="2">{props.children}</div> }`,
    )
    expect(output.indexOf('data-a=')).toBeLessThan(output.indexOf('class='))
    expect(output.indexOf('class=')).toBeLessThan(output.indexOf('data-b='))
    // style was missing, pushed after data-b
    expect(output.indexOf('data-b=')).toBeLessThan(output.indexOf('style='))
  })

  it('keeps style in the middle with id and event handler', () => {
    const output = transform(
      `function Card(props) { return <div id="x" style="x" onClick={fn}>{props.children}</div> }`,
    )
    expect(output.indexOf('id=')).toBeLessThan(output.indexOf('style='))
    expect(output.indexOf('style=')).toBeLessThan(output.indexOf('onClick='))
    // class was missing, pushed to the end (after onClick)
    expect(output.indexOf('onClick=')).toBeLessThan(output.indexOf('class='))
    expect(output).toContain('mergeClass(null')
  })

  it('preserves ref, class, style order', () => {
    const output = transform(
      `function Card(props) { return <div ref={r} class="c" style="x">{props.children}</div> }`,
    )
    expect(output.indexOf('ref=')).toBeLessThan(output.indexOf('class='))
    expect(output.indexOf('class=')).toBeLessThan(output.indexOf('style='))
    expect(output).toContain('mergeClass')
    expect(output).toContain('mergeStyle')
  })

  it('preserves classList, class, style order', () => {
    const output = transform(
      `function Card(props) { return <div classList={{}} class="c" style="x">{props.children}</div> }`,
    )
    expect(output.indexOf('classList=')).toBeLessThan(output.indexOf('class='))
    expect(output.indexOf('class=')).toBeLessThan(output.indexOf('style='))
    expect(output).toContain('mergeClass')
  })

  it('preserves aria attributes around class', () => {
    const output = transform(
      `function Card(props) { return <div aria-label="x" class="c" aria-hidden="true">{props.children}</div> }`,
    )
    expect(output.indexOf('aria-label=')).toBeLessThan(output.indexOf('class='))
    expect(output.indexOf('class=')).toBeLessThan(output.indexOf('aria-hidden='))
    // style was missing, pushed after aria-hidden
    expect(output.indexOf('aria-hidden=')).toBeLessThan(output.indexOf('style='))
  })

  it('preserves tabIndex before class', () => {
    const output = transform(
      `function Card(props) { return <div tabIndex={0} class="c">{props.children}</div> }`,
    )
    expect(output.indexOf('tabIndex=')).toBeLessThan(output.indexOf('class='))
    // style was missing, pushed after class
    expect(output.indexOf('class=')).toBeLessThan(output.indexOf('style='))
    expect(output).toContain('mergeClass')
  })

  it('handles boolean class shorthand and keeps class before style', () => {
    const output = transform(
      `function Card(props) { return <div class style="x">{props.children}</div> }`,
    )
    expect(output.indexOf('class=')).toBeLessThan(output.indexOf('style='))
    // boolean class becomes mergeClass(true, props.class)
    expect(output).toContain('mergeClass(true')
    expect(output).toContain('mergeStyle')
  })

  it('transforms class in place when it is the only attribute', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{props.children}</div> }`,
    )
    // class stays first; style is pushed after it
    expect(output.indexOf('class=')).toBeLessThan(output.indexOf('style='))
    expect(output).toContain('mergeClass("c"')
    expect(output).toContain('mergeStyle(null')
  })

  it('transforms style in place and pushes class after it', () => {
    const output = transform(
      `function Card(props) { return <div style="x">{props.children}</div> }`,
    )
    expect(output.indexOf('style=')).toBeLessThan(output.indexOf('class='))
    expect(output).toContain('mergeStyle("x"')
    expect(output).toContain('mergeClass(null')
  })

  it('skips transform and preserves all attributes when spread is present', () => {
    const output = transform(
      `function Card(props) { return <div {...props} class="c" style="x">{props.children}</div> }`,
    )
    expect(output).not.toContain('mergeClass')
    expect(output).not.toContain('mergeStyle')
    expect(output).toContain('{...props}')
    expect(output.indexOf('class=')).toBeLessThan(output.indexOf('style='))
    // original string attrs preserved untouched
    expect(output).toContain('class="c"')
    expect(output).toContain('style="x"')
  })

  it('preserves order with class expression and style string', () => {
    const output = transform(
      `function Card(props) { return <div class={fn()} style="x:y">{props.children}</div> }`,
    )
    expect(output.indexOf('class=')).toBeLessThan(output.indexOf('style='))
    expect(output).toContain('mergeClass(fn()')
    expect(output).toContain('mergeStyle("x:y"')
  })

  it('preserves full order with many attributes (10+)', () => {
    const output = transform(
      `function Card(props) { return <div id="1" data-a="1" data-b="2" data-c="3" role="r" aria-hidden="true" tabIndex={0} ref={r} classList={{}} class="c" style="x">{props.children}</div> }`,
    )
    const order = [
      'id=',
      'data-a=',
      'data-b=',
      'data-c=',
      'role=',
      'aria-hidden=',
      'tabIndex=',
      'ref=',
      'classList=',
      'class=',
      'style=',
    ]
    const positions = order.map(tok => output.indexOf(tok))
    // every token must be found
    expect(positions.every(p => p !== -1)).toBe(true)
    // positions must be strictly increasing
    for (let i = 1; i < positions.length; i++)
      expect(positions[i]).toBeGreaterThan(positions[i - 1])
    // class and style are transformed in place (no null pushed)
    expect(output).toContain('mergeClass("c"')
    expect(output).toContain('mergeStyle("x"')
  })
})

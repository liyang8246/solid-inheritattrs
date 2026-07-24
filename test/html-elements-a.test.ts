import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, transform } from './_helpers'

const ELEMENTS = [
  'div',
  'span',
  'p',
  'a',
  'img',
  'button',
  'input',
  'label',
  'form',
  'textarea',
  'select',
  'option',
  'ul',
  'ol',
  'li',
  'table',
]

describe('html elements (set a) - class/style forwarding to DOM root', () => {
  it.each(ELEMENTS)('%s: forwards class with base value', (el) => {
    const out = transform(`function Comp(props) { return <${el} class="base" /> }`)
    expect(out).toContain('_mergeClass("base')
    expect(countMergeClassCalls(out)).toBe(1)
  })

  it.each(ELEMENTS)('%s: forwards style with base value', (el) => {
    const out = transform(`function Comp(props) { return <${el} style="color:red" /> }`)
    expect(out).toContain('_mergeStyle("color:red')
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it.each(ELEMENTS)('%s: forwards both class and style', (el) => {
    const out = transform(`function Comp(props) { return <${el} class="base" style="color:red" /> }`)
    expect(out).toContain('_mergeClass("base')
    expect(out).toContain('_mergeStyle("color:red')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it.each(ELEMENTS)('%s: missing class and style forwards with null base', (el) => {
    const out = transform(`function Comp(props) { return <${el} /> }`)
    expect(out).toContain('_mergeClass(null')
    expect(out).toContain('_mergeStyle(null')
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })
})

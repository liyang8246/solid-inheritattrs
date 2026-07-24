import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, transform } from './_helpers'

const ELEMENTS = [
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'td',
  'th',
  'caption',
  'colgroup',
  'col',
  'fieldset',
  'legend',
  'datalist',
  'optgroup',
  'output',
  'progress',
  'meter',
]

describe('html elements b - class/style forwarding', () => {
  for (const tag of ELEMENTS) {
    describe(tag, () => {
      it('forwards class to root element', () => {
        const output = transform(`function Comp(props) { return <${tag} class="${tag}">x</${tag}> }`)
        expect(output).toContain(`_mergeClass("${tag}`)
        expect(countMergeClassCalls(output)).toBe(1)
      })

      it('forwards style to root element', () => {
        const output = transform(`function Comp(props) { return <${tag} style="color:red">x</${tag}> }`)
        expect(output).toContain('_mergeStyle("color:red')
        expect(countMergeStyleCalls(output)).toBe(1)
      })

      it('forwards both class and style to root element', () => {
        const output = transform(`function Comp(props) { return <${tag} class="${tag}" style="color:red">x</${tag}> }`)
        expect(output).toContain(`_mergeClass("${tag}`)
        expect(output).toContain('_mergeStyle("color:red')
        expect(countMergeClassCalls(output)).toBe(1)
        expect(countMergeStyleCalls(output)).toBe(1)
      })

      it('uses null base when class and style are missing', () => {
        const output = transform(`function Comp(props) { return <${tag}>x</${tag}> }`)
        expect(output).toContain('_mergeClass(null')
        expect(output).toContain('_mergeStyle(null')
        expect(countMergeClassCalls(output)).toBe(1)
        expect(countMergeStyleCalls(output)).toBe(1)
      })
    })
  }
})

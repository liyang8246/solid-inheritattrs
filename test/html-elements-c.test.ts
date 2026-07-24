import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, transform } from './_helpers'

const ELEMENTS = [
  'header',
  'footer',
  'nav',
  'main',
  'section',
  'article',
  'aside',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'blockquote',
  'pre',
  'code',
] as const

for (const el of ELEMENTS) {
  describe(`element <${el}>`, () => {
    it('forwards class and style when no existing attrs', () => {
      const out = transform(`const C = (props) => <${el}>x</${el}>`)

      expect(countMergeClassCalls(out)).toBe(1)
      expect(countMergeStyleCalls(out)).toBe(1)
      expect(out).toContain('class={_mergeClass(null, props.class)}')
      expect(out).toContain('style={_mergeStyle(null, props.style)}')
    })

    it('merges existing class string', () => {
      const out = transform(`const C = (props) => <${el} class="${el}-class">x</${el}>`)

      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain(`_mergeClass("${el}-class`)
    })

    it('merges existing style string', () => {
      const out = transform(`const C = (props) => <${el} style="color:red">x</${el}>`)

      expect(countMergeStyleCalls(out)).toBe(1)
      expect(out).toContain('_mergeStyle("color:red')
    })

    it('merges both existing class and style', () => {
      const out = transform(`const C = (props) => <${el} class="${el}-class" style="color:red">x</${el}>`)

      expect(countMergeClassCalls(out)).toBe(1)
      expect(countMergeStyleCalls(out)).toBe(1)
      expect(out).toContain(`_mergeClass("${el}-class`)
      expect(out).toContain('_mergeStyle("color:red')
    })
  })
}

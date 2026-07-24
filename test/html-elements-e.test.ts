import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, transform } from './_helpers'

const ELEMENTS = [
  'sub',
  'sup',
  'time',
  'u',
  'dl',
  'dt',
  'dd',
  'figure',
  'figcaption',
  'picture',
  'details',
  'summary',
  'dialog',
  'menu',
  'canvas',
  'address',
] as const

describe('html elements (e) — class/style forwarding', () => {
  describe('forwards class when attribute is missing', () => {
    it.each(ELEMENTS)('%s', (tag) => {
      const out = transform(`const C = (props) => <${tag}>x</${tag}>`)
      expect(countMergeClassCalls(out)).toBe(1)
    })
  })

  describe('merges existing class string', () => {
    it.each(ELEMENTS)('%s', (tag) => {
      const out = transform(`const C = (props) => <${tag} class="base">x</${tag}>`)
      expect(out).toContain('_mergeClass("base')
    })
  })

  describe('forwards style when attribute is missing', () => {
    it.each(ELEMENTS)('%s', (tag) => {
      const out = transform(`const C = (props) => <${tag}>x</${tag}>`)
      expect(countMergeStyleCalls(out)).toBe(1)
    })
  })

  describe('merges both class and style', () => {
    it.each(ELEMENTS)('%s', (tag) => {
      const out = transform(`const C = (props) => <${tag} class="base" style="color:red">x</${tag}>`)
      expect(out).toContain('_mergeClass("base')
      expect(out).toContain('_mergeStyle("color:red')
    })
  })
})

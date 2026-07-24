import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, transform } from '../_helpers'

// Blackbox tests for HTML root elements (set D). For each element we verify
// class forwarding and style forwarding independently. Each test asserts:
//   - the merge helper (mergeClass / mergeStyle) is present in the output
//   - props.class / props.style is referenced (forwarding happened)
//   - the original class / style value is preserved (not dropped)
//   - exactly one merge call was injected for the single root element

const elements = [
  'code',
  'kbd',
  'samp',
  'var',
  'abbr',
  'b',
  'bdi',
  'bdo',
  'cite',
  'dfn',
  'em',
  'i',
  'mark',
  'q',
  's',
  'small',
]

describe('f04 — HTML root elements (set D): class forwarding', () => {
  for (const tag of elements) {
    it(`forwards props.class onto a root <${tag}> with existing class`, () => {
      const output = transform(
        `function Comp(props) { return <${tag} class="${tag}-cls">{props.children}</${tag}> }`,
      )
      expect(output).toContain('_mergeClass(')
      expect(output).toContain('props.class')
      expect(output).toContain(`${tag}-cls`)
      expect(countMergeClassCalls(output)).toBe(1)
    })
  }
})

describe('f04 — HTML root elements (set D): style forwarding', () => {
  for (const tag of elements) {
    it(`forwards props.style onto a root <${tag}> with existing style`, () => {
      const output = transform(
        `function Comp(props) { return <${tag} style={{ color: '${tag}-col' }}>{props.children}</${tag}> }`,
      )
      expect(output).toContain('_mergeStyle(')
      expect(output).toContain('props.style')
      expect(output).toContain(`${tag}-col`)
      expect(countMergeStyleCalls(output)).toBe(1)
    })
  }
})

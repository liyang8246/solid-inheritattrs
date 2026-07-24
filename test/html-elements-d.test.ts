import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, transform } from './_helpers'

const elements = ['kbd', 'samp', 'var', 'abbr', 'b', 'bdi', 'bdo', 'cite', 'dfn', 'em', 'i', 'mark', 'q', 's', 'small', 'strong'] as const

describe('html elements — part d', () => {
  for (const tag of elements) {
    describe(tag, () => {
      it('forwards class and style to a bare root element', () => {
        const output = transform(`const C = (props) => <${tag}>x</${tag}>`)

        expect(countMergeClassCalls(output)).toBe(1)
        expect(countMergeStyleCalls(output)).toBe(1)
      })

      it('merges an existing class attribute', () => {
        const output = transform(`const C = (props) => <${tag} class="${tag}-cls">x</${tag}>`)

        expect(output).toContain(`_mergeClass("${tag}-cls`)
        expect(countMergeClassCalls(output)).toBe(1)
      })

      it('merges an existing style attribute', () => {
        const output = transform(`const C = (props) => <${tag} style="color:red">x</${tag}>`)

        expect(output).toContain('_mergeStyle("color:red')
        expect(countMergeStyleCalls(output)).toBe(1)
      })

      it('skips class forwarding when already referencing props.class', () => {
        const output = transform(`const C = (props) => <${tag} class={props.class}>x</${tag}>`)

        expect(countMergeClassCalls(output)).toBe(0)
      })
    })
  }
})

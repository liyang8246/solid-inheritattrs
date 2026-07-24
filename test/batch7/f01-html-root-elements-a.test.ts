import { describe, expect, it } from 'vitest'
import { transform } from '../_helpers'

// For each HTML element used as a component's root DOM element, verify that
// the plugin forwards both `class` and `style` from props. Two tests per
// element (class + style) across 16 elements = 32 tests total.
// Self-closing void elements (img, input) are written without children.

const elements: Array<{ tag: string, selfClosing?: boolean }> = [
  { tag: 'div' },
  { tag: 'span' },
  { tag: 'p' },
  { tag: 'a' },
  { tag: 'img', selfClosing: true },
  { tag: 'button' },
  { tag: 'input', selfClosing: true },
  { tag: 'label' },
  { tag: 'form' },
  { tag: 'textarea' },
  { tag: 'select' },
  { tag: 'option' },
  { tag: 'ul' },
  { tag: 'ol' },
  { tag: 'li' },
  { tag: 'table' },
]

describe('class and style forwarding across HTML root elements', () => {
  for (const { tag, selfClosing } of elements) {
    it(`forwards props.class onto a root <${tag}>`, () => {
      const source = selfClosing
        ? `function Comp(props) { return <${tag} class="cls" /> }`
        : `function Comp(props) { return <${tag} class="cls">{props.children}</${tag}> }`
      const output = transform(source)
      expect(output).toContain('mergeClass')
      expect(output).toContain('props.class')
      expect(output).toContain('"cls"')
    })

    it(`forwards props.style onto a root <${tag}>`, () => {
      const source = selfClosing
        ? `function Comp(props) { return <${tag} style={{ color: 'red' }} /> }`
        : `function Comp(props) { return <${tag} style={{ color: 'red' }}>{props.children}</${tag}> }`
      const output = transform(source)
      expect(output).toContain('mergeStyle')
      expect(output).toContain('props.style')
      expect(output).toContain('color')
      expect(output).toContain('red')
    })
  }
})

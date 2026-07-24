import { describe, expect, it } from 'vitest'
import { transform } from '../blackbox/_helpers'

describe('html element variety forwarding', () => {
  const cases: Array<{ tag: string, selfClosing?: boolean }> = [
    { tag: 'div' },
    { tag: 'span' },
    { tag: 'button' },
    { tag: 'input', selfClosing: true },
    { tag: 'form' },
    { tag: 'section' },
    { tag: 'article' },
    { tag: 'header' },
    { tag: 'footer' },
    { tag: 'nav' },
    { tag: 'aside' },
    { tag: 'main' },
    { tag: 'ul' },
    { tag: 'ol' },
    { tag: 'li' },
    { tag: 'table' },
    { tag: 'p' },
    { tag: 'label' },
  ]

  for (const { tag, selfClosing } of cases) {
    it(`forwards class/style to <${tag}> root`, () => {
      const source = selfClosing
        ? `function Comp(props) { return <${tag} class="cls" /> }`
        : `function Comp(props) { return <${tag} class="cls">{props.children}</${tag}> }`
      const output = transform(source)

      // mergeClass call present with original class string preserved
      expect(output).toContain('_mergeClass("cls"')

      // forwards props.class and props.style
      expect(output).toContain('props.class')
      expect(output).toContain('props.style')

      // original class string preserved
      expect(output).toContain('"cls"')

      // exactly one mergeClass call (import uses `_mergeClass,` not `_mergeClass(`)
      const mergeClassCalls = output.match(/_mergeClass\(/g) ?? []
      expect(mergeClassCalls).toHaveLength(1)
    })
  }
})

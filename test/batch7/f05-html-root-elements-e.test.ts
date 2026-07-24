import { describe, expect, it } from 'vitest'
import { transform } from '../_helpers'

// Blackbox tests: class and style forwarding must work regardless of which
// HTML element serves as the component's root DOM element. For each element
// below we verify two things:
//   1. class forwarding — props.class is referenced, the original class
//      string literal is preserved, and the mergeClass helper is present.
//   2. style forwarding — props.style is referenced, the original style
//      value is preserved, and the mergeStyle helper is present.

const HTML_ROOT_ELEMENTS = [
  'strong',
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
] as const

describe('f05 — class and style forwarding on additional HTML root elements', () => {
  for (const tag of HTML_ROOT_ELEMENTS) {
    it(`forwards props.class onto a root <${tag}> with existing class`, () => {
      const output = transform(
        `function Comp(props) { return <${tag} class="cls">{props.children}</${tag}> }`,
      )
      expect(output).toContain('mergeClass')
      expect(output).toContain('props.class')
      expect(output).toContain('"cls"')
    })

    it(`forwards props.style onto a root <${tag}> with existing style`, () => {
      const output = transform(
        `function Comp(props) { return <${tag} style={{ color: 'red' }}>{props.children}</${tag}> }`,
      )
      expect(output).toContain('mergeStyle')
      expect(output).toContain('props.style')
      expect(output).toContain('color')
      expect(output).toContain('red')
    })
  }
})

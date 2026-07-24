import { describe, expect, it } from 'vitest'
import { transform } from '../blackbox/_helpers'

// These tests target the content and format of the compile-time error
// messages the plugin throws when a top-level component function returns a
// non-DOM root (a component tag or a Fragment). Only top-level functions
// throw; the error must name the component and the offending tag(s).

describe('error messages for non-DOM roots', () => {
  describe('component name is extracted into the error', () => {
    it('uses the FunctionDeclaration name', () => {
      expect(() => transform('function MyCard(props) { return <Show /> }')).toThrow(/Component "MyCard"/)
    })

    it('uses the VariableDeclarator name for an arrow function', () => {
      expect(() => transform('const MyCard = (props) => <Show />')).toThrow(/Component "MyCard"/)
    })

    it('uses the VariableDeclarator name for a function expression', () => {
      expect(() => transform('const MyCard = function(props) { return <Show /> }')).toThrow(/Component "MyCard"/)
    })

    it('labels an anonymous default export function as "default export"', () => {
      expect(() => transform('export default function(props) { return <Show /> }')).toThrow(/Component "default export"/)
    })

    it('labels a default export arrow function as "default export"', () => {
      expect(() => transform('export default (props) => <Show />')).toThrow(/Component "default export"/)
    })

    it('uses the named export function name', () => {
      expect(() => transform('export function MyComp(props) { return <Show /> }')).toThrow(/Component "MyComp"/)
    })
  })

  describe('offending tag name is included in the error', () => {
    it('lists the capitalized tag for a SolidJS component root', () => {
      expect(() => transform('function Card(props) { return <Show /> }')).toThrow(/<Show>/)
    })

    it('lists every non-DOM tag across ternary branches', () => {
      const code = 'function Card(props) { return props.cond ? <Show /> : <For /> }'
      expect(() => transform(code)).toThrow(/<Show>/)
      expect(() => transform(code)).toThrow(/<For>/)
    })

    it('renders a JSXMemberExpression tag as dotted path', () => {
      expect(() => transform('function Card(props) { return <Foo.Bar /> }')).toThrow(/<Foo\.Bar>/)
    })

    it('lists a user-defined capitalized component tag', () => {
      expect(() => transform('function Card(props) { return <MyWidget /> }')).toThrow(/<MyWidget>/)
    })
  })

  describe('error message format', () => {
    it('is prefixed with the [solid-attr-forward] marker', () => {
      expect(() => transform('function Card(props) { return <Show /> }')).toThrow(/\[solid-attr-forward\]/)
    })

    it('uses the Fragment wording and never the non-DOM wording for a Fragment root', () => {
      let message = ''
      try {
        transform('function Card(props) { return <>x</> }')
      }
      catch (e) {
        message = (e as Error).message
      }
      expect(message).toMatch(/Fragment/)
      expect(message).not.toMatch(/non-DOM/)
    })
  })

  describe('side effects when the error is thrown', () => {
    it('throws before the runtime import is injected (no output produced)', () => {
      let output = ''
      let threw = false
      try {
        output = transform('function Card(props) { return <Show /> }')
      }
      catch {
        threw = true
      }
      expect(threw).toBe(true)
      // Nothing was emitted — the throw happens during the component visitor,
      // before the Program.exit visitor that prepends the runtime import.
      expect(output).toBe('')
      expect(output).not.toContain('@liyang8246/solid-attr-forward/runtime')
    })
  })
})

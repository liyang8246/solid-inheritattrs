import { describe, expect, it } from 'vitest'
import { solidAttrForward } from '../../src/index'

const plugin = solidAttrForward()
const fn = plugin.transform as any

describe('vite plugin file filtering and transform behavior', () => {
  describe('valid extensions produce a transform result', () => {
    // 1
    it('returns an object with code for .jsx files', () => {
      const result = fn('function C(props){return <div/>}', 'foo.jsx')
      expect(result).not.toBeNull()
      expect(result).toHaveProperty('code')
      expect(typeof result.code).toBe('string')
    })

    // 2
    it('returns an object with code for .tsx files', () => {
      const result = fn('function C(props){return <div/>}', 'foo.tsx')
      expect(result).not.toBeNull()
      expect(result).toHaveProperty('code')
      expect(typeof result.code).toBe('string')
    })
  })

  describe('invalid extensions return null', () => {
    // The filter regex /.[jt]sx$/ only matches .jsx and .tsx.
    // 3
    it('returns null for .js files', () => {
      expect(fn('const x = 1', 'foo.js')).toBeNull()
    })

    // 4
    it('returns null for .ts files', () => {
      expect(fn('const x = 1', 'foo.ts')).toBeNull()
    })

    // 5
    it('returns null for .vue files', () => {
      expect(fn('<template/>', 'foo.vue')).toBeNull()
    })

    // 6
    it('returns null for .css files', () => {
      expect(fn('a { color: red }', 'foo.css')).toBeNull()
    })

    // 7
    it('returns null for .json files', () => {
      expect(fn('{ "a": 1 }', 'foo.json')).toBeNull()
    })

    // 8
    it('returns null for .html files', () => {
      expect(fn('<div></div>', 'foo.html')).toBeNull()
    })

    // 9
    it('returns null for .mjs files', () => {
      expect(fn('export const x = 1', 'foo.mjs')).toBeNull()
    })

    // 10
    it('returns null for .cjs files', () => {
      expect(fn('module.exports = {}', 'foo.cjs')).toBeNull()
    })
  })

  describe('query params defeat the filter (regex anchors to end)', () => {
    // 11
    it('returns null for .jsx with query params', () => {
      expect(fn('function C(props){return <div/>}', 'foo.jsx?v=1')).toBeNull()
    })

    // 12
    it('returns null for .tsx with query params', () => {
      expect(fn('function C(props){return <div/>}', 'foo.tsx?v=1')).toBeNull()
    })
  })

  describe('plugin shape', () => {
    // 13
    it('has name "solid-attr-forward"', () => {
      expect(plugin.name).toBe('solid-attr-forward')
    })

    // 14
    it('has enforce "pre"', () => {
      expect(plugin.enforce).toBe('pre')
    })
  })

  describe('runtime import injection', () => {
    const component = 'function Card(props){return <div class="card">{props.children}</div>}'

    // 15
    it('includes the runtime import in .jsx output when a component is present', () => {
      const result = fn(component, 'card.jsx')
      expect(result).not.toBeNull()
      expect(result.code).toContain('@liyang8246/solid-attr-forward/runtime')
    })

    // 16
    it('includes the runtime import in .tsx output when a component is present', () => {
      const result = fn(component, 'card.tsx')
      expect(result).not.toBeNull()
      expect(result.code).toContain('@liyang8246/solid-attr-forward/runtime')
    })

    // 17
    it('does NOT include the runtime import in .jsx output without a component', () => {
      const result = fn('const x = 1', 'plain.jsx')
      expect(result).not.toBeNull()
      expect(result.code).not.toContain('@liyang8246/solid-attr-forward')
    })
  })

  describe('typescript parsing', () => {
    // 18 — NOTE: the plugin only enables the typescript *parser* plugin
    // (parserOpts.plugins), NOT @babel/preset-typescript. So TS type
    // annotations are PARSED successfully but PRESERVED in the output —
    // they are NOT stripped. This test asserts the actual behavior.
    it('parses .tsx with TS type annotations and preserves them in output (parser-only, not stripped)', () => {
      const result = fn(
        'function Card(props: { x: number }): JSX.Element { return <div/> }',
        'card.tsx',
      )
      expect(result).not.toBeNull()
      // type annotations survive into the generated code
      expect(result.code).toContain(': {')
      expect(result.code).toContain('number')
      expect(result.code).toContain('JSX.Element')
    })
  })

  describe('source map', () => {
    // 19
    it('returns a map property for .jsx results', () => {
      const result = fn('function C(props){return <div/>}', 'foo.jsx')
      expect(result).not.toBeNull()
      expect(result).toHaveProperty('map')
      expect(result.map).toBeTruthy()
      expect(typeof result.map).toBe('object')
    })

    // 20
    it('returns a map property for .tsx results', () => {
      const result = fn('function C(props){return <div/>}', 'foo.tsx')
      expect(result).not.toBeNull()
      expect(result).toHaveProperty('map')
      expect(result.map).toBeTruthy()
      expect(typeof result.map).toBe('object')
    })
  })
})

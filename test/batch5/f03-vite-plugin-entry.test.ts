import { describe, expect, it } from 'vitest'
import { solidAttrForward } from '../../src/index'

const plugin = solidAttrForward()
const transform = plugin.transform as (code: string, id: string) => { code: string, map: any } | null

describe('solidAttrForward vite plugin entry', () => {
  describe('plugin shape', () => {
    it('has name "solid-attr-forward"', () => {
      expect(plugin.name).toBe('solid-attr-forward')
    })

    it('has enforce "pre"', () => {
      expect(plugin.enforce).toBe('pre')
    })
  })

  describe('file filtering', () => {
    it('returns { code, map } for .jsx files', () => {
      const result = transform('function C(props){return <div/>}', 'foo.jsx')
      expect(result).not.toBeNull()
      expect(result!).toHaveProperty('code')
    })

    it('returns { code, map } for .tsx files', () => {
      const result = transform('function C(props){return <div/>}', 'foo.tsx')
      expect(result).not.toBeNull()
      expect(result!).toHaveProperty('code')
    })

    it('returns null for .js files', () => {
      expect(transform('const x = 1', 'foo.js')).toBeNull()
    })

    it('returns null for .ts files', () => {
      expect(transform('const x = 1', 'foo.ts')).toBeNull()
    })

    it('returns null for .vue files', () => {
      expect(transform('const x = 1', 'foo.vue')).toBeNull()
    })

    it('returns null for .css files', () => {
      expect(transform('a{}', 'foo.css')).toBeNull()
    })

    it('returns null for .json files', () => {
      expect(transform('{}', 'foo.json')).toBeNull()
    })
  })

  describe('source map', () => {
    it('returns a map object for .tsx files', () => {
      const result = transform('function C(props){return <div/>}', 'foo.tsx')
      expect(result).not.toBeNull()
      expect(result!.map).toBeTypeOf('object')
      expect(result!.map).toBeTruthy()
    })
  })

  describe('runtime import injection', () => {
    it('includes runtime import when component has props + DOM root', () => {
      const result = transform(
        'function Card(props){return <div class="card">{props.children}</div>}',
        'foo.tsx',
      )
      expect(result).not.toBeNull()
      expect(result!.code).toContain('@liyang8246/solid-attr-forward/runtime')
    })

    it('does NOT include runtime import when code has no components', () => {
      const result = transform('const x = 1 + 2', 'foo.tsx')
      expect(result).not.toBeNull()
      expect(result!.code).not.toContain('solid-attr-forward/runtime')
    })
  })

  describe('edge cases', () => {
    // The filter regex /.[jt]sx$/ anchors to the end of the id string, so an id
    // with a query string (e.g. ?v=1) no longer ends in .tsx and returns null.
    it('returns null for id with query params (regex anchors to end)', () => {
      expect(transform('function C(p){return <div/>}', 'foo.tsx?v=1')).toBeNull()
    })

    it('preserves existing imports', () => {
      const result = transform(
        `import { createSignal } from 'solid-js'\nfunction C(props){return <div/>}`,
        'foo.tsx',
      )
      expect(result).not.toBeNull()
      expect(result!.code).toContain('solid-js')
    })

    // A .jsx file with only plain JS (no JSX) is still passed through babel and
    // returned with code/map — it simply has no runtime import injected.
    it('still transforms plain JS (no JSX) in .jsx files without runtime import', () => {
      const result = transform('const x = 1', 'foo.jsx')
      expect(result).not.toBeNull()
      expect(result!.code).not.toContain('solid-attr-forward/runtime')
    })

    // Empty code produces an empty result.code (falsy), so the plugin returns null.
    it('returns null for empty string code in .tsx', () => {
      expect(transform('', 'foo.tsx')).toBeNull()
    })
  })
})

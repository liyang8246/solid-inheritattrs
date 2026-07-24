import { describe, expect, it } from 'vitest'
import { mergeStyle } from '../../src/runtime'

describe('mergeStyle runtime helper', () => {
  it('concatenates two strings with a semicolon', () => {
    expect(mergeStyle('color: red', 'background: blue')).toBe('color: red;background: blue')
  })

  it('returns base when incoming is null', () => {
    expect(mergeStyle('color: red', null)).toBe('color: red')
  })

  it('returns base when incoming is an empty string', () => {
    expect(mergeStyle('color: red', '')).toBe('color: red')
  })

  it('returns incoming when base is null', () => {
    expect(mergeStyle(null, 'color: red')).toBe('color: red')
  })

  it('returns incoming when base is an empty string', () => {
    expect(mergeStyle('', 'color: red')).toBe('color: red')
  })

  it('returns base (null) when both are null', () => {
    expect(mergeStyle(null, null)).toBeNull()
  })

  it('returns base (empty string) when both are empty strings', () => {
    expect(mergeStyle('', '')).toBe('')
  })

  it('shallow-merges two objects, incoming overriding same keys', () => {
    expect(mergeStyle({ color: 'red' }, { color: 'blue' })).toEqual({ color: 'blue' })
  })

  it('shallow-merges two objects with different keys', () => {
    expect(mergeStyle({ color: 'red' }, { background: 'blue' })).toEqual({
      color: 'red',
      background: 'blue',
    })
  })

  it('returns incoming object when base is string (mixed types)', () => {
    expect(mergeStyle('color: red', { background: 'blue' })).toEqual({ background: 'blue' })
  })

  it('returns incoming string when base is object (mixed types)', () => {
    expect(mergeStyle({ color: 'red' }, 'background: blue')).toBe('background: blue')
  })

  it('merges CSS custom properties alongside regular properties', () => {
    expect(mergeStyle({ '--my-var': 'red' }, { color: 'blue' })).toEqual({
      '--my-var': 'red',
      'color': 'blue',
    })
  })

  it('shallow-merges nested objects — incoming overrides entire nested key', () => {
    expect(mergeStyle({ a: { b: 1 } }, { a: { c: 2 } })).toEqual({ a: { c: 2 } })
  })

  it('returns an empty object when both inputs are empty objects', () => {
    expect(mergeStyle({}, {})).toEqual({})
  })

  it('merges objects containing numeric values', () => {
    expect(mergeStyle({ width: 100 }, { height: 200 })).toEqual({
      width: 100,
      height: 200,
    })
  })

  it('returns incoming when incoming is false (false is not treated as null/empty)', () => {
    // Unlike mergeClass, mergeStyle does not check `=== false`,
    // so `false` falls through to the mixed-types branch and returns incoming.
    expect(mergeStyle({ color: 'red' }, false)).toBe(false)
  })
})

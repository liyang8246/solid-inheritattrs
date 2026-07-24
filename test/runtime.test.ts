import { describe, expect, it } from 'vitest'
import { mergeClass, mergeStyle } from '../src/runtime'

describe('mergeClass', () => {
  it('concatenates two strings with a space', () => {
    expect(mergeClass('card', 'highlight')).toBe('card highlight')
  })

  it('returns base when incoming is null', () => {
    expect(mergeClass('card', null)).toBe('card')
  })

  it('returns base when incoming is undefined', () => {
    expect(mergeClass('card', undefined)).toBe('card')
  })

  it('returns base when incoming is false', () => {
    expect(mergeClass('card', false)).toBe('card')
  })

  it('returns base when incoming is empty string', () => {
    expect(mergeClass('card', '')).toBe('card')
  })

  it('returns incoming when base is null', () => {
    expect(mergeClass(null, 'highlight')).toBe('highlight')
  })

  it('returns incoming when base is undefined', () => {
    expect(mergeClass(undefined, 'highlight')).toBe('highlight')
  })

  it('returns incoming when base is false', () => {
    expect(mergeClass(false, 'highlight')).toBe('highlight')
  })

  it('returns incoming when base is empty string', () => {
    expect(mergeClass('', 'highlight')).toBe('highlight')
  })

  it('returns base (null) when both are null', () => {
    expect(mergeClass(null, null)).toBeNull()
  })

  it('returns base when incoming is empty string even if base is false', () => {
    // incoming '' is checked first and triggers the early return of base.
    expect(mergeClass(false, '')).toBe(false)
  })

  it('wraps string base + object incoming into an array', () => {
    expect(mergeClass('card', { active: true })).toEqual(['card', { active: true }])
  })

  it('wraps object base + string incoming into an array', () => {
    expect(mergeClass({ active: true }, 'card')).toEqual([{ active: true }, 'card'])
  })

  it('wraps two objects into an array', () => {
    expect(mergeClass({ a: true }, { b: true })).toEqual([{ a: true }, { b: true }])
  })

  it('treats number 0 as a valid incoming and wraps into an array', () => {
    // 0 is not caught by == null, === false, or === '' (strict equality)
    expect(mergeClass('card', 0)).toEqual(['card', 0])
  })

  it('treats number 0 as a valid base and wraps into an array', () => {
    expect(mergeClass(0, 'card')).toEqual([0, 'card'])
  })

  it('wraps string base + array incoming into a nested array', () => {
    expect(mergeClass('card', ['a', 'b'])).toEqual(['card', ['a', 'b']])
  })

  it('concatenates identical strings without deduplication', () => {
    expect(mergeClass('card', 'card')).toBe('card card')
  })
})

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

describe('mergeClass edge cases', () => {
  it('returns base when incoming is empty string', () => {
    expect(mergeClass('', '')).toBe('')
  })

  it('concatenates two non-empty strings with a space', () => {
    expect(mergeClass('a', 'b')).toBe('a b')
  })

  it('returns base null when incoming is null', () => {
    expect(mergeClass(null, null)).toBe(null)
  })

  it('returns base false when incoming is false', () => {
    expect(mergeClass(false, false)).toBe(false)
  })

  it('returns base undefined when incoming is undefined', () => {
    expect(mergeClass(undefined, undefined)).toBe(undefined)
  })

  it('wraps number base and string incoming in an array', () => {
    expect(mergeClass(0, 'x')).toEqual([0, 'x'])
  })

  it('wraps string base and number incoming in an array', () => {
    expect(mergeClass('x', 0)).toEqual(['x', 0])
  })

  it('wraps two booleans in an array', () => {
    expect(mergeClass(true, true)).toEqual([true, true])
  })

  it('wraps string base and object incoming in an array', () => {
    expect(mergeClass('a', { active: true })).toEqual(['a', { active: true }])
  })

  it('wraps object base and string incoming in an array', () => {
    expect(mergeClass({ active: true }, 'a')).toEqual([{ active: true }, 'a'])
  })

  it('wraps two arrays in an array', () => {
    expect(mergeClass([], [])).toEqual([[], []])
  })

  it('wraps string base and array incoming in an array', () => {
    expect(mergeClass('a', ['b', 'c'])).toEqual(['a', ['b', 'c']])
  })
})

describe('mergeStyle edge cases', () => {
  it('concatenates two non-empty strings with a semicolon', () => {
    expect(mergeStyle('a:1', 'b:2')).toBe('a:1;b:2')
  })

  it('returns base when incoming is empty string', () => {
    expect(mergeStyle('', '')).toBe('')
  })

  it('returns base null when incoming is null', () => {
    expect(mergeStyle(null, null)).toBe(null)
  })

  it('returns base object when incoming is null', () => {
    expect(mergeStyle({ a: 1 }, null)).toEqual({ a: 1 })
  })

  it('returns incoming object when base is null', () => {
    expect(mergeStyle(null, { a: 1 })).toEqual({ a: 1 })
  })

  it('returns incoming false when types are mixed (object base, boolean incoming)', () => {
    expect(mergeStyle({ a: 1 }, false)).toBe(false)
  })

  it('performs shallow merge with incoming overriding nested keys', () => {
    expect(mergeStyle({ a: { b: 1 } }, { a: { c: 2 } })).toEqual({ a: { c: 2 } })
  })

  it('returns incoming string when types are mixed (number base, string incoming)', () => {
    expect(mergeStyle(0, 'x')).toBe('x')
  })
})

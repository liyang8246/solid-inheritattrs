import { describe, expect, it } from 'vitest'
import { mergeClass, mergeStyle } from '../../src/runtime'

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

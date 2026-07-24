import { describe, expect, it } from 'vitest'
import { mergeClass, mergeStyle } from '../src/runtime'

describe('mergeClass', () => {
  it('concatenates two non-empty strings with a space', () => {
    expect(mergeClass('a', 'b')).toBe('a b')
  })

  it('returns incoming when base is null', () => {
    expect(mergeClass(null, 'b')).toBe('b')
  })

  it('returns base when incoming is null', () => {
    expect(mergeClass('a', null)).toBe('a')
  })

  it('returns null when both arguments are null', () => {
    expect(mergeClass(null, null)).toBeNull()
  })

  it('returns incoming when base is empty string', () => {
    expect(mergeClass('', 'b')).toBe('b')
  })

  it('returns base when incoming is empty string', () => {
    expect(mergeClass('a', '')).toBe('a')
  })

  it('returns empty string when both arguments are empty strings', () => {
    expect(mergeClass('', '')).toBe('')
  })

  it('returns incoming when base is undefined', () => {
    expect(mergeClass(undefined, 'b')).toBe('b')
  })

  it('returns base when incoming is undefined', () => {
    expect(mergeClass('a', undefined)).toBe('a')
  })

  it('returns undefined when both arguments are undefined', () => {
    expect(mergeClass(undefined, undefined)).toBeUndefined()
  })

  it('returns incoming when base is false', () => {
    expect(mergeClass(false, 'b')).toBe('b')
  })

  it('returns base when incoming is false', () => {
    expect(mergeClass('a', false)).toBe('a')
  })

  it('preserves trailing space in base', () => {
    expect(mergeClass('a ', 'b')).toBe('a  b')
  })

  it('preserves leading space in incoming', () => {
    expect(mergeClass('a', ' b')).toBe('a  b')
  })

  it('combines trailing and leading spaces from both arguments', () => {
    expect(mergeClass('a ', ' b')).toBe('a   b')
  })

  it('handles whitespace-only base as a non-empty string', () => {
    expect(mergeClass(' ', 'b')).toBe('  b')
  })

  it('does not deduplicate duplicate classes', () => {
    expect(mergeClass('foo', 'foo')).toBe('foo foo')
  })

  it('preserves duplicates across multi-word arguments', () => {
    expect(mergeClass('a b', 'a b')).toBe('a b a b')
  })

  it('concatenates multi-word class strings', () => {
    expect(mergeClass('a b c', 'd e f')).toBe('a b c d e f')
  })

  it('concatenates single-character class names', () => {
    expect(mergeClass('x', 'y')).toBe('x y')
  })

  it('concatenates very long strings', () => {
    const base = 'x'.repeat(500)
    const incoming = 'y'.repeat(500)
    expect(mergeClass(base, incoming)).toBe(`${base} ${incoming}`)
  })

  it('handles hyphenated class names', () => {
    expect(mergeClass('btn-primary', 'is-active')).toBe('btn-primary is-active')
  })

  it('handles special characters in class names', () => {
    expect(mergeClass('a!b', 'c@d')).toBe('a!b c@d')
  })

  it('handles BEM-style class names', () => {
    expect(mergeClass('card__title', 'card--active')).toBe('card__title card--active')
  })

  it('handles unicode emoji in class names', () => {
    expect(mergeClass('🎉', '🎈')).toBe('🎉 🎈')
  })

  it('handles CJK characters in class names', () => {
    expect(mergeClass('日本語', '中文')).toBe('日本語 中文')
  })

  it('treats single-digit numeric strings as classes', () => {
    expect(mergeClass('1', '2')).toBe('1 2')
  })

  it('treats multi-digit numeric strings as classes', () => {
    expect(mergeClass('123', '456')).toBe('123 456')
  })

  it('returns array form when base is string and incoming is number', () => {
    expect(mergeClass('a', 123)).toEqual(['a', 123])
  })

  it('returns array form when base is number and incoming is string', () => {
    expect(mergeClass(123, 'b')).toEqual([123, 'b'])
  })

  it('returns array form when both arguments are numbers', () => {
    expect(mergeClass(1, 2)).toEqual([1, 2])
  })

  it('returns array form when base is object and incoming is string', () => {
    expect(mergeClass({ active: true }, 'b')).toEqual([{ active: true }, 'b'])
  })
})

describe('mergeStyle', () => {
  it('incoming overrides base for the same key', () => {
    expect(mergeStyle({ color: 'red' }, { color: 'blue' })).toEqual({ color: 'blue' })
  })

  it('returns incoming when base is null', () => {
    expect(mergeStyle(null, { color: 'red' })).toEqual({ color: 'red' })
  })

  it('returns base when incoming is null', () => {
    expect(mergeStyle({ color: 'red' }, null)).toEqual({ color: 'red' })
  })

  it('returns null when both arguments are null', () => {
    expect(mergeStyle(null, null)).toBeNull()
  })

  it('returns incoming when base is empty object', () => {
    expect(mergeStyle({}, { color: 'red' })).toEqual({ color: 'red' })
  })

  it('returns base when incoming is empty object', () => {
    expect(mergeStyle({ color: 'red' }, {})).toEqual({ color: 'red' })
  })

  it('returns empty object when both arguments are empty objects', () => {
    expect(mergeStyle({}, {})).toEqual({})
  })

  it('merges different keys from both objects', () => {
    expect(mergeStyle({ color: 'red' }, { fontSize: '12px' })).toEqual({ color: 'red', fontSize: '12px' })
  })

  it('merges multiple properties with incoming overriding shared keys', () => {
    expect(mergeStyle({ color: 'red', fontSize: '12px' }, { color: 'blue', margin: '5px' })).toEqual({ color: 'blue', fontSize: '12px', margin: '5px' })
  })

  it('shallow merges nested objects so incoming replaces base nested object', () => {
    expect(mergeStyle({ inner: { a: 1 } }, { inner: { b: 2 } })).toEqual({ inner: { b: 2 } })
  })

  it('overrides CSS custom properties for the same name', () => {
    expect(mergeStyle({ '--my-var': 'red' }, { '--my-var': 'blue' })).toEqual({ '--my-var': 'blue' })
  })

  it('merges distinct CSS custom properties', () => {
    expect(mergeStyle({ '--foo': '1' }, { '--bar': '2' })).toEqual({ '--bar': '2', '--foo': '1' })
  })

  it('overrides numeric values for the same key', () => {
    expect(mergeStyle({ opacity: 1 }, { opacity: 0.5 })).toEqual({ opacity: 0.5 })
  })

  it('adds numeric values under different keys', () => {
    expect(mergeStyle({ opacity: 1 }, { zIndex: 10 })).toEqual({ opacity: 1, zIndex: 10 })
  })

  it('returns incoming when base is undefined', () => {
    expect(mergeStyle(undefined, { color: 'red' })).toEqual({ color: 'red' })
  })

  it('returns base when incoming is undefined', () => {
    expect(mergeStyle({ color: 'red' }, undefined)).toEqual({ color: 'red' })
  })

  it('returns undefined when both arguments are undefined', () => {
    expect(mergeStyle(undefined, undefined)).toBeUndefined()
  })

  it('retains key with undefined value when incoming overrides', () => {
    expect(mergeStyle({ color: 'red' }, { color: undefined })).toStrictEqual({ color: undefined })
  })

  it('keeps other base keys when incoming overrides one with undefined', () => {
    expect(mergeStyle({ color: 'red', fontSize: '12px' }, { color: undefined })).toStrictEqual({ color: undefined, fontSize: '12px' })
  })

  it('merges vendor-prefixed properties with different keys', () => {
    expect(mergeStyle({ WebkitTransform: 'rotate(1deg)' }, { MozTransform: 'rotate(2deg)' })).toEqual({ MozTransform: 'rotate(2deg)', WebkitTransform: 'rotate(1deg)' })
  })

  it('overrides vendor-prefixed property for the same key', () => {
    expect(mergeStyle({ WebkitTransform: 'rotate(1deg)' }, { WebkitTransform: 'rotate(2deg)' })).toEqual({ WebkitTransform: 'rotate(2deg)' })
  })

  it('merges computed keys with the same property name', () => {
    const key = 'color'
    expect(mergeStyle({ [key]: 'red' }, { [key]: 'blue' })).toEqual({ color: 'blue' })
  })

  it('concatenates string styles with a semicolon separator', () => {
    expect(mergeStyle('color:red', 'color:blue')).toBe('color:red;color:blue')
  })

  it('returns incoming object when base is string and incoming is object', () => {
    expect(mergeStyle('color:red', { color: 'blue' })).toEqual({ color: 'blue' })
  })

  it('returns incoming string when base is object and incoming is string', () => {
    expect(mergeStyle({ color: 'red' }, 'color:blue')).toBe('color:blue')
  })

  it('returns incoming when base is empty string', () => {
    expect(mergeStyle('', { color: 'red' })).toEqual({ color: 'red' })
  })

  it('returns base when incoming is empty string', () => {
    expect(mergeStyle({ color: 'red' }, '')).toEqual({ color: 'red' })
  })

  it('returns empty string when both arguments are empty strings', () => {
    expect(mergeStyle('', '')).toBe('')
  })

  it('overrides multiple keys in a single merge', () => {
    expect(mergeStyle({ a: 1, b: 2, c: 3 }, { a: 10, b: 20 })).toEqual({ a: 10, b: 20, c: 3 })
  })

  it('merges mixed value types across keys', () => {
    expect(mergeStyle({ color: 'red', count: 1 }, { active: true, color: undefined })).toStrictEqual({ active: true, color: undefined, count: 1 })
  })

  it('merges many distinct properties from incoming', () => {
    expect(mergeStyle({ a: 1, b: 2 }, { c: 3, d: 4, e: 5 })).toEqual({ a: 1, b: 2, c: 3, d: 4, e: 5 })
  })

  it('overrides base value with a different value type', () => {
    expect(mergeStyle({ width: 100 }, { width: 'auto' })).toEqual({ width: 'auto' })
  })
})

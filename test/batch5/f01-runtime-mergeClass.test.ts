import { describe, expect, it } from 'vitest'
import { mergeClass } from '../../src/runtime'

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

import { describe, expect, it } from 'vitest'
import { transform } from '../blackbox/_helpers'

/**
 * Extract the generated local UID for `mergeClass` from the import statement.
 * The import looks like: `import { mergeClass as _mergeClass2, ... } from "..."`
 */
function extractClassUid(output: string): string {
  const match = output.match(/mergeClass as ([\w$]+)/)
  return match ? match[1] : ''
}

/**
 * Extract the generated local UID for `mergeStyle` from the import statement.
 */
function extractStyleUid(output: string): string {
  const match = output.match(/mergeStyle as ([\w$]+)/)
  return match ? match[1] : ''
}

/**
 * Assert that the UID extracted from the import is the SAME identifier used in
 * the call expression (`_mergeClass(...)` / `_mergeStyle(...)`). A mismatch
 * between the import name and the call name would be a consistency bug.
 */
function assertUidConsistency(output: string, classUid: string, styleUid: string): void {
  expect(classUid.length).toBeGreaterThan(0)
  expect(styleUid.length).toBeGreaterThan(0)
  // import statement references both UIDs
  expect(output).toContain(`mergeClass as ${classUid}`)
  expect(output).toContain(`mergeStyle as ${styleUid}`)
  // call expressions use the exact same identifiers
  expect(output).toContain(`${classUid}(`)
  expect(output).toContain(`${styleUid}(`)
}

describe('uid collision safety', () => {
  it('uses default _mergeClass / _mergeStyle when there is no collision', () => {
    const output = transform(
      'function Card(props) { return <div class="c">{props.children}</div> }',
    )
    const classUid = extractClassUid(output)
    const styleUid = extractStyleUid(output)
    expect(classUid).toBe('_mergeClass')
    expect(styleUid).toBe('_mergeStyle')
    assertUidConsistency(output, classUid, styleUid)
  })

  it('suffixed the class helper when _mergeClass is already bound', () => {
    const output = transform(
      'const _mergeClass = 1; function Card(props) { return <div class="c">{props.children}</div> }',
    )
    const classUid = extractClassUid(output)
    const styleUid = extractStyleUid(output)
    // class helper gets a new name; style helper is untouched
    expect(classUid).toBe('_mergeClass2')
    expect(styleUid).toBe('_mergeStyle')
    assertUidConsistency(output, classUid, styleUid)
  })

  it('suffixed the style helper when _mergeStyle is already bound', () => {
    const output = transform(
      'let _mergeStyle = 1; function Card(props) { return <div style={{ color: "red" }}>{props.children}</div> }',
    )
    const classUid = extractClassUid(output)
    const styleUid = extractStyleUid(output)
    expect(classUid).toBe('_mergeClass')
    expect(styleUid).toBe('_mergeStyle2')
    assertUidConsistency(output, classUid, styleUid)
  })

  it('suffixed both helpers when _mergeClass and _mergeStyle are both bound', () => {
    const output = transform(
      'const _mergeClass = 1; const _mergeStyle = 1; function Card(props) { return <div class="c" style={{ color: "red" }}>{props.children}</div> }',
    )
    const classUid = extractClassUid(output)
    const styleUid = extractStyleUid(output)
    expect(classUid).toBe('_mergeClass2')
    expect(styleUid).toBe('_mergeStyle2')
    assertUidConsistency(output, classUid, styleUid)
  })

  it('does NOT collide with a binding named mergeClass (no underscore)', () => {
    // generateUidIdentifier prefixes with _, so `mergeClass` and `_mergeClass`
    // are distinct identifiers — no collision expected.
    const output = transform(
      'function mergeClass() {} function Card(props) { return <div class="c">{props.children}</div> }',
    )
    const classUid = extractClassUid(output)
    expect(classUid).toBe('_mergeClass')
    assertUidConsistency(output, classUid, extractStyleUid(output))
  })

  it('does NOT collide with a binding named mergeStyle (no underscore)', () => {
    const output = transform(
      'const mergeStyle = 1; function Card(props) { return <div class="c">{props.children}</div> }',
    )
    const styleUid = extractStyleUid(output)
    expect(styleUid).toBe('_mergeStyle')
    assertUidConsistency(output, extractClassUid(output), styleUid)
  })

  it('uses the same generated UID in both the import statement and the call expression', () => {
    const output = transform(
      'const _mergeClass = 1; function Card(props) { return <div class="c">{props.children}</div> }',
    )
    const classUid = extractClassUid(output)
    expect(classUid).toBe('_mergeClass2')
    // import and call must agree
    expect(output).toContain(`mergeClass as ${classUid}`)
    expect(output).toContain(`${classUid}(`)
    // the unsuffixed name must NOT appear as a call (would mean import/call mismatch)
    expect(output).not.toContain('_mergeClass(')
  })

  it('reuses the same suffixed UID across multiple component functions', () => {
    const output = transform(
      'const _mergeClass = 1; function Card(props) { return <div class="c">{props.children}</div> } function Button(props) { return <button class="b">{props.children}</button> }',
    )
    const classUid = extractClassUid(output)
    expect(classUid).toBe('_mergeClass2')
    // a single import introduces the UID once
    const importCount = (output.match(/mergeClass as _mergeClass2/g) || []).length
    expect(importCount).toBe(1)
    // both components call the same helper
    const callCount = (output.match(/_mergeClass2\(/g) || []).length
    expect(callCount).toBe(2)
  })

  it('increments the suffix for deep collisions (_mergeClass and _mergeClass2 both bound)', () => {
    const output = transform(
      'const _mergeClass = 1; const _mergeClass2 = 2; function Card(props) { return <div class="c">{props.children}</div> }',
    )
    const classUid = extractClassUid(output)
    expect(classUid).toBe('_mergeClass3')
    const styleUid = extractStyleUid(output)
    expect(styleUid).toBe('_mergeStyle')
    assertUidConsistency(output, classUid, styleUid)
  })

  it('avoids collision with a function parameter named _mergeClass', () => {
    // The component parameter is `_mergeClass` (used as the props bag). The
    // generated helper must use a DIFFERENT name so the two don't shadow.
    const output = transform(
      'function Card(_mergeClass) { return <div class="c">{_mergeClass.children}</div> }',
    )
    const classUid = extractClassUid(output)
    expect(classUid).not.toBe('_mergeClass')
    expect(classUid).toBe('_mergeClass2')
    assertUidConsistency(output, classUid, extractStyleUid(output))
  })

  it('avoids collision with an existing import binding named _mergeClass', () => {
    const output = transform(
      'import { foo as _mergeClass } from "other"; function Card(props) { return <div class="c">{props.children}</div> }',
    )
    const classUid = extractClassUid(output)
    expect(classUid).toBe('_mergeClass2')
    assertUidConsistency(output, classUid, extractStyleUid(output))
  })
})

import { describe, expect, it } from 'vitest'
import { countRuntimeImports, RUNTIME, transform } from './_helpers'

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

function countOccurrences(haystack: string, needle: string): number {
  if (!needle)
    return 0
  let count = 0
  let idx = haystack.indexOf(needle)
  while (idx !== -1) {
    count++
    idx = haystack.indexOf(needle, idx + needle.length)
  }
  return count
}

describe('import injection and deduplication', () => {
  it('does not inject runtime import when there is no component', () => {
    const output = transform(`const x = 42`)
    expect(output).not.toContain(RUNTIME)
    expect(countRuntimeImports(output)).toBe(0)
  })

  it('does not inject runtime import when component has no props parameter', () => {
    const output = transform(`function Logo() { return <svg /> }`)
    expect(countRuntimeImports(output)).toBe(0)
  })

  it('injects exactly one runtime import when a single component is transformed', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{props.children}</div> }`,
    )
    expect(countRuntimeImports(output)).toBe(1)
  })

  it('injects exactly one runtime import when multiple components are transformed', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{props.children}</div> }
function Button(props) { return <button class="b">{props.children}</button> }`,
    )
    expect(countRuntimeImports(output)).toBe(1)
  })

  it('does not add a second import when user already imports mergeClass from runtime', () => {
    const output = transform(
      `import { mergeClass } from '@liyang8246/solid-inheritattrs/runtime'
function Card(props) { return <div class="c">{props.children}</div> }`,
    )
    expect(countRuntimeImports(output)).toBe(1)
  })

  it('does not add a second import when user already imports both mergeClass and mergeStyle', () => {
    const output = transform(
      `import { mergeClass, mergeStyle } from '@liyang8246/solid-inheritattrs/runtime'
function Card(props) { return <div class="c" style={{ color: 'red' }}>{props.children}</div> }`,
    )
    expect(countRuntimeImports(output)).toBe(1)
  })

  it('injects the runtime import at the top of the file, before other code', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{props.children}</div> }`,
    )
    const importIdx = output.indexOf(RUNTIME)
    const componentIdx = output.indexOf('function Card')
    expect(importIdx).toBeGreaterThanOrEqual(0)
    expect(componentIdx).toBeGreaterThan(importIdx)
    expect(output.trimStart().startsWith('import')).toBe(true)
  })

  it('uses the correct runtime specifier path', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain(RUNTIME)
  })

  it('preserves user existing named imports', () => {
    const output = transform(
      `import { createSignal } from 'solid-js'
function Counter(props) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('createSignal')
    expect(output).toContain('solid-js')
    expect(countRuntimeImports(output)).toBe(1)
  })

  it('preserves side-effect imports', () => {
    const output = transform(
      `import './styles.css'
function Card(props) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('styles.css')
    expect(countRuntimeImports(output)).toBe(1)
  })

  it('preserves default imports', () => {
    const output = transform(
      `import solid from 'solid-js'
function Card(props) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('import solid from')
    expect(output).toContain('solid-js')
    expect(countRuntimeImports(output)).toBe(1)
  })

  it('preserves type-only imports', () => {
    const output = transform(
      `import type { JSX } from 'solid-js'
function Card(props) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('import type')
    expect(output).toContain('JSX')
    expect(countRuntimeImports(output)).toBe(1)
  })

  it('does not inject an import when the component has a non-DOM root (throws first)', () => {
    const code = `function Card(props) { return <Show>{props.children}</Show> }`
    expect(() => transform(code)).toThrow(/non-DOM/)
  })
})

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

describe('import preservation when runtime import is injected', () => {
  it('preserves `import { createSignal } from "solid-js"`', () => {
    const output = transform(
      `import { createSignal } from 'solid-js'
function Card(props) { return <div class="card">{props.children}</div> }`,
    )
    expect(output).toContain(`import { createSignal } from 'solid-js'`)
    expect(output).toContain(RUNTIME)
    expect(countOccurrences(output, RUNTIME)).toBe(1)
  })

  it('preserves `import { Show, For } from "solid-js"`', () => {
    const output = transform(
      `import { Show, For } from 'solid-js'
function Card(props) { return <div class="card">{props.children}</div> }`,
    )
    expect(output).toContain(`import { Show, For } from 'solid-js'`)
    expect(output).toContain(RUNTIME)
    expect(countOccurrences(output, RUNTIME)).toBe(1)
  })

  it('preserves `import { createStore } from "solid-js/store"`', () => {
    const output = transform(
      `import { createStore } from 'solid-js/store'
function Card(props) { return <div class="card">{props.children}</div> }`,
    )
    expect(output).toContain(`import { createStore } from 'solid-js/store'`)
    expect(output).toContain(RUNTIME)
    expect(countOccurrences(output, RUNTIME)).toBe(1)
  })

  it('preserves default import `import solid from "solid-js"`', () => {
    const output = transform(
      `import solid from 'solid-js'
function Card(props) { return <div class="card">{props.children}</div> }`,
    )
    expect(output).toContain(`import solid from 'solid-js'`)
    expect(output).toContain(RUNTIME)
    expect(countOccurrences(output, RUNTIME)).toBe(1)
  })

  it('preserves namespace import `import * as solid from "solid-js"`', () => {
    const output = transform(
      `import * as solid from 'solid-js'
function Card(props) { return <div class="card">{props.children}</div> }`,
    )
    expect(output).toContain(`import * as solid from 'solid-js'`)
    expect(output).toContain(RUNTIME)
    expect(countOccurrences(output, RUNTIME)).toBe(1)
  })

  it('preserves type import `import type { JSX } from "solid-js"`', () => {
    const output = transform(
      `import type { JSX } from 'solid-js'
function Card(props) { return <div class="card">{props.children}</div> }`,
    )
    expect(output).toContain(`import type { JSX } from 'solid-js'`)
    expect(output).toContain(RUNTIME)
    expect(countOccurrences(output, RUNTIME)).toBe(1)
  })

  it('preserves side-effect import `import "./styles.css"`', () => {
    const output = transform(
      `import './styles.css'
function Card(props) { return <div class="card">{props.children}</div> }`,
    )
    expect(output).toContain(`import './styles.css'`)
    expect(output).toContain(RUNTIME)
    expect(countOccurrences(output, RUNTIME)).toBe(1)
  })

  it('does not add a duplicate runtime import when user already imports mergeClass', () => {
    const output = transform(
      `import { mergeClass } from '@liyang8246/solid-inheritattrs/runtime'
function Card(props) { return <div class="card">{props.children}</div> }`,
    )
    expect(output).toContain(`import { mergeClass } from '@liyang8246/solid-inheritattrs/runtime'`)
    expect(countOccurrences(output, RUNTIME)).toBe(1)
  })

  it('does not add a duplicate runtime import when user already imports mergeClass and mergeStyle', () => {
    const output = transform(
      `import { mergeClass, mergeStyle } from '@liyang8246/solid-inheritattrs/runtime'
function Card(props) { return <div class="card">{props.children}</div> }`,
    )
    expect(output).toContain(`import { mergeClass, mergeStyle } from '@liyang8246/solid-inheritattrs/runtime'`)
    expect(countOccurrences(output, RUNTIME)).toBe(1)
  })

  it('preserves createSignal + createMemo import alongside runtime import', () => {
    const output = transform(
      `import { createSignal, createMemo } from 'solid-js'
function Card(props) { return <div class="card">{props.children}</div> }`,
    )
    expect(output).toContain(`import { createSignal, createMemo } from 'solid-js'`)
    expect(output).toContain(RUNTIME)
    expect(countOccurrences(output, RUNTIME)).toBe(1)
  })

  it('preserves multiple imports from different sources and adds runtime import', () => {
    const output = transform(
      `import { createSignal } from 'solid-js'
import { createStore } from 'solid-js/store'
import { onMount } from 'solid-js'
function Card(props) { return <div class="card">{props.children}</div> }`,
    )
    expect(output).toContain(`import { createSignal } from 'solid-js'`)
    expect(output).toContain(`import { createStore } from 'solid-js/store'`)
    expect(output).toContain(`import { onMount } from 'solid-js'`)
    expect(output).toContain(RUNTIME)
    expect(countOccurrences(output, RUNTIME)).toBe(1)
  })

  it('preserves both type import and value import from the same source', () => {
    const output = transform(
      `import type { JSX } from 'solid-js'
import { createSignal } from 'solid-js'
function Card(props) { return <div class="card">{props.children}</div> }`,
    )
    expect(output).toContain(`import type { JSX } from 'solid-js'`)
    expect(output).toContain(`import { createSignal } from 'solid-js'`)
    expect(output).toContain(RUNTIME)
    expect(countOccurrences(output, RUNTIME)).toBe(1)
  })

  it('preserves import with alias `import { createSignal as cs }`', () => {
    const output = transform(
      `import { createSignal as cs } from 'solid-js'
function Card(props) { return <div class="card">{props.children}</div> }`,
    )
    expect(output).toContain(`import { createSignal as cs } from 'solid-js'`)
    expect(output).toContain(RUNTIME)
    expect(countOccurrences(output, RUNTIME)).toBe(1)
  })

  it('preserves mixed default + named import `import solid, { createSignal }`', () => {
    const output = transform(
      `import solid, { createSignal } from 'solid-js'
function Card(props) { return <div class="card">{props.children}</div> }`,
    )
    expect(output).toContain(`import solid, { createSignal } from 'solid-js'`)
    expect(output).toContain(RUNTIME)
    expect(countOccurrences(output, RUNTIME)).toBe(1)
  })

  it('preserves dynamic import `import("solid-js")` (not a static import)', () => {
    const output = transform(
      `const mod = import('solid-js')
function Card(props) { return <div class="card">{props.children}</div> }`,
    )
    expect(output).toMatch(/import\(['"]solid-js['"]\)/)
    expect(output).toContain(RUNTIME)
    expect(countOccurrences(output, RUNTIME)).toBe(1)
  })

  it('preserves re-export `export { Card } from "./Card"`', () => {
    const output = transform(
      `export { Card } from './Card'
function Panel(props) { return <div class="panel">{props.children}</div> }`,
    )
    expect(output).toContain(`export { Card } from './Card'`)
    expect(output).toContain(RUNTIME)
    expect(countOccurrences(output, RUNTIME)).toBe(1)
  })

  it('places runtime import at top (body[0]) before existing imports', () => {
    const output = transform(
      `import { createSignal } from 'solid-js'
function Card(props) { return <div class="card">{props.children}</div> }`,
    )
    const runtimeIdx = output.indexOf(RUNTIME)
    const solidIdx = output.indexOf(`from 'solid-js'`)
    expect(runtimeIdx).toBeGreaterThanOrEqual(0)
    expect(solidIdx).toBeGreaterThan(runtimeIdx)
  })

  it('keeps all three imports present with runtime first when two existing imports', () => {
    const output = transform(
      `import { createSignal } from 'solid-js'
import { createStore } from 'solid-js/store'
function Card(props) { return <div class="card">{props.children}</div> }`,
    )
    expect(output).toContain(`import { createSignal } from 'solid-js'`)
    expect(output).toContain(`import { createStore } from 'solid-js/store'`)
    expect(output).toContain(RUNTIME)
    const runtimeIdx = output.indexOf(RUNTIME)
    const solidIdx = output.indexOf(`from 'solid-js'`)
    expect(solidIdx).toBeGreaterThan(runtimeIdx)
  })

  it('preserves multiline import with createSignal and createMemo', () => {
    const output = transform(
      `import {
  createSignal,
  createMemo
} from 'solid-js'
function Card(props) { return <div class="card">{props.children}</div> }`,
    )
    expect(output).toContain('createSignal')
    expect(output).toContain('createMemo')
    expect(output).toContain(`from 'solid-js'`)
    expect(output).toContain(RUNTIME)
    expect(countOccurrences(output, RUNTIME)).toBe(1)
  })

  it('only runtime import present when no existing imports', () => {
    const output = transform(
      `function Card(props) { return <div class="card">{props.children}</div> }`,
    )
    expect(output).toContain(RUNTIME)
    expect(countOccurrences(output, RUNTIME)).toBe(1)
    expect(output).not.toContain('solid-js')
  })
})

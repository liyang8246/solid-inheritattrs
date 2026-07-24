import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, countRuntimeImports, RUNTIME, transform } from '../_helpers'

/**
 * Extract the generated local UID for a helper from the injected import.
 * The import looks like: `import { mergeClass as _mergeClass2, ... } from "..."`
 */
function extractUid(output: string, helper: string): string {
  const m = output.match(new RegExp(`${helper} as ([\\w$]+)`))
  return m ? m[1] : ''
}

/** Count every occurrence of a literal substring (used to guard against duplicates). */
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

describe('import injection — triggered by class/style presence', () => {
  it('injects runtime import when class attribute is present', () => {
    const output = transform(`function Card(props) { return <div class="card">{props.children}</div> }`)
    expect(countRuntimeImports(output)).toBe(1)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
  })

  it('injects runtime import when style attribute is present', () => {
    const output = transform(`function Card(props) { return <div style={{ color: 'red' }}>{props.children}</div> }`)
    expect(countRuntimeImports(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.style')
  })

  it('injects runtime import when both class and style are present', () => {
    const output = transform(`function Card(props) { return <div class="card" style={{ color: 'red' }}>{props.children}</div> }`)
    expect(countRuntimeImports(output)).toBe(1)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('injects runtime import when class is an expression value', () => {
    const output = transform(`function E(props) { return <div class={dynamic}>{props.children}</div> }`)
    expect(countRuntimeImports(output)).toBe(1)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
  })

  it('injects runtime import when class is boolean shorthand', () => {
    const output = transform(`function B(props) { return <button class>{props.children}</button> }`)
    expect(countRuntimeImports(output)).toBe(1)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
  })

  it('injects runtime import when neither class nor style exists (both added)', () => {
    const output = transform(`function Box(props) { return <div>{props.children}</div> }`)
    expect(countRuntimeImports(output)).toBe(1)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
  })

  it('injects runtime import for arrow function with expression body', () => {
    const output = transform(`const Card = (props) => <div class="card">{props.children}</div>`)
    expect(countRuntimeImports(output)).toBe(1)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
  })
})

describe('import injection — single import regardless of component count', () => {
  it('injects exactly one runtime import for two function declarations', () => {
    const output = transform(`function Card(props) { return <div class="c">{props.children}</div> }\nfunction Badge(props) { return <span class="b">{props.children}</span> }`)
    expect(countRuntimeImports(output)).toBe(1)
    expect(countMergeClassCalls(output)).toBe(2)
  })

  it('injects exactly one runtime import for three components with different param names', () => {
    const output = transform(`function Card(props) { return <div class="c">{props.children}</div> }\nfunction Badge(p) { return <div class="b">{p.children}</div> }\nfunction Tag(t) { return <div class="t">{t.children}</div> }`)
    expect(countRuntimeImports(output)).toBe(1)
    expect(countMergeClassCalls(output)).toBe(3)
  })

  it('injects exactly one runtime import for a mix of declaration and arrow', () => {
    const output = transform(`function Card(props) { return <div class="c">{props.children}</div> }\nconst Badge = (p) => <span class="b">{p.children}</span>`)
    expect(countRuntimeImports(output)).toBe(1)
    expect(countMergeClassCalls(output)).toBe(2)
  })

  it('injects exactly one runtime import for a component plus a nested map callback', () => {
    const output = transform(`function List(props) { return <ul class="list">{props.items.map(i => <li class="item">{i}</li>)}</ul> }`)
    expect(countRuntimeImports(output)).toBe(1)
    expect(countMergeClassCalls(output)).toBe(2)
    expect(output).toContain('props.class')
    expect(output).toContain('i.class')
  })
})

describe('import injection — generateUidIdentifier conflict safety', () => {
  it('uses default _mergeClass and _mergeStyle UIDs when there is no collision', () => {
    const output = transform(`function Card(props) { return <div class="c">{props.children}</div> }`)
    const classUid = extractUid(output, 'mergeClass')
    const styleUid = extractUid(output, 'mergeStyle')
    expect(classUid).toBe('_mergeClass')
    expect(styleUid).toBe('_mergeStyle')
    // import specifiers and call expressions must use the exact same identifiers
    expect(output).toContain(`mergeClass as ${classUid}`)
    expect(output).toContain(`mergeStyle as ${styleUid}`)
    expect(output).toContain(`${classUid}(`)
    expect(output).toContain(`${styleUid}(`)
    expect(countRuntimeImports(output)).toBe(1)
  })

  it('uses suffixed _mergeClass2 in the import when _mergeClass is already bound', () => {
    const output = transform(`const _mergeClass = 1; function Card(props) { return <div class="c">{props.children}</div> }`)
    const classUid = extractUid(output, 'mergeClass')
    expect(classUid).toBe('_mergeClass2')
    expect(output).toContain(`mergeClass as ${classUid}`)
    expect(output).toContain(`${classUid}(`)
    // the unsuffixed name must never appear as a call (would mean import/call mismatch)
    expect(output).not.toContain('_mergeClass(')
    expect(countRuntimeImports(output)).toBe(1)
  })

  it('uses suffixed _mergeStyle2 in the import when _mergeStyle is already bound', () => {
    const output = transform(`let _mergeStyle = 1; function Card(props) { return <div style={{ color: 'red' }}>{props.children}</div> }`)
    const styleUid = extractUid(output, 'mergeStyle')
    expect(styleUid).toBe('_mergeStyle2')
    expect(output).toContain(`mergeStyle as ${styleUid}`)
    expect(output).toContain(`${styleUid}(`)
    expect(output).not.toContain('_mergeStyle(')
    expect(countRuntimeImports(output)).toBe(1)
  })

  it('suffixes both helpers in the import when both _mergeClass and _mergeStyle are bound', () => {
    const output = transform(`const _mergeClass = 1; const _mergeStyle = 1; function Card(props) { return <div class="c" style={{ color: 'red' }}>{props.children}</div> }`)
    const classUid = extractUid(output, 'mergeClass')
    const styleUid = extractUid(output, 'mergeStyle')
    expect(classUid).toBe('_mergeClass2')
    expect(styleUid).toBe('_mergeStyle2')
    expect(output).toContain(`mergeClass as ${classUid}`)
    expect(output).toContain(`mergeStyle as ${styleUid}`)
    expect(output).toContain(`${classUid}(`)
    expect(output).toContain(`${styleUid}(`)
    expect(countRuntimeImports(output)).toBe(1)
  })

  it('uses deep suffix _mergeClass3 when _mergeClass and _mergeClass2 are both bound', () => {
    const output = transform(`const _mergeClass = 1; const _mergeClass2 = 2; function Card(props) { return <div class="c">{props.children}</div> }`)
    const classUid = extractUid(output, 'mergeClass')
    expect(classUid).toBe('_mergeClass3')
    expect(output).toContain(`mergeClass as ${classUid}`)
    expect(output).toContain(`${classUid}(`)
    expect(countRuntimeImports(output)).toBe(1)
  })
})

describe('import injection — no import cases', () => {
  it('does not inject import when component has no props parameter', () => {
    const output = transform(`function Logo() { return <svg /> }`)
    expect(countRuntimeImports(output)).toBe(0)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
  })

  it('does not inject import when there is no DOM root (non-throwing)', () => {
    const output = transform(`function Helper(props) { return props.value }`)
    expect(countRuntimeImports(output)).toBe(0)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
  })

  it('does not inject import for plain JS with no component', () => {
    const output = transform(`const x = 42\nconst y = x + 1`)
    expect(countRuntimeImports(output)).toBe(0)
    expect(output).not.toContain('mergeClass')
    expect(output).not.toContain('mergeStyle')
  })

  it('does not inject import when root uses a spread attribute', () => {
    const output = transform(`function Card(props) { return <div {...props}>{props.children}</div> }`)
    expect(countRuntimeImports(output)).toBe(0)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).toContain('{...props}')
  })
})

describe('import injection — path and placement', () => {
  it('import path is exactly @liyang8246/solid-inheritattrs/runtime', () => {
    const output = transform(`function Card(props) { return <div class="c">{props.children}</div> }`)
    expect(output).toContain(RUNTIME)
    expect(output).toMatch(/from\s+['"]@liyang8246\/solid-inheritattrs\/runtime['"]/)
    expect(countRuntimeImports(output)).toBe(1)
  })

  it('places the runtime import at the top of the file, before existing imports', () => {
    const output = transform(`import { createSignal } from 'solid-js'\nfunction Card(props) { return <div class="c">{props.children}</div> }`)
    expect(countRuntimeImports(output)).toBe(1)
    const runtimeIdx = output.indexOf(RUNTIME)
    const solidIdx = output.indexOf('solid-js')
    expect(runtimeIdx).toBeGreaterThanOrEqual(0)
    expect(solidIdx).toBeGreaterThan(runtimeIdx)
  })

  it('the runtime import is the first statement of the output', () => {
    const output = transform(`function Card(props) { return <div class="c">{props.children}</div> }`)
    expect(output.trimStart()).toMatch(/^import/)
    expect(countRuntimeImports(output)).toBe(1)
  })

  it('the runtime import declares both mergeClass and mergeStyle specifiers', () => {
    const output = transform(`function Card(props) { return <div class="c">{props.children}</div> }`)
    expect(output).toMatch(/import\s*\{\s*mergeClass\s+as\s+_mergeClass,\s*mergeStyle\s+as\s+_mergeStyle\s*\}\s*from/)
    expect(countRuntimeImports(output)).toBe(1)
  })
})

describe('import injection — coexistence with existing statements', () => {
  it('coexists with existing named imports from solid-js', () => {
    const output = transform(`import { createSignal } from 'solid-js'\nfunction Card(props) { return <div class="c">{props.children}</div> }`)
    expect(output).toContain('createSignal')
    expect(output).toContain('solid-js')
    expect(countRuntimeImports(output)).toBe(1)
    expect(countOccurrences(output, RUNTIME)).toBe(1)
  })

  it('does not add a duplicate import when the runtime is already imported', () => {
    const output = transform(`import { mergeClass } from '@liyang8246/solid-inheritattrs/runtime'\nfunction Card(props) { return <div class="c">{props.children}</div> }`)
    expect(countRuntimeImports(output)).toBe(1)
    expect(countOccurrences(output, RUNTIME)).toBe(1)
  })

  it('coexists with TypeScript type-only imports', () => {
    const output = transform(`import type { JSX } from 'solid-js'\nfunction Card(props) { return <div class="c">{props.children}</div> }`)
    expect(output).toContain('import type')
    expect(output).toContain('JSX')
    expect(countRuntimeImports(output)).toBe(1)
    expect(countOccurrences(output, RUNTIME)).toBe(1)
  })

  it('coexists with side-effect imports', () => {
    const output = transform(`import './styles.css'\nfunction Card(props) { return <div class="c">{props.children}</div> }`)
    expect(output).toContain('styles.css')
    expect(countRuntimeImports(output)).toBe(1)
    expect(countOccurrences(output, RUNTIME)).toBe(1)
  })

  it('coexists with default imports', () => {
    const output = transform(`import solid from 'solid-js'\nfunction Card(props) { return <div class="c">{props.children}</div> }`)
    expect(output).toContain('import solid from')
    expect(output).toContain('solid-js')
    expect(countRuntimeImports(output)).toBe(1)
    expect(countOccurrences(output, RUNTIME)).toBe(1)
  })

  it('coexists with namespace imports', () => {
    const output = transform(`import * as solid from 'solid-js'\nfunction Card(props) { return <div class="c">{props.children}</div> }`)
    expect(output).toContain('import * as solid from')
    expect(output).toContain('solid-js')
    expect(countRuntimeImports(output)).toBe(1)
    expect(countOccurrences(output, RUNTIME)).toBe(1)
  })

  it('coexists with export declarations and preserves the export keyword', () => {
    const output = transform(`export function Card(props) { return <div class="c">{props.children}</div> }`)
    expect(output).toContain('export function Card')
    expect(countRuntimeImports(output)).toBe(1)
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('coexists with top-level comments and injects the import before them', () => {
    const output = transform(`// header comment\nfunction Card(props) { return <div class="c">{props.children}</div> }`)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('// header comment')
    // import is unshift'd to the very top, ahead of the leading comment
    const importIdx = output.indexOf('import')
    const commentIdx = output.indexOf('// header comment')
    expect(importIdx).toBeGreaterThanOrEqual(0)
    expect(commentIdx).toBeGreaterThan(importIdx)
  })
})

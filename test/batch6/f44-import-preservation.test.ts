import { describe, expect, it } from 'vitest'
import { transform } from '../blackbox/_helpers'

const RUNTIME = '@liyang8246/solid-attr-forward/runtime'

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
      `import { mergeClass } from '@liyang8246/solid-attr-forward/runtime'
function Card(props) { return <div class="card">{props.children}</div> }`,
    )
    expect(output).toContain(`import { mergeClass } from '@liyang8246/solid-attr-forward/runtime'`)
    expect(countOccurrences(output, RUNTIME)).toBe(1)
  })

  it('does not add a duplicate runtime import when user already imports mergeClass and mergeStyle', () => {
    const output = transform(
      `import { mergeClass, mergeStyle } from '@liyang8246/solid-attr-forward/runtime'
function Card(props) { return <div class="card">{props.children}</div> }`,
    )
    expect(output).toContain(`import { mergeClass, mergeStyle } from '@liyang8246/solid-attr-forward/runtime'`)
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

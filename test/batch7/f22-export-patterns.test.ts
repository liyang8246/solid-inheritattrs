import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countRuntimeImports, transform } from '../_helpers'

// Every transformed case must (a) actually call mergeClass against the root
// element and (b) inject exactly one runtime import from the subpath. Re-export
// only shapes that carry no component body must do neither.

describe('named export patterns', () => {
  it('transforms an `export function Card(props)` declaration', () => {
    const output = transform(
      `export function Card(props) { return <div class="c"/> }`,
    )
    expect(countMergeClassCalls(output)).toBeGreaterThanOrEqual(1)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toMatch(/export\s+function\s+Card/)
  })

  it('transforms `export function Card(props)` with children in the body', () => {
    const output = transform(
      `export function Card(props) { return <div class="c">{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBeGreaterThanOrEqual(1)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
  })

  it('transforms an `export const Card = (props) =>` arrow', () => {
    const output = transform(
      `export const Card = (props) => <div class="c"/>`,
    )
    expect(countMergeClassCalls(output)).toBeGreaterThanOrEqual(1)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toMatch(/export\s+const\s+Card/)
  })

  it('transforms an `export const Card = function(props)` named function expression', () => {
    const output = transform(
      `export const Card = function(props) { return <div class="c"/> }`,
    )
    expect(countMergeClassCalls(output)).toBeGreaterThanOrEqual(1)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toMatch(/export\s+const\s+Card/)
  })

  it('transforms a named export with a type-annotated props parameter', () => {
    const output = transform(
      `export function Card(props: CardProps) { return <div class="c"/> }`,
    )
    expect(countMergeClassCalls(output)).toBeGreaterThanOrEqual(1)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('CardProps')
  })

  it('transforms a generic named export function', () => {
    const output = transform(
      `export function Card<T>(props: T) { return <div class="c"/> }`,
    )
    expect(countMergeClassCalls(output)).toBeGreaterThanOrEqual(1)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toMatch(/export\s+function\s+Card<T>/)
  })
})

describe('default export patterns', () => {
  it('transforms `export default function Card(props)`', () => {
    const output = transform(
      `export default function Card(props) { return <div class="c"/> }`,
    )
    expect(countMergeClassCalls(output)).toBeGreaterThanOrEqual(1)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toMatch(/export\s+default\s+function\s+Card/)
  })

  it('transforms `export default function Card(props) { return <div> }` with children', () => {
    const output = transform(
      `export default function Card(props) { return <div>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBeGreaterThanOrEqual(1)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
  })

  it('transforms an anonymous `export default function(props)`', () => {
    const output = transform(
      `export default function(props) { return <div class="c"/> }`,
    )
    expect(countMergeClassCalls(output)).toBeGreaterThanOrEqual(1)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toMatch(/export\s+default\s+function\b/)
  })

  it('transforms a default-exported arrow with an expression body', () => {
    const output = transform(
      `export default (props) => <div class="c"/>`,
    )
    expect(countMergeClassCalls(output)).toBeGreaterThanOrEqual(1)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toMatch(/export\s+default/)
  })

  it('transforms a default-exported arrow with a block body', () => {
    const output = transform(
      `export default (props) => { return <div class="c"/> }`,
    )
    expect(countMergeClassCalls(output)).toBeGreaterThanOrEqual(1)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
  })

  it('transforms a default-exported named function expression assignment', () => {
    const output = transform(
      `export default function Card(props) { return <div class="c">{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBeGreaterThanOrEqual(1)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
  })

  it('transforms a generic default export function', () => {
    const output = transform(
      `export default function Card<T>(props: T) { return <div class="c"/> }`,
    )
    expect(countMergeClassCalls(output)).toBeGreaterThanOrEqual(1)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toMatch(/export\s+default\s+function\s+Card<T>/)
  })
})

describe('const declaration with a separate export statement', () => {
  it('transforms a const arrow with a separate `export default Card`', () => {
    const output = transform(
      `const Card = (props) => <div class="c"/>; export default Card`,
    )
    expect(countMergeClassCalls(output)).toBeGreaterThanOrEqual(1)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toMatch(/export\s+default\s+Card/)
  })

  it('transforms a const arrow with a separate `export { Card }`', () => {
    const output = transform(
      `const Card = (props) => <div class="c"/>; export { Card }`,
    )
    expect(countMergeClassCalls(output)).toBeGreaterThanOrEqual(1)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toMatch(/export\s*\{\s*Card\s*\}/)
  })

  it('transforms a function declaration with a separate `export default Card`', () => {
    const output = transform(
      `function Card(props) { return <div class="c"/> }; export default Card`,
    )
    expect(countMergeClassCalls(output)).toBeGreaterThanOrEqual(1)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toMatch(/export\s+default\s+Card/)
  })

  it('transforms a function declaration with a separate `export { Card }`', () => {
    const output = transform(
      `function Card(props) { return <div class="c"/> }; export { Card }`,
    )
    expect(countMergeClassCalls(output)).toBeGreaterThanOrEqual(1)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toMatch(/export\s*\{\s*Card\s*\}/)
  })

  it('transforms a function declaration exported via `export { Card as default }`', () => {
    const output = transform(
      `function Card(props) { return <div class="c"/> }; export { Card as default }`,
    )
    expect(countMergeClassCalls(output)).toBeGreaterThanOrEqual(1)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toMatch(/export\s*\{\s*Card\s+as\s+default\s*\}/)
  })
})

describe('re-export patterns carry no component body', () => {
  it('leaves a named re-export `export { Card } from` untouched', () => {
    const output = transform(
      `export { Card } from './Card'`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countRuntimeImports(output)).toBe(0)
    expect(output).toMatch(/export\s*\{\s*Card\s*\}\s*from/)
    expect(output).toContain('./Card')
  })

  it('leaves a default re-export `export { default } from` untouched', () => {
    const output = transform(
      `export { default } from './Card'`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countRuntimeImports(output)).toBe(0)
    expect(output).toMatch(/export\s*\{\s*default\s*\}\s*from/)
  })

  it('leaves a renamed re-export `export { default as Card } from` untouched', () => {
    const output = transform(
      `export { default as Card } from './Card'`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countRuntimeImports(output)).toBe(0)
    expect(output).toMatch(/default\s+as\s+Card/)
  })

  it('leaves a renamed re-export `export { Card as default } from` untouched', () => {
    const output = transform(
      `export { Card as default } from './Card'`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countRuntimeImports(output)).toBe(0)
    expect(output).toMatch(/Card\s+as\s+default/)
  })

  it('leaves a wildcard re-export `export * from` untouched', () => {
    const output = transform(
      `export * from './components'`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countRuntimeImports(output)).toBe(0)
    expect(output).toMatch(/export\s*\*\s*from/)
    expect(output).toContain('./components')
  })

  it('leaves a namespace re-export `export * as Card from` untouched', () => {
    const output = transform(
      `export * as Card from './components'`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countRuntimeImports(output)).toBe(0)
    expect(output).toMatch(/export\s*\*\s+as\s+Card\s+from/)
  })
})

describe('multiple exports in one file', () => {
  it('transforms two named export function declarations', () => {
    const output = transform(
      `export function A(props) { return <div class="a"/> }; export function B(props) { return <div class="b"/> }`,
    )
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toMatch(/export\s+function\s+A/)
    expect(output).toMatch(/export\s+function\s+B/)
  })

  it('transforms a named export and a default export together', () => {
    const output = transform(
      `export function A(props) { return <div class="a"/> }; export default function B(props) { return <div class="b"/> }`,
    )
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toMatch(/export\s+function\s+A/)
    expect(output).toMatch(/export\s+default\s+function\s+B/)
  })

  it('transforms multiple declarators in a single `export const` statement', () => {
    const output = transform(
      `export const A = (p) => <div/>, B = (p) => <div/>`,
    )
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('p.class')
    expect(output).toMatch(/export\s+const\s+A/)
  })

  it('transforms component exports while leaving a sibling re-export untouched', () => {
    const output = transform(
      `export function Card(props) { return <div class="c"/> }; export function Badge(props) { return <div class="b"/> }; export { Util } from './util'`,
    )
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('"c"')
    expect(output).toContain('"b"')
    expect(output).toMatch(/export\s*\{\s*Util\s*\}\s*from/)
  })

  it('transforms two hoisted function declarations exported via a single specifier list', () => {
    const output = transform(
      `function A(props) { return <div class="a"/> }; function B(props) { return <div class="b"/> }; export { A, B }`,
    )
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toMatch(/export\s*\{\s*A,\s*B\s*\}/)
  })
})

describe('runtime import injection across export shapes', () => {
  it('injects the runtime import exactly once for a named export', () => {
    const output = transform(
      `export function Card(props) { return <div class="c"/> }`,
    )
    expect(countMergeClassCalls(output)).toBeGreaterThanOrEqual(1)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
    expect(output).toContain('mergeClass')
    expect(output).toContain('mergeStyle')
  })

  it('injects the runtime import exactly once for a default export arrow', () => {
    const output = transform(
      `export default (props) => <div class="c"/>`,
    )
    expect(countMergeClassCalls(output)).toBeGreaterThanOrEqual(1)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('@liyang8246/solid-inheritattrs/runtime')
  })

  it('injects a single runtime import when several components are exported together', () => {
    const output = transform(
      `export const A = (p) => <div class="a"/>; export function B(props) { return <div class="b"/> }; export default function C(props) { return <div class="c"/> }`,
    )
    expect(countMergeClassCalls(output)).toBe(3)
    expect(countRuntimeImports(output)).toBe(1)
  })
})

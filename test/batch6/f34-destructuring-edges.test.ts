import { describe, expect, it } from 'vitest'
import { transform } from '../blackbox/_helpers'

function countMergeClassCalls(output: string): number {
  return (output.match(/_mergeClass\s*\(/g) ?? []).length
}

function countMergeStyleCalls(output: string): number {
  return (output.match(/_mergeStyle\s*\(/g) ?? []).length
}

// transformComponent inspects only the FIRST parameter:
//   - Identifier                                -> forwarded (propsName = name)
//   - AssignmentPattern with Identifier left    -> forwarded (propsName = left.name)
//   - anything else (ObjectPattern / ArrayPattern / RestElement /
//     AssignmentPattern whose left is not an Identifier) -> NOT forwarded
// When not forwarded, no mergeClass/mergeStyle calls are emitted and the
// runtime import is never injected.

describe('destructured props parameter: NOT forwarded', () => {
  it('1. ObjectPattern with renamed class -> 0 mergeClass', () => {
    const output = transform(
      `function Card({ class: cls }) { return <div class="c">{cls}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain('mergeClass')
    expect(output).not.toContain('mergeStyle')
  })

  it('2. ObjectPattern extracting style -> 0 mergeStyle (and 0 mergeClass)', () => {
    const output = transform(
      `function Card({ style }) { return <div style={{ color: 'red' }}>{style}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain('mergeClass')
    expect(output).not.toContain('mergeStyle')
  })

  it('3. ObjectPattern extracting children -> 0 mergeClass', () => {
    const output = transform(
      `function Card({ children }) { return <div class="c">{children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain('mergeClass')
  })

  it('4. ObjectPattern with rest element -> 0 mergeClass', () => {
    const output = transform(
      `function Card({ ...rest }) { return <div class="c">{rest.x}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain('mergeClass')
  })

  it('5. ObjectPattern mixing renamed class, style and rest -> 0 mergeClass', () => {
    const output = transform(
      `function Card({ class: cls, style, ...rest }) { return <div>{cls}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain('mergeClass')
    expect(output).not.toContain('mergeStyle')
  })

  it('6. arrow function with ObjectPattern (renamed class) -> 0 mergeClass', () => {
    const output = transform(
      `const Card = ({ class: cls }) => <div class="c">{cls}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain('mergeClass')
  })

  it('7. arrow function with ObjectPattern (children + rest) -> 0 mergeClass', () => {
    const output = transform(
      `const Card = ({ children, ...rest }) => <div class="c">{children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain('mergeClass')
  })

  it('8. ObjectPattern property with default value -> still NOT forwarded', () => {
    const output = transform(
      `function Card({ class: cls = 'default' }) { return <div class={cls} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain('mergeClass')
  })

  it('9. ArrayPattern as first param -> NOT forwarded', () => {
    const output = transform(
      `const Card = ([first, ...rest]) => <div class="c">{first}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain('mergeClass')
  })

  it('10. nested ObjectPattern destructuring -> NOT forwarded', () => {
    const output = transform(
      `function Card({ nested: { deep } }) { return <div class="c">{deep}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain('mergeClass')
  })
})

describe('identifier / AssignmentPattern props: FORWARDED', () => {
  it('11. Identifier `props` -> forwarded, uses props.class', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
  })

  it('12. single-letter Identifier `p` -> forwarded, uses p.class', () => {
    const output = transform(
      `function Card(p) { return <div class="c">{p.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('mergeClass')
    expect(output).toContain('p.class')
  })

  it('13. AssignmentPattern `props = {}` (Identifier left) -> forwarded', () => {
    const output = transform(
      `const Card = (props = {}) => <div class="c">{props.children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
  })

  it('14. AssignmentPattern `p = { x: 1 }` (Identifier left) -> forwarded, uses p.class', () => {
    const output = transform(
      `const Card = (p = { x: 1 }) => <div class="c">{p.children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('mergeClass')
    expect(output).toContain('p.class')
  })

  it('15. underscore-prefixed Identifier `_props` -> forwarded', () => {
    const output = transform(
      `function Card(_props) { return <div class="c">{_props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('mergeClass')
    expect(output).toContain('_props.class')
  })

  it('16. dollar-prefixed Identifier `$props` -> forwarded', () => {
    const output = transform(
      `function Card($props) { return <div class="c">{$props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('mergeClass')
    expect(output).toContain('$props.class')
  })

  it('17. uppercase Identifier `PROPS` -> forwarded, uses PROPS.class', () => {
    const output = transform(
      `function Card(PROPS) { return <div class="c">{PROPS.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('mergeClass')
    expect(output).toContain('PROPS.class')
  })
})

describe('edge cases around param shape', () => {
  it('18. AssignmentPattern whose left is an ObjectPattern -> NOT forwarded', () => {
    // left is `{ class: cls }` (ObjectPattern), not an Identifier -> skipped.
    const output = transform(
      `const Card = ({ class: cls } = {}) => <div class="c" />`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain('mergeClass')
    expect(output).not.toContain('props.class')
  })

  it('19. RestElement as first param -> NOT forwarded', () => {
    const output = transform(
      `function Card(...args) { return <div class="c">{args[0]}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain('mergeClass')
  })

  it('20. two params, first is destructured -> NOT forwarded (only first param inspected)', () => {
    const output = transform(
      `function Card({ children }, extra) { return <div class="c">{children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain('mergeClass')
  })
})

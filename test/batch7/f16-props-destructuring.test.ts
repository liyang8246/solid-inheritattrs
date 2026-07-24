import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, RUNTIME, transform } from '../_helpers'

// transformComponent inspects ONLY the first parameter:
//   - Identifier                                -> forwarded (propsName = name)
//   - AssignmentPattern with Identifier left    -> forwarded (propsName = left.name)
//   - ObjectPattern / ArrayPattern / RestElement
//     / AssignmentPattern whose left is not an Identifier -> SKIPPED
//
// Destructuring removes the `props` binding the injection references, so any
// ObjectPattern / ArrayPattern first param is left untouched: 0 mergeClass,
// 0 mergeStyle, no runtime import. Identifier (incl. default + type-annotated)
// first params ARE forwarded: exactly 1 mergeClass + 1 mergeStyle, the runtime
// import, and a `${propsName}.class` / `${propsName}.style` member access.
//
// Note: `{ class }` shorthand is a SyntaxError (`class` is reserved), so every
// destructured `class` below is renamed (`{ class: cls }`).

describe('single destructured prop via ObjectPattern is skipped', () => {
  it('1. { children } only -> 0 mergeClass, root class preserved', () => {
    const output = transform(
      `function Card({ children }) { return <div class="c">{children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).not.toContain('props.class')
    expect(output).toContain('class="c"')
  })

  it('2. { class: cls } (renamed) -> 0 mergeClass, manual binding kept', () => {
    const output = transform(
      `function Card({ class: cls }) { return <div class={cls} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class={cls}')
  })

  it('3. { style } -> 0 mergeStyle, manual binding kept', () => {
    const output = transform(
      `function Card({ style }) { return <div style={style} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('style={style}')
  })

  it('4. { class: cls, style } (mixed rename) -> 0 merge', () => {
    const output = transform(
      `function Card({ class: cls, style }) { return <div class={cls} style={style} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class={cls}')
    expect(output).toContain('style={style}')
  })
})

describe('multiple and mixed ObjectPattern props are skipped', () => {
  it('5. { class: cls, style: st, children } -> 0 merge', () => {
    const output = transform(
      `function Card({ class: cls, style: st, children }) { return <div class={cls} style={st}>{children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class={cls}')
    expect(output).toContain('style={st}')
  })

  it('6. { children, id, onClick } (no class/style) -> 0 merge', () => {
    const output = transform(
      `function Card({ children, id, onClick }) { return <div class="c">{children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class="c"')
  })

  it('7. { class: cls = "base" } (rename + default) -> 0 merge', () => {
    const output = transform(
      `function Card({ class: cls = 'base' }) { return <div class={cls} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class={cls}')
  })

  it('8. { style: st = { color: "red" } } (style rename + default object) -> 0 merge', () => {
    const output = transform(
      `function Card({ style: st = { color: 'red' } }) { return <div style={st} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('style={st}')
  })
})

describe('rest element within ObjectPattern is skipped', () => {
  it('9. { ...rest } only (named) -> 0 merge', () => {
    const output = transform(
      `function Card({ ...rest }) { return <div class="c">{rest.title}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('rest.title')
  })

  it('10. { children, ...rest } (named) -> 0 merge', () => {
    const output = transform(
      `function Card({ children, ...rest }) { return <div class="c">{children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class="c"')
  })

  it('11. ({ class: cls, ...rest }) => arrow (rename + rest) -> 0 merge', () => {
    const output = transform(
      `const Card = ({ class: cls, ...rest }) => <div class={cls}>{rest.x}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class={cls}')
  })

  it('12. ({ class: cls, style: st, ...rest }) => arrow (both + rest) -> 0 merge', () => {
    const output = transform(
      `const Card = ({ class: cls, style: st, ...rest }) => <div class={cls} style={st}>{rest.x}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })
})

describe('nested destructuring is skipped', () => {
  it('13. { nested: { deep } } -> 0 merge', () => {
    const output = transform(
      `function Card({ nested: { deep } }) { return <div class="c">{deep}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class="c"')
  })

  it('14. { config: { class: cls } } (nested class rename) -> 0 merge', () => {
    const output = transform(
      `function Card({ config: { class: cls } }) { return <div class="c">{cls}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })

  it('15. { theme: { colors } } (nested, no class) -> 0 merge', () => {
    const output = transform(
      `function Card({ theme: { colors } }) { return <div class="c" /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class="c"')
  })
})

describe('destructuring in arrow functions is skipped', () => {
  it('16. ({ children }) => -> 0 merge', () => {
    const output = transform(
      `const Card = ({ children }) => <div class="c">{children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class="c"')
  })

  it('17. ({ class: cls }) => -> 0 merge', () => {
    const output = transform(
      `const Card = ({ class: cls }) => <div class={cls} />`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class={cls}')
  })

  it('18. ({ class: cls = "default" }) => (rename + default) -> 0 merge', () => {
    const output = transform(
      `const Card = ({ class: cls = 'default' }) => <div class={cls} />`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class={cls}')
  })

  it('19. ({ children, class: cls, style }) => (mixed) -> 0 merge', () => {
    const output = transform(
      `const Card = ({ children, class: cls, style }) => <div class={cls} style={style}>{children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class={cls}')
    expect(output).toContain('style={style}')
  })
})

describe('destructuring with type annotations is skipped', () => {
  it('20. function Card({ class: cls }: { class?: string }) -> 0 merge', () => {
    const output = transform(
      `function Card({ class: cls }: { class?: string }) { return <div class={cls} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class={cls}')
  })

  it('21. function Card({ style }: { style?: object }) -> 0 merge', () => {
    const output = transform(
      `function Card({ style }: { style?: object }) { return <div style={style} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('style={style}')
  })

  it('22. const Card = ({ children }: Props) => -> 0 merge', () => {
    const output = transform(
      `const Card = ({ children }: Props) => <div class="c">{children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class="c"')
  })
})

describe('array, rest, and AssignmentPattern-with-destructuring-left are skipped', () => {
  it('23. const Card = ([first, ...rest]) => ArrayPattern -> 0 merge', () => {
    const output = transform(
      `const Card = ([first, ...rest]) => <div class="c">{first}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class="c"')
  })

  it('24. function Card([a, b]) ArrayPattern (named) -> 0 merge', () => {
    const output = transform(
      `function Card([a, b]) { return <div class="c">{a}{b}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class="c"')
  })

  it('25. const Card = ({ class: cls } = {}) => AssignmentPattern w/ ObjectPattern left -> 0 merge', () => {
    const output = transform(
      `const Card = ({ class: cls } = {}) => <div class={cls} />`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class={cls}')
  })

  it('26. function Card(...args) RestElement first param -> 0 merge', () => {
    const output = transform(
      `function Card(...args) { return <div class="c">{args[0]}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class="c"')
  })
})

describe('identifier and Identifier-default params are forwarded', () => {
  it('27. function Card(props) -> forwarded, uses props.class', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
  })

  it('28. const Card = (props = {}) => AssignmentPattern Identifier-left -> forwarded', () => {
    const output = transform(
      `const Card = (props = {}) => <div class="c">{props.children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.class')
  })

  it('29. function Card(p = { x: 1 }) -> forwarded, uses p.class', () => {
    const output = transform(
      `function Card(p = { x: 1 }) { return <div class="c">{p.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('p.class')
  })

  it('30. const Card = (props: { class?: string }) -> type annotation does not block forwarding', () => {
    const output = transform(
      `const Card = (props: { class?: string }) => <div class="c">{props.children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.class')
    // type annotation survives the transform (babel reformats to multiline)
    expect(output).toContain('class?: string')
  })

  it('31. function Card(_props) -> forwarded, uses _props.class', () => {
    const output = transform(
      `function Card(_props) { return <div class="c">{_props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('_props.class')
  })

  it('32. const Card = (props = {}, ...rest) -> default + trailing rest still forwards', () => {
    const output = transform(
      `const Card = (props = {}, ...rest) => <div class="c">{props.children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.class')
  })
})

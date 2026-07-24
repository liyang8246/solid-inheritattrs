import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, RUNTIME, transform } from './_helpers'

// When the props parameter is destructured, `props` is no longer a binding in
// the function body. The plugin injects `props.class` / `props.style` member
// accesses, so destructuring should make that injection unsafe — the plugin
// should SKIP rather than emit references to a non-existent `props` object.
// These tests encode that expectation; failures reveal the real behavior.
describe('destructured props parameter', () => {
  it('skips when class is destructured and renamed to cls', () => {
    const output = transform(
      `function Card({ children, class: cls }) { return <div class="card">{children}</div> }`,
    )
    // props is not a binding here; injecting props.class would be broken
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
  })

  it('skips when style is destructured out of props', () => {
    const output = transform(
      `function Card({ children, style }) { return <div style={{ color: 'red' }}>{children}</div> }`,
    )
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
  })

  it('skips when only a rest pattern captures the remaining props', () => {
    const output = transform(
      `function Card({ children, ...rest }) { return <div class="card">{children}</div> }`,
    )
    // rest.class exists, but there is no `props` identifier to reference
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
  })

  it('skips when both class and style are destructured alongside a rest pattern', () => {
    const output = transform(
      `function Card({ children, class: cls, style, ...rest }) { return <div class="card" style={{ color: 'red' }}>{children}</div> }`,
    )
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
  })

  it('skips when an arrow function destructures class into cls', () => {
    const output = transform(
      `const Card = ({ children, class: cls }) => <div class="card">{children}</div>`,
    )
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
  })

  it('skips when class is destructured with a default value', () => {
    const output = transform(
      `function Card({ class: cls = 'default', children }) { return <div class={cls}>{children}</div> }`,
    )
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
  })

  it('does not inject props.class when the destructured cls is already applied to root', () => {
    const output = transform(
      `function Card({ children, class: cls }) { return <div class={cls}>{children}</div> }`,
    )
    // user manually forwarded via cls; plugin must not inject props.class
    expect(output).not.toContain('props.class')
    // the manual forwarding identifier is preserved untouched
    expect(output).toContain('cls')
  })

  it('does not inject props.style when the destructured style is already applied to root', () => {
    const output = transform(
      `function Card({ children, style }) { return <div style={style}>{children}</div> }`,
    )
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
    // the user's own style={style} forwarding survives
    expect(output).toContain('style={style}')
  })

  it('does not inject props.class when class/style remain in rest (not destructured)', () => {
    const output = transform(
      `function Card({ children, ...rest }) { return <div class="card">{children}</div> }`,
    )
    // rest.class is available but the plugin emits props.class — unsafe here
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
    expect(output).not.toContain('mergeClass')
  })

  it('leaves the root element untouched when every prop is destructured and renamed', () => {
    const output = transform(
      `function Card({ children, class: cls, style: st }) { return <div class="card">{children}</div> }`,
    )
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
    expect(output).not.toContain('mergeClass')
  })

  it('does not inject mergeClass when props is destructured with no class/style binding', () => {
    const output = transform(
      `function Card({ children, id }) { return <div class="card">{children}</div> }`,
    )
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('mergeClass')
  })

  it('preserves the renamed destructuring binding through the transform', () => {
    const output = transform(
      `function Card({ children, class: cls }) { return <div class="card">{children}</div> }`,
    )
    // the `class: cls` rename in the parameter list is left intact
    expect(output).toContain('class: cls')
  })
})

// These tests probe whether the plugin detects the props parameter by its
// actual declared name (correct) or hardcodes the literal identifier "props"
// (bug). For each non-standard parameter name we assert that the forwarded
// class member access uses that exact name, e.g. `p.class` for `function Card(p)`.

describe('non-standard props parameter names', () => {
  it('forwards class using a single-letter param name "p"', () => {
    const output = transform(
      `function Card(p) { return <div class="card">{p.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('"card"')
    expect(output).toContain('p.class')
  })

  it('forwards class using a full-word param name "properties"', () => {
    const output = transform(
      `function Card(properties) { return <div class="card">{properties.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('"card"')
    expect(output).toContain('properties.class')
  })

  it('forwards class using a camelCase param name "componentProps"', () => {
    const output = transform(
      `function Card(componentProps) { return <div class="card">{componentProps.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('"card"')
    expect(output).toContain('componentProps.class')
  })

  it('forwards class using a camelCase param name "myProps"', () => {
    const output = transform(
      `function Card(myProps) { return <div class="card">{myProps.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('"card"')
    expect(output).toContain('myProps.class')
  })

  it('forwards class even when the param is "_" and unused in the body', () => {
    const output = transform(
      `function Card(_) { return <div class="card">static</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('"card"')
    expect(output).toContain('_.class')
  })

  it('forwards class using a param name "data"', () => {
    const output = transform(
      `function Card(data) { return <div class="card">{data.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('"card"')
    expect(output).toContain('data.class')
  })

  it('forwards class using a param name "config"', () => {
    const output = transform(
      `function Card(config) { return <div class="card">{config.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('"card"')
    expect(output).toContain('config.class')
  })

  it('forwards class using a param name "args"', () => {
    const output = transform(
      `function Card(args) { return <div class="card">{args.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('"card"')
    expect(output).toContain('args.class')
  })

  it('forwards class using a dollar-prefixed param name "$props"', () => {
    const output = transform(
      `function Card($props) { return <div class="card">{$props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('"card"')
    // Must reference the actual $props binding, not a hardcoded "props".
    expect(output).toContain('$props.class')
  })

  it('forwards class using an uppercase param name "PROP"', () => {
    const output = transform(
      `function Card(PROP) { return <div class="card">{PROP.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('"card"')
    expect(output).toContain('PROP.class')
  })
})

// This batch probes how the plugin decides which parameter carries the props
// that class/style are forwarded from. The detection logic in transformComponent
// inspects ONLY params[0]:
//   - Identifier            => propsName = its name (forwarded)
//   - AssignmentPattern     => propsName = left.name, but ONLY if left is an
//                               Identifier (forwarded); a destructuring left
//                               yields no propsName (skipped)
//   - RestElement / ObjectPattern / ArrayPattern => skipped entirely
// Every other param (rest, second, third, ...) is irrelevant — only the first
// is ever consulted. These tests pin down each branch of that decision.

describe('rest element as first param is not forwarded', () => {
  it('skips forwarding when the first param is a rest element (...props)', () => {
    // RestElement is neither Identifier nor AssignmentPattern, so propsName
    // stays null and the component is left untouched — no runtime import.
    const output = transform(
      `function Comp(...props) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).not.toContain('_mergeClass')
    expect(output).not.toContain('_mergeStyle')
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class="c"')
    expect(output).toContain('props.children')
  })
})

describe('identifier first param with rest or additional params', () => {
  it('forwards using the first identifier param when a rest follows it', () => {
    // function Comp(props, ...rest) — first param is Identifier `props`, so
    // forwarding uses props.class even though a rest param sits in second place.
    const output = transform(
      `function Comp(props, ...rest) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('props.class')
    expect(output).toContain('_mergeStyle(null, props.style)')
    expect(output).toContain(RUNTIME)
  })

  it('forwards using only the FIRST of several identifier params', () => {
    // function Comp(a, b, c) — only `a` (params[0]) is consulted; b and c are
    // never referenced for class/style forwarding.
    const output = transform(
      `function Comp(a, b, c) { return <div class="c">{a.children}</div> }`,
    )
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('a.class')
    expect(output).toContain('_mergeStyle(null, a.style)')
    expect(output).not.toContain('b.class')
    expect(output).toContain(RUNTIME)
  })

  it('forwards using the first param across five identifier params', () => {
    // function Comp(a, b, c, d, e) — first param `a` wins; none of b–e are used.
    const output = transform(
      `function Comp(a, b, c, d, e) { return <div class="c">{a.children}</div> }`,
    )
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('a.class')
    expect(output).toContain('_mergeStyle(null, a.style)')
    expect(output).not.toContain('b.class')
    expect(output).not.toContain('e.class')
    expect(output).toContain(RUNTIME)
  })

  it('forwards using the first param regardless of param name (data, ctx, extra)', () => {
    // The plugin does not require the param to be named `props`; any identifier
    // in position 0 becomes the props source. Here `data` is used.
    const output = transform(
      `function Comp(data, ctx, extra) { return <div class="c">{data.children}</div> }`,
    )
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('data.class')
    expect(output).toContain('_mergeStyle(null, data.style)')
    expect(output).not.toContain('ctx.class')
    expect(output).toContain(RUNTIME)
  })
})

describe('arrow functions with multiple params', () => {
  it('forwards using the first param of a two-param arrow (props, context)', () => {
    const output = transform(
      `const Comp = (props, context) => <div class="c">{props.children}</div>`,
    )
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('props.class')
    expect(output).toContain('_mergeStyle(null, props.style)')
    expect(output).not.toContain('context.class')
    expect(output).toContain(RUNTIME)
  })

  it('forwards when the first param has a default value (props = {})', () => {
    // AssignmentPattern with Identifier left => propsName = "props".
    const output = transform(
      `const Comp = (props = {}) => <div class="c">{props.children}</div>`,
    )
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('props.class')
    expect(output).toContain('_mergeStyle(null, props.style)')
    expect(output).toContain(RUNTIME)
  })

  it('forwards when the first param has a default value followed by a rest', () => {
    // (props = {}, ...rest) — first param is AssignmentPattern(Identifier),
    // the trailing rest does not change the outcome.
    const output = transform(
      `const Comp = (props = {}, ...rest) => <div class="c">{props.children}</div>`,
    )
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('props.class')
    expect(output).toContain('_mergeStyle(null, props.style)')
    expect(output).toContain(RUNTIME)
  })
})

describe('destructuring patterns as first param are not forwarded', () => {
  it('skips forwarding when the first param is an ObjectPattern', () => {
    // ({ props }) => ... — ObjectPattern is not an Identifier, so no forwarding.
    const output = transform(
      `const Comp = ({ props }) => <div class="c">{props.children}</div>`,
    )
    expect(output).not.toContain('_mergeClass')
    expect(output).not.toContain('_mergeStyle')
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class="c"')
  })

  it('skips forwarding when the first param is an ArrayPattern', () => {
    // ([first, ...rest]) => ... — ArrayPattern is not an Identifier.
    const output = transform(
      `const Comp = ([first, ...rest]) => <div class="c">{first}</div>`,
    )
    expect(output).not.toContain('_mergeClass')
    expect(output).not.toContain('_mergeStyle')
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class="c"')
  })

  it('skips forwarding when the first param is a default with a destructuring left', () => {
    // ({ class: cls } = {}) => ... — AssignmentPattern whose left is an
    // ObjectPattern (not Identifier), so propsName stays null.
    const output = transform(
      `const Comp = ({ class: cls } = {}) => <div class="c">{cls}</div>`,
    )
    expect(output).not.toContain('_mergeClass')
    expect(output).not.toContain('_mergeStyle')
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class="c"')
  })
})

describe('identifier param unused in body is still forwarded', () => {
  it('forwards props.class even when props is never read in the body', () => {
    // The plugin only checks that the first param is an identifier; it does not
    // verify the param is actually referenced. Forwarding is injected anyway.
    const output = transform(
      `function Comp(props) { return <div class="c">static</div> }`,
    )
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('props.class')
    expect(output).toContain('_mergeStyle(null, props.style)')
    expect(output).toContain(RUNTIME)
  })
})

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

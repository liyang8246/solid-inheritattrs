import { describe, expect, it } from 'vitest'
import { transform } from '../blackbox/_helpers'

const RUNTIME = '@liyang8246/solid-attr-forward/runtime'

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

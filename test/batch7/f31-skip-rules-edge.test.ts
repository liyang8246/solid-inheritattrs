import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, RUNTIME, transform } from '../_helpers'

// Batch 7 — skip rules & throw edges.
//
// Every test pins one of the documented skip/throw rules from AGENTS.md:
//   - JSXSpreadAttribute on the root => the whole element is skipped for BOTH
//     class and style (user is manually managing props). No runtime import.
//   - containsMemberAccess detects props.class / props.style anywhere inside an
//     existing attribute value (template literals, ternaries, call args, object
//     spreads, binary/logical expressions) => THAT attribute is skipped, the
//     other is still forwarded independently. Only `props.<attr>` matches:
//     different member names, computed access, or `this.props.x` do NOT skip.
//   - No props parameter => transformComponent bails before the non-DOM check,
//     so the function is never transformed (and never throws).
//   - Top-level functions whose root is a non-DOM element (capitalised tag,
//     JSXMemberExpression tag, or explicit `<Fragment>`) throw at compile time.
//     Only the `<>...</>` JSXFragment triggers the dedicated fragment error.

describe('skip when JSXSpreadAttribute is present on the root', () => {
  it('1. spread only {...props} => 0 merge calls and no runtime import', () => {
    const output = transform(
      `function Card(props) { return <div {...props}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...props}')
  })

  it('2. spread BEFORE class and style => 0 both, no runtime import', () => {
    const output = transform(`
      function Card(props) {
        return (
          <div {...props.rest} class="card" style={{ color: 'red' }}>
            {props.children}
          </div>
        )
      }
    `)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...props.rest}')
    expect(output).toContain('class="card"')
    expect(output).toContain('color')
  })

  it('3. spread AFTER class and style => 0 both, no runtime import', () => {
    const output = transform(`
      function Panel(props) {
        return (
          <div class="panel" style={{ background: 'gray' }} {...props.rest}>
            {props.children}
          </div>
        )
      }
    `)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...props.rest}')
    expect(output).toContain('class="panel"')
    expect(output).toContain('background')
  })

  it('4. spread BETWEEN class and style => 0 both, no runtime import', () => {
    const output = transform(`
      function Tile(props) {
        return (
          <article class="tile" {...props.rest} style={{ color: 'red' }}>
            {props.children}
          </article>
        )
      }
    `)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...props.rest}')
    expect(output).toContain('class="tile"')
    expect(output).toContain('color')
  })

  it('5. spread + class only (no style attr) => 0 both, no runtime import', () => {
    const output = transform(
      `function Card(props) { return <div {...props.rest} class="c">{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...props.rest}')
    expect(output).toContain('class="c"')
  })

  it('6. spread + style only (no class attr) => 0 both, no runtime import', () => {
    const output = transform(
      `function Card(props) { return <div {...props.rest} style={{ color: 'red' }}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...props.rest}')
    expect(output).toContain('color')
  })

  it('7. multiple spreads surrounding class and style => 0 both', () => {
    const output = transform(`
      function Stack(props) {
        const defaults = { role: 'list' }
        return (
          <ul {...defaults} {...props.rest} class="stack" style={{ padding: 0 }}>
            {props.items}
          </ul>
        )
      }
    `)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...defaults}')
    expect(output).toContain('{...props.rest}')
    expect(output).toContain('class="stack"')
  })

  it('8. spread whose source object carries class/style keys => 0 both (opaque spread)', () => {
    const output = transform(`
      function Field(props) {
        const rest = { class: 'spread-class', style: 'color: blue', placeholder: 'Type here' }
        return (
          <input {...rest} class="field" type="text" />
        )
      }
    `)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...rest}')
    expect(output).toContain('spread-class')
    expect(output).toContain('class="field"')
  })
})

describe('skip class when value already references props.class', () => {
  it('9. class={props.class} => 0 mergeClass (style still injected => 1 mergeStyle)', () => {
    const output = transform(
      `function Card(props) { return <div class={props.class}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('_mergeStyle(null, props.style)')
    // original member access preserved verbatim (not wrapped)
    expect(output).toContain('class={props.class}')
  })

  it('10. class template literal referencing props.class => 0 mergeClass', () => {
    // eslint-disable-next-line no-template-curly-in-string -- src is JSX source text containing a real template literal
    const src = 'function Card(props) { return <div class={`base ${props.class}`}>{props.children}</div> }'
    const output = transform(src)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
    // original template-literal class preserved verbatim (not wrapped in merge)
    expect(output).toMatch(/class=\{`base \$\{props\.class\}`\}/)
  })

  it('11. class template literal with props.class in the middle => 0 mergeClass', () => {
    // eslint-disable-next-line no-template-curly-in-string -- src is JSX source text containing a real template literal
    const src = 'function Card(props) { return <div class={`prefix-${props.class}-suffix`}>{props.children}</div> }'
    const output = transform(src)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
    // original template-literal class preserved verbatim (not wrapped in merge)
    expect(output).toMatch(/class=\{`prefix-\$\{props\.class\}-suffix`\}/)
  })

  it('12. class={props.class ?? ""} (nullish coalescing) => 0 mergeClass', () => {
    const output = transform(
      `function Card(props) { return <div class={props.class ?? ''}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('13. class={cond ? props.class : "x"} (ternary consequent) => 0 mergeClass', () => {
    const output = transform(
      `function Card(props) { return <div class={cond ? props.class : 'x'}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('14. class={"base " + props.class} (binary expression) => 0 mergeClass', () => {
    const output = transform(
      `function Card(props) { return <div class={'base ' + props.class}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('15. class={fn(props.class)} (call argument) => 0 mergeClass', () => {
    const output = transform(
      `function Card(props) { return <div class={fn(props.class)}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })
})

describe('skip style when value already references props.style', () => {
  it('16. style={props.style} => 0 mergeStyle (class still injected => 1 mergeClass)', () => {
    const output = transform(
      `function Card(props) { return <div style={props.style}>{props.children}</div> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('_mergeClass(null, props.class)')
    expect(output).toContain('style={props.style}')
  })

  it('17. style={{ ...props.style }} (spread of props.style into object) => 0 mergeStyle', () => {
    const output = transform(
      `function Card(props) { return <div style={{ ...props.style, color: 'red' }}>{props.children}</div> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.style')
  })

  it('18. style={cond ? props.style : {}} (ternary consequent) => 0 mergeStyle', () => {
    const output = transform(
      `function Card(props) { return <div style={cond ? props.style : {}}>{props.children}</div> }`,
    )
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })
})

describe('skip entirely when there is no props parameter', () => {
  it('19. function Logo() (no params) => 0 both, no runtime import', () => {
    const output = transform(
      `function Logo() { return <div class="logo">Logo</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class="logo"')
  })

  it('20. const Logo = () => <div/> (arrow, no params) => 0 both, no runtime import', () => {
    const output = transform(
      `const Logo = () => <div class="logo">Logo</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })

  it('21. no params + non-DOM root => does NOT throw (bails before non-DOM check)', () => {
    // transformComponent returns false at the params guard before reaching the
    // non-DOM collection/throw path, so a parameterless component returning a
    // component root is silently left untouched.
    expect(() => transform(
      `function Card() { return <Other /> }`,
    )).not.toThrow()
  })

  it('22. no params + spread on root => 0 both, no runtime import', () => {
    const output = transform(
      `function Box() { return <div {...props} class="box">x</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...props}')
    expect(output).toContain('class="box"')
  })
})

describe('throw on non-DOM component roots', () => {
  it('23. function Card(props) returning <Other/> => throws non-DOM with name and tag', () => {
    const code = `function Card(props) { return <Other>{props.children}</Other> }`
    expect(() => transform(code)).toThrow(/non-DOM/)
    expect(() => transform(code)).toThrow(/Card/)
    expect(() => transform(code)).toThrow(/Other/)
  })

  it('24. function Modal(props) returning <Show> => throws non-DOM', () => {
    const code = `function Modal(props) { return <Show when={props.open}>{props.children}</Show> }`
    expect(() => transform(code)).toThrow(/non-DOM/)
    expect(() => transform(code)).toThrow(/Modal/)
    expect(() => transform(code)).toThrow(/Show/)
  })

  it('25. export default function Header(props) returning <Hero/> => throws non-DOM', () => {
    const code = `export default function Header(props) { return <Hero>{props.children}</Hero> }`
    expect(() => transform(code)).toThrow(/non-DOM/)
    expect(() => transform(code)).toThrow(/Hero/)
  })

  it('26. const Card = (props) => <Ui.Card/> (member-expression tag) => throws non-DOM', () => {
    const code = `const Card = (props) => <Ui.Card>{props.children}</Ui.Card>`
    expect(() => transform(code)).toThrow(/non-DOM/)
    expect(() => transform(code)).toThrow(/Ui\.Card/)
  })

  it('27. ternary with both branches non-DOM => throws listing both tags', () => {
    const code = `function Card(props) { return props.cond ? <CompA>{props.children}</CompA> : <CompB>{props.children}</CompB> }`
    expect(() => transform(code)).toThrow(/non-DOM/)
    expect(() => transform(code)).toThrow(/CompA/)
    expect(() => transform(code)).toThrow(/CompB/)
  })
})

describe('throw on Fragment roots', () => {
  it('28. function Card(props) returning <>...</> => throws fragment error', () => {
    const code = `function Card(props) { return <>{props.children}</> }`
    expect(() => transform(code)).toThrow(/Fragment/)
    expect(() => transform(code)).toThrow(/Card/)
  })

  it('29. function Card(props) returning explicit <Fragment> => treated as non-DOM (throws)', () => {
    // An explicit <Fragment> tag is a capitalised JSXIdentifier, so it lands in
    // the non-DOM bucket rather than the JSXFragment bucket.
    const code = `function Card(props) { return <Fragment>{props.children}</Fragment> }`
    expect(() => transform(code)).toThrow(/non-DOM/)
    expect(() => transform(code)).toThrow(/Fragment/)
  })
})

describe('mixed: per-attribute skip and combined scenarios', () => {
  it('30. class={props.class} + style object => 0 mergeClass, 1 mergeStyle', () => {
    const output = transform(
      `function Card(props) { return <div class={props.class} style={{ color: 'red' }}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.style')
    expect(output).toContain('color')
    expect(output).toContain('class={props.class}')
  })

  it('31. class string + style={props.style} => 1 mergeClass, 0 mergeStyle', () => {
    const output = transform(
      `function Card(props) { return <div class="card" style={props.style}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.class')
    // class string is wrapped as the base arg of the merge call (not left verbatim)
    expect(output).toContain('_mergeClass("card"')
    expect(output).toContain('style={props.style}')
  })

  it('32. both class={props.class} and style={props.style} => 0 merge calls and NO runtime import', () => {
    // Both attributes return false from transformAttribute, so `transformed`
    // never flips true => Program.exit injects nothing at all.
    const output = transform(
      `function Card(props) { return <div class={props.class} style={props.style}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class={props.class}')
    expect(output).toContain('style={props.style}')
  })
})

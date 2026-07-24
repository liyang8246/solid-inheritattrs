/* eslint-disable no-template-curly-in-string -- assertions intentionally match literal ${...} substrings in transformed code */
import { describe, expect, it } from 'vitest'
import { transform } from './_helpers'

describe('class forwarding with dynamic expressions on root element', () => {
  it('preserves a variable reference and incorporates props.class', () => {
    const output = transform(`function Card(props) { return <div class={variant}>{props.children}</div> }`)
    expect(output).toContain('variant')
    expect(output).toContain('props.class')
  })

  it('preserves a function call and incorporates props.class', () => {
    const output = transform(`function Card(props) { return <div class={getClass()}>{props.children}</div> }`)
    expect(output).toContain('getClass()')
    expect(output).toContain('props.class')
  })

  it('preserves a ternary expression and incorporates props.class', () => {
    const output = transform(`function Card(props) { return <div class={isActive ? 'active' : 'inactive'}>{props.children}</div> }`)
    expect(output).toContain('isActive')
    expect(output).toContain('active')
    expect(output).toContain('inactive')
    expect(output).toContain('props.class')
  })

  it('preserves a logical AND expression and incorporates props.class', () => {
    const output = transform(`function Card(props) { return <div class={isActive && 'active'}>{props.children}</div> }`)
    expect(output).toContain('isActive')
    expect(output).toContain('active')
    expect(output).toContain('props.class')
  })

  it('preserves property access on props.theme and incorporates props.class', () => {
    const output = transform(`function Card(props) { return <div class={props.theme}>{props.children}</div> }`)
    expect(output).toContain('props.theme')
    expect(output).toContain('props.class')
  })

  it('preserves a method call on props and incorporates props.class', () => {
    const output = transform(`function Card(props) { return <div class={props.getClassName()}>{props.children}</div> }`)
    expect(output).toContain('props.getClassName()')
    expect(output).toContain('props.class')
  })

  it('preserves a complex nested expression and incorporates props.class', () => {
    const output = transform(`function Card(props) { return <div class={base + ' ' + (isActive ? 'on' : 'off')}>{props.children}</div> }`)
    expect(output).toContain('base')
    expect(output).toContain('isActive')
    expect(output).toContain('props.class')
  })

  it('preserves a dynamic class on an arrow function component and incorporates props.class', () => {
    const output = transform(`const Card = (props) => <div class={variant}>{props.children}</div>`)
    expect(output).toContain('variant')
    expect(output).toContain('props.class')
  })
})

describe('class forwarding - template literal class values', () => {
  it('preserves a simple single-interpolation template literal and forwards props.class', () => {
    const output = transform(
      `function Card(props) { return <div class={\`base \${variant}\`}>{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    // template literal structure preserved: static quasi + interpolation
    expect(output).toContain('base ')
    expect(output).toContain('${variant}')
  })

  it('preserves a template literal with multiple interpolations', () => {
    const output = transform(
      `function Button(props) { return <button class={\`btn \${variant} \${size}\`}>{props.children}</button> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('btn ')
    expect(output).toContain('${variant}')
    expect(output).toContain('${size}')
  })

  it('preserves a conditional expression nested inside the template', () => {
    const output = transform(
      `function Card(props) { return <div class={\`card \${isActive ? 'active' : ''}\`}>{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('card ')
    expect(output).toContain('isActive')
    expect(output).toMatch(/'active'/)
  })

  it('preserves a template literal that interpolates a different props member (props.theme)', () => {
    const output = transform(
      `function Box(props) { return <div class={\`theme-\${props.theme}\`}>{props.children}</div> }`,
    )
    // props.theme is NOT props.class, so forwarding still happens
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    // original template content preserved (including the props.theme access)
    expect(output).toContain('theme-')
    expect(output).toContain('props.theme')
  })

  it('preserves a template literal that interpolates a function call', () => {
    const output = transform(
      `function Tag(props) { return <span class={\`color-\${getColor()}\`}>{props.children}</span> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('color-')
    expect(output).toContain('getColor()')
  })

  it('preserves a nested template literal inside an interpolation', () => {
    const output = transform(
      `function Wrap(props) { return <div class={\`outer \${\`inner \${x}\`}\`}>{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('outer ')
    expect(output).toContain('inner ')
    expect(output).toContain('${x}')
  })

  it('preserves a template literal class on an arrow-function component', () => {
    const output = transform(
      `const Card = (props) => <div class={\`base \${variant}\`}>{props.children}</div>`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('base ')
    expect(output).toContain('${variant}')
  })

  it('forwards props.class onto template-literal classes in both ternary branches', () => {
    const output = transform(
      `function Card(props) { return props.cond ? <div class={\`a \${x}\`}>A</div> : <div class={\`b \${y}\`}>B</div> }`,
    )
    expect(output).toContain('mergeClass')
    // both branches should be wrapped
    const callCount = (output.match(/mergeClass\s*\(/g) ?? []).length
    expect(callCount).toBe(2)
    expect(output).toContain('${x}')
    expect(output).toContain('${y}')
  })
})

describe('boolean and empty class/style edge cases', () => {
  it('forwards props.class when class is a boolean attribute (<div class>)', () => {
    const output = transform(
      `function Card(props) { return <div class>{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
  })

  it('forwards props.class and preserves empty string class (class="")', () => {
    const output = transform(
      `function Card(props) { return <div class="">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('""')
  })

  it('forwards props.style when style is an empty object (style={})', () => {
    const output = transform(
      `function Card(props) { return <div style={{}}>{props.children}</div> }`,
    )
    expect(output).toContain('mergeStyle')
    expect(output).toContain('props.style')
    expect(output).toContain('{}')
  })

  it('forwards props.style and preserves empty string style (style="")', () => {
    const output = transform(
      `function Card(props) { return <div style="">{props.children}</div> }`,
    )
    expect(output).toContain('mergeStyle')
    expect(output).toContain('props.style')
    expect(output).toContain('""')
  })

  it('forwards props.class and preserves whitespace-only class (class="   ")', () => {
    const output = transform(
      `function Card(props) { return <div class="   ">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"   "')
  })

  it('forwards props.style when style is explicitly null (style={null})', () => {
    const output = transform(
      `function Card(props) { return <div style={null}>{props.children}</div> }`,
    )
    expect(output).toContain('mergeStyle')
    expect(output).toContain('props.style')
    expect(output).toContain('null')
  })

  it('forwards props.class when class is explicitly undefined (class={undefined})', () => {
    const output = transform(
      `function Card(props) { return <div class={undefined}>{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('undefined')
  })

  it('forwards both props.class and props.style with boolean class and empty style together', () => {
    const output = transform(
      `function Card(props) { return <div class style={{}}>{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('mergeStyle')
    expect(output).toContain('props.style')
    expect(output).toContain('@liyang8246/solid-attr-forward/runtime')
  })
})

// The plugin does NOT inspect or validate the type of an existing `class`
// attribute's expression — it just wraps whatever is there in
// `_mergeClass(existing, props.class)`. This file exercises every plausible
// expression type a user might put in `class={...}` to confirm the value is
// forwarded verbatim and never accidentally skipped.
describe('class attribute value types', () => {
  it('forwards an array class expression', () => {
    const output = transform(
      `function Card(props) { return <div class={['a', 'b']}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    // array contents preserved
    expect(output).toContain('\'a\'')
    expect(output).toContain('\'b\'')
  })

  it('forwards an object (classList form) class expression', () => {
    const output = transform(
      `function Card(props) { return <div class={{ active: true }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    // object key preserved
    expect(output).toContain('active')
    expect(output).toContain('true')
  })

  it('forwards a number class expression', () => {
    const output = transform(
      `function Card(props) { return <div class={0}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(0, props.class)')
  })

  it('forwards a boolean false class expression', () => {
    const output = transform(
      `function Card(props) { return <div class={false}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(false, props.class)')
  })

  it('forwards a null class expression', () => {
    const output = transform(
      `function Card(props) { return <div class={null}>{props.children}</div> }`,
    )
    // match the mergeClass call specifically (null also appears in mergeStyle(null, ...))
    expect(output).toContain('_mergeClass(null, props.class)')
  })

  it('forwards an undefined class expression', () => {
    const output = transform(
      `function Card(props) { return <div class={undefined}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(undefined, props.class)')
  })

  it('forwards a NaN class expression', () => {
    const output = transform(
      `function Card(props) { return <div class={NaN}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(NaN, props.class)')
  })

  it('forwards a nullish coalescing class expression and does NOT skip it', () => {
    // props.cls is NOT props.class, so the "already forwarded" guard must not
    // trip — the expression should still be wrapped.
    const output = transform(
      `function Card(props) { return <div class={props.cls ?? 'default'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('props.cls')
    expect(output).toContain('\'default\'')
    // confirm it was actually wrapped (not left as a bare expression)
    expect(output).toMatch(/_mergeClass\(props\.cls/)
  })

  it('forwards an optional chaining class expression', () => {
    const output = transform(
      `function Card(props) { return <div class={props.data?.cls}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('props.data')
    expect(output).toMatch(/_mergeClass\(props\.data/)
  })

  it('forwards a new expression class value', () => {
    const output = transform(
      `function Card(props) { return <div class={new ClassName()}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(new ClassName(), props.class)')
  })

  it('forwards an arrow function class value', () => {
    const output = transform(
      `function Card(props) { return <div class={() => 'dyn'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('\'dyn\'')
    expect(output).toMatch(/_mergeClass\(\(\) =>/)
  })

  it('forwards a regular expression class value', () => {
    const output = transform(
      `function Card(props) { return <div class={/pattern/}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(/pattern/, props.class)')
  })

  it('forwards a BigInt class value', () => {
    const output = transform(
      `function Card(props) { return <div class={0n}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(0n, props.class)')
  })
})

describe('complex class expressions are preserved and forwarded', () => {
  it('preserves a tagged template literal and forwards props.class', () => {
    const output = transform(
      `function Card(props) { return <div class={css\`base \${variant}\`}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    // tagged template structure: tag function + first quasi + interpolation
    expect(output).toMatch(/css`/)
    expect(output).toContain('base ')
    expect(output).toContain('${variant}')
  })

  it('preserves a sequence expression and forwards props.class', () => {
    const output = transform(
      `function Card(props) { return <div class={(cond, 'active')}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('cond')
    expect(output).toContain('\'active\'')
  })

  it('preserves a new expression and forwards props.class', () => {
    const output = transform(
      `function Card(props) { return <div class={new ClassName()}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('new ClassName()')
  })

  it('preserves a binary expression and forwards props.class', () => {
    const output = transform(
      `function Card(props) { return <div class={'base' + '-' + variant}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('\'base\'')
    expect(output).toContain('\'-\'')
    expect(output).toContain('variant')
  })

  it('preserves a nested ternary (conditional chain) and forwards props.class', () => {
    const output = transform(
      `function Card(props) { return <div class={a ? b ? 'x' : 'y' : 'z'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('\'x\'')
    expect(output).toContain('\'y\'')
    expect(output).toContain('\'z\'')
  })

  it('preserves a logical chain (a && b && "active") and forwards props.class', () => {
    const output = transform(
      `function Card(props) { return <div class={a && b && 'active'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('a && b')
    expect(output).toContain('\'active\'')
  })

  it('preserves an assignment expression inside a sequence and forwards props.class', () => {
    const output = transform(
      `function Card(props) { return <div class={(x = 'a', x)}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('x = \'a\'')
  })

  it('preserves an object spread expression and forwards props.class', () => {
    const output = transform(
      `function Card(props) { return <div class={{ ...base, extra: true }}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('...base')
    expect(output).toContain('extra')
    expect(output).toContain('true')
  })

  it('preserves a call expression and forwards props.class', () => {
    const output = transform(
      `function Card(props) { return <div class={getClass()}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('getClass()')
  })

  it('preserves a member chain (props.theme.color, not props.class) and forwards props.class', () => {
    // props.theme.color is NOT a props.class access, so the plugin still forwards
    const output = transform(
      `function Card(props) { return <div class={props.theme.color}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('props.theme.color')
  })

  it('preserves a template literal with multiple interpolations and forwards props.class', () => {
    const output = transform(
      `function Card(props) { return <div class={\`base \${variant} \${size}\`}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('base ')
    expect(output).toContain('${variant}')
    expect(output).toContain('${size}')
  })

  it('preserves an array .map().join() chain and forwards props.class', () => {
    const output = transform(
      `function Card(props) { return <div class={props.classes.map(c => c).join(' ')}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('props.classes.map')
    expect(output).toContain('.join(\' \')')
  })

  it('preserves an instantiated object method (new CSS().toString()) and forwards props.class', () => {
    const output = transform(
      `function Card(props) { return <div class={new CSS().toString()}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('new CSS()')
    expect(output).toContain('.toString()')
  })
})

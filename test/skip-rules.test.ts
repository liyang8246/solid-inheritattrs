import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, RUNTIME, transform } from './_helpers'

describe('rule 1: JSXSpreadAttribute on root skips entire element', () => {
  it('spread-only with no class or style skips entirely', () => {
    const output = transform(`const C = (props) => <div {...props} />`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })

  it('spread before class and style skips entirely', () => {
    const output = transform(`const C = (props) => <div {...props} class="a" style="x" />`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })

  it('spread after class and style skips entirely', () => {
    const output = transform(`const C = (props) => <div class="a" style="x" {...props} />`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })

  it('spread between class and style skips entirely', () => {
    const output = transform(`const C = (props) => <div class="a" {...props} style="x" />`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })

  it('multiple spreads skip entirely', () => {
    const output = transform(`const C = (props) => <div {...props} {...rest} class="a" />`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })

  it('spread with mergeProps skips entirely', () => {
    const output = transform(`const C = (props) => <div {...mergeProps(props, { x: 1 })} class="a" />`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })

  it('spread with splitProps skips entirely', () => {
    const output = transform(`const C = (props) => { const [l, r] = splitProps(props, ['a']); return <div {...r} class="x" /> }`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })

  it('spread carrying class key skips entirely', () => {
    const output = transform(`const C = (props) => <div {...{ class: 'a' }} />`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })

  it('spread carrying style key skips entirely', () => {
    const output = transform(`const C = (props) => <div {...{ style: 'x' }} />`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })

  it('spread carrying both class and style keys skips entirely', () => {
    const output = transform(`const C = (props) => <div {...{ class: 'a', style: 'x' }} />`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })

  it('spread with only class attr skips entirely', () => {
    const output = transform(`const C = (props) => <div {...props} class="a" />`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })

  it('spread with only style attr skips entirely', () => {
    const output = transform(`const C = (props) => <div {...props} style="x" />`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })

  it('spread with expression class skips entirely', () => {
    const output = transform(`const C = (props) => <div {...props} class={cls} />`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })

  it('spread with boolean class attr skips entirely', () => {
    const output = transform(`const C = (props) => <div {...props} class />`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })

  it('spread in function declaration skips entirely', () => {
    const output = transform(`function C(props) { return <div {...props} class="a" /> }`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })

  it('spread in function expression skips entirely', () => {
    const output = transform(`const C = function(props) { return <div {...props} class="a" /> }`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })

  it('multiple spreads with class between them skips entirely', () => {
    const output = transform(`const C = (props) => <div {...a} class="x" {...b} />`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })

  it('spread on one ternary branch, other branch still transformed', () => {
    const output = transform(`const C = (props) => cond ? <div {...props} /> : <span class="a" />`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('spread on both ternary branches skips entirely', () => {
    const output = transform(`const C = (props) => cond ? <div {...props} /> : <span {...props} />`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })

  it('spread with mergeProps carrying class and style skips entirely', () => {
    const output = transform(`const C = (props) => <div {...mergeProps({ class: 'a', style: 'x' })} />`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })
})

describe('rule 2: props.class reference in class skips class only', () => {
  it('direct props.class reference skips class only', () => {
    const output = transform(`const C = (props) => <div class={props.class} style="x" />`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('props.class in template literal skips class only', () => {
    const output = transform(`const C = (props) => <div class={\`base \${props.class}\`} style="x" />`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('props.class with nullish coalescing skips class only', () => {
    const output = transform(`const C = (props) => <div class={props.class ?? 'default'} style="x" />`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('props.class in ternary skips class only', () => {
    const output = transform(`const C = (props) => <div class={cond ? props.class : 'other'} style="x" />`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('props.class in binary plus skips class only', () => {
    const output = transform(`const C = (props) => <div class={'base ' + props.class} style="x" />`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('props.class as call argument skips class only', () => {
    const output = transform(`const C = (props) => <div class={cx(props.class)} style="x" />`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('props.class as first array element skips class only', () => {
    const output = transform(`const C = (props) => <div class={[props.class, 'extra']} style="x" />`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('props.class as second array element skips class only', () => {
    const output = transform(`const C = (props) => <div class={['base', props.class]} style="x" />`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('props.class with logical AND skips class only', () => {
    const output = transform(`const C = (props) => <div class={cond && props.class} style="x" />`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('props.class with logical OR skips class only', () => {
    const output = transform(`const C = (props) => <div class={props.class || 'default'} style="x" />`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('props.class in nested ternary skips class only', () => {
    const output = transform(`const C = (props) => <div class={cond ? (x ? 'a' : props.class) : 'b'} style="x" />`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('props.class as second call argument skips class only', () => {
    const output = transform(`const C = (props) => <div class={cx('base', props.class)} style="x" />`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('props.class at template literal start skips class only', () => {
    const output = transform(`const C = (props) => <div class={\`\${props.class} base\`} style="x" />`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('props.class in binary chain skips class only', () => {
    const output = transform(`const C = (props) => <div class={'a ' + props.class + ' b'} style="x" />`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('props.class with no style attr skips class but forwards style', () => {
    const output = transform(`const C = (props) => <div class={props.class} />`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('computed props[class] does NOT skip class (forwarded)', () => {
    const output = transform(`const C = (props) => <div class={props['class']} style="x" />`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })
})

describe('rule 3: props.style reference in style skips style only', () => {
  it('direct props.style reference skips style only', () => {
    const output = transform(`const C = (props) => <div class="a" style={props.style} />`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).toContain(RUNTIME)
  })

  it('props.style spread first in object skips style only', () => {
    const output = transform(`const C = (props) => <div class="a" style={{ ...props.style, color: 'red' }} />`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).toContain(RUNTIME)
  })

  it('props.style in ternary skips style only', () => {
    const output = transform(`const C = (props) => <div class="a" style={cond ? props.style : { color: 'red' }} />`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).toContain(RUNTIME)
  })

  it('props.style with nullish coalescing skips style only', () => {
    const output = transform(`const C = (props) => <div class="a" style={props.style ?? { color: 'red' }} />`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).toContain(RUNTIME)
  })

  it('props.style spread last in object skips style only', () => {
    const output = transform(`const C = (props) => <div class="a" style={{ color: 'red', ...props.style }} />`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).toContain(RUNTIME)
  })

  it('props.style with logical OR skips style only', () => {
    const output = transform(`const C = (props) => <div class="a" style={props.style || { color: 'red' }} />`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).toContain(RUNTIME)
  })

  it('props.style with no class attr skips style but forwards class', () => {
    const output = transform(`const C = (props) => <div style={props.style} />`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).toContain(RUNTIME)
  })

  it('computed props[style] does NOT skip style (forwarded)', () => {
    const output = transform(`const C = (props) => <div class="a" style={props['style']} />`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })
})

describe('rule 4: no props parameter skips entirely', () => {
  it('zero params arrow with DOM root skips entirely', () => {
    const output = transform(`const C = () => <div />`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })

  it('zero params function declaration with DOM root skips entirely', () => {
    const output = transform(`function C() { return <div /> }`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })

  it('zero params with non-DOM root does not throw', () => {
    const code = `function C() { return <Card /> }`
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })

  it('zero params arrow with non-DOM root does not throw', () => {
    const code = `const C = () => <Card />`
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })

  it('zero params with fragment root does not throw', () => {
    const code = `function C() { return <><div /><span /></> }`
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })

  it('zero params function expression with DOM root skips entirely', () => {
    const output = transform(`const C = function() { return <div /> }`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })

  it('zero params with class and style attrs still skips entirely', () => {
    const output = transform(`function C() { return <div class="a" style="x" /> }`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })
})

describe('mixed skip and forward combinations', () => {
  it('class-skip plus style-forward (both direct)', () => {
    const output = transform(`const C = (props) => <div class={props.class} style={props.style} />`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })

  it('both-skip with template literal and object spread', () => {
    const output = transform(`const C = (props) => <div class={\`a \${props.class}\`} style={{ ...props.style }} />`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })

  it('both-skip with nullish coalescing and ternary', () => {
    const output = transform(`const C = (props) => <div class={props.class ?? 'd'} style={cond ? props.style : {}} />`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })

  it('both-skip with array element and nullish coalescing', () => {
    const output = transform(`const C = (props) => <div class={[props.class, 'b']} style={props.style ?? {}} />`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })

  it('both-forward baseline (no skip)', () => {
    const output = transform(`const C = (props) => <div class="a" style="x" />`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('both-forward with computed access (not skipped)', () => {
    const output = transform(`const C = (props) => <div class={props['class']} style={props['style']} />`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('class-skip plus style-forward with spread sibling branch', () => {
    const output = transform(`const C = (props) => cond ? <div class={props.class} style="x" /> : <span {...props} />`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('class-forward plus style-skip with spread sibling branch', () => {
    const output = transform(`const C = (props) => cond ? <div class="a" style={props.style} /> : <span {...props} />`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).toContain(RUNTIME)
  })

  it('both-skip one branch and both-forward other branch', () => {
    const output = transform(`const C = (props) => cond ? <div class={props.class} style={props.style} /> : <span class="a" style="x" />`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('class-skip plus style-forward on both ternary branches', () => {
    const output = transform(`const C = (props) => cond ? <div class={props.class} style="x" /> : <span class={props.class} style="y" />`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(output).toContain(RUNTIME)
  })

  it('class-forward plus style-skip with logical root', () => {
    const output = transform(`const C = (props) => show && <div class="a" style={props.style} />`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).toContain(RUNTIME)
  })

  it('both-skip with logical root', () => {
    const output = transform(`const C = (props) => show && <div class={props.class} style={props.style} />`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })

  it('class-skip plus style-forward with non-standard param name', () => {
    const output = transform(`const C = (myProps) => <div class={myProps.class} style="x" />`)
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })
})

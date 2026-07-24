/* eslint-disable no-template-curly-in-string -- assertions intentionally match literal ${...} substrings present in transformed code */
import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, transform } from '../_helpers'

// The plugin never inspects the *type* of an existing `class` value — it wraps
// whatever sits in `class={...}` as `_mergeClass(existing, props.class)`. This
// file exhaustively probes array-shaped `class` expressions (literals, spreads,
// method chains, nested arrays, template-literal elements, etc.) to confirm
// the array value is forwarded verbatim and props.class is always appended.
//
// Note: none of the array elements reference `props.class` itself (that would
// trip the "already forwarded" skip rule). Member accesses like `props.theme`,
// `props.classes`, `props.variant` are deliberately NOT `props.class`, so the
// skip guard must not fire and forwarding still happens.

describe('class forwarding — array join patterns', () => {
  it('wraps a plain string-array .join() and forwards props.class', () => {
    const output = transform(`function Card(props) { return <div class={['a', 'b'].join(' ')}>{props.children}</div> }`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('\'a\'')
    expect(output).toContain('\'b\'')
    expect(output).toContain('.join(\' \')')
  })

  it('wraps a filter(Boolean).join() array with a logical element and forwards props.class', () => {
    const output = transform(`function Card(props) { return <div class={[cond && 'x', 'y'].filter(Boolean).join(' ')}>{props.children}</div> }`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('cond')
    expect(output).toContain('\'x\'')
    expect(output).toContain('\'y\'')
    expect(output).toContain('.filter(Boolean)')
    expect(output).toContain('.join(\' \')')
  })

  it('wraps a props.items.map(...).join() array and forwards props.class', () => {
    const output = transform(`function Card(props) { return <div class={props.items.map(i => i).join(' ')}>{props.children}</div> }`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('props.items.map')
    expect(output).toContain('.join(\' \')')
  })

  it('wraps a filter().map().join() chain array and forwards props.class', () => {
    const output = transform(`function Card(props) { return <div class={arr.filter(c => c.active).map(c => c.name).join(' ')}>{props.children}</div> }`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('.filter(')
    expect(output).toContain('.map(')
    expect(output).toContain('.join(\' \')')
    expect(output).toContain('c.active')
    expect(output).toContain('c.name')
  })

  it('wraps a .reduce() accumulator expression and forwards props.class', () => {
    const output = transform(`function Card(props) { return <div class={items.reduce((acc, c) => acc + ' ' + c, '')}>{props.children}</div> }`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('.reduce(')
    expect(output).toContain('acc + \' \' + c')
  })
})

describe('class forwarding — array literals, spread & concat', () => {
  it('wraps a plain array literal class and forwards props.class', () => {
    const output = transform(`function Card(props) { return <div class={['a', 'b']}>{props.children}</div> }`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('\'a\'')
    expect(output).toContain('\'b\'')
    expect(output).toMatch(/_mergeClass\(\['a', 'b'\]/)
  })

  it('wraps an array literal with a spread element and forwards props.class', () => {
    const output = transform(`function Card(props) { return <div class={[...base, 'extra']}>{props.children}</div> }`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('...base')
    expect(output).toContain('\'extra\'')
  })

  it('wraps an array literal with multiple spreads and forwards props.class', () => {
    const output = transform(`function Card(props) { return <div class={[...arr, ...arr2]}>{props.children}</div> }`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('...arr')
    expect(output).toContain('...arr2')
  })

  it('wraps a base.concat([...]) array and forwards props.class', () => {
    const output = transform(`function Card(props) { return <div class={base.concat(['x', 'y'])}>{props.children}</div> }`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('base.concat')
    expect(output).toContain('\'x\'')
    expect(output).toContain('\'y\'')
  })

  it('wraps an array spread of a non-class props member (props.classes) and forwards props.class', () => {
    const output = transform(`function Card(props) { return <div class={[...props.classes]}>{props.children}</div> }`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('props.classes')
    expect(output).toContain('...props.classes')
  })
})

describe('class forwarding — arrays with complex element expressions', () => {
  it('wraps an array with a ternary element and forwards props.class', () => {
    const output = transform(`function Card(props) { return <div class={[cond ? 'on' : 'off', 'base']}>{props.children}</div> }`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('cond')
    expect(output).toContain('\'on\'')
    expect(output).toContain('\'off\'')
    expect(output).toContain('\'base\'')
  })

  it('wraps an array with a signal call element and forwards props.class', () => {
    const output = transform(`function Card(props) { return <div class={[signal()]}>{props.children}</div> }`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('signal()')
  })

  it('wraps an array with a non-class props member (props.theme) and forwards props.class', () => {
    const output = transform(`function Card(props) { return <div class={[props.theme]}>{props.children}</div> }`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('props.theme')
  })

  it('wraps a nested array literal and forwards props.class', () => {
    const output = transform(`function Card(props) { return <div class={[['a', 'b'], ['c', 'd']]}>{props.children}</div> }`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('\'a\'')
    expect(output).toContain('\'b\'')
    expect(output).toContain('\'c\'')
    expect(output).toContain('\'d\'')
  })

  it('wraps an array with a template-literal element and forwards props.class', () => {
    const output = transform(
      `function Card(props) { return <div class={[\`btn \${variant}\`]}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('btn ')
    expect(output).toContain('${variant}')
    // the template-literal element is the first arg of _mergeClass
    expect(output).toMatch(/_mergeClass\(\[`btn/)
  })

  it('wraps an array with a function-call element and forwards props.class', () => {
    const output = transform(`function Card(props) { return <div class={[getClass(), 'extra']}>{props.children}</div> }`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('getClass()')
    expect(output).toContain('\'extra\'')
  })
})

describe('class forwarding — array method chains', () => {
  it('wraps a map().filter().join() chain and forwards props.class', () => {
    const output = transform(`function Card(props) { return <div class={list.map(fn).filter(Boolean).join(' ')}>{props.children}</div> }`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('list.map')
    expect(output).toContain('.filter(Boolean)')
    expect(output).toContain('.join(\' \')')
  })

  it('wraps a slice().join() chain and forwards props.class', () => {
    const output = transform(`function Card(props) { return <div class={arr.slice(0, 2).join(' ')}>{props.children}</div> }`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('arr.slice')
    expect(output).toContain('.join(\' \')')
  })

  it('wraps a flat().join() chain and forwards props.class', () => {
    const output = transform(`function Card(props) { return <div class={nested.flat().join(' ')}>{props.children}</div> }`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('nested.flat()')
    expect(output).toContain('.join(\' \')')
  })

  it('wraps a flatMap().join() chain and forwards props.class', () => {
    const output = transform(`function Card(props) { return <div class={arr.flatMap(c => c.split(' ')).join(' ')}>{props.children}</div> }`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('arr.flatMap')
    expect(output).toContain('c.split(\' \')')
    expect(output).toContain('.join(\' \')')
  })

  it('wraps a sort().join() chain and forwards props.class', () => {
    const output = transform(`function Card(props) { return <div class={arr.sort().join(' ')}>{props.children}</div> }`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('arr.sort()')
    expect(output).toContain('.join(\' \')')
  })

  it('wraps a find() || fallback expression and forwards props.class', () => {
    const output = transform(`function Card(props) { return <div class={arr.find(c => c) || 'default'}>{props.children}</div> }`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('arr.find')
    expect(output).toContain('||')
    expect(output).toContain('\'default\'')
  })

  it('wraps an includes() ternary expression and forwards props.class', () => {
    const output = transform(`function Card(props) { return <div class={arr.includes('x') ? 'has-x' : 'no-x'}>{props.children}</div> }`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('arr.includes')
    expect(output).toContain('\'x\'')
    expect(output).toContain('\'has-x\'')
    expect(output).toContain('\'no-x\'')
  })
})

describe('class forwarding — array length, index & conversions', () => {
  it('wraps a bare array .length member access and forwards props.class', () => {
    const output = transform(`function Card(props) { return <div class={arr.length}>{props.children}</div> }`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('arr.length')
  })

  it('wraps an array index access and forwards props.class', () => {
    const output = transform(`function Card(props) { return <div class={arr[0]}>{props.children}</div> }`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('arr[0]')
  })

  it('wraps an array with a length-driven ternary element and forwards props.class', () => {
    const output = transform(`function Card(props) { return <div class={[arr.length > 0 ? 'full' : 'empty']}>{props.children}</div> }`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('arr.length')
    expect(output).toContain('\'full\'')
    expect(output).toContain('\'empty\'')
  })

  it('wraps a Set-spread dedupe .join() and forwards props.class', () => {
    const output = transform(`function Card(props) { return <div class={[...new Set(classes)].join(' ')}>{props.children}</div> }`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('new Set(classes)')
    expect(output).toContain('...new Set(classes)')
    expect(output).toContain('.join(\' \')')
  })

  it('wraps an Object.keys(props.obj).join() and forwards props.class', () => {
    const output = transform(`function Card(props) { return <div class={Object.keys(props.obj).join(' ')}>{props.children}</div> }`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('Object.keys')
    expect(output).toContain('props.obj')
    expect(output).toContain('.join(\' \')')
  })

  it('wraps an Array.from(...).join() and forwards props.class', () => {
    const output = transform(`function Card(props) { return <div class={Array.from(list).join(' ')}>{props.children}</div> }`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('Array.from')
    expect(output).toContain('.join(\' \')')
  })
})

describe('class forwarding — mixed arrays & component forms', () => {
  it('wraps a mixed array (literal + props member + logical) and forwards props.class', () => {
    const output = transform(`function Card(props) { return <div class={[base, props.variant, cond && 'extra'].filter(Boolean).join(' ')}>{props.children}</div> }`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('props.variant')
    expect(output).toContain('\'extra\'')
    expect(output).toContain('.filter(Boolean)')
    expect(output).toContain('.join(\' \')')
  })

  it('does not break forwarding when the component body uses array destructuring', () => {
    const output = transform(`function Card(props) { const [a, b] = arr; return <div class={[a, b].join(' ')}>{props.children}</div> }`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('const [a, b] = arr')
    expect(output).toContain('[a, b].join(\' \')')
  })

  it('wraps an array .join() class on an arrow-function component and forwards props.class', () => {
    const output = transform(`const Card = (props) => <div class={['a', 'b'].join(' ')}>{props.children}</div>`)
    expect(countMergeClassCalls(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('\'a\'')
    expect(output).toContain('\'b\'')
    expect(output).toContain('.join(\' \')')
  })
})

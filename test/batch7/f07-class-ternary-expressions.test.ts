/* eslint-disable no-template-curly-in-string -- assertions intentionally match literal ${...} substrings in transformed code */
import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, transform } from '../_helpers'

describe('class forwarding with ternary expressions on root element', () => {
  it('wraps a basic ternary with two string-literal branches and forwards props.class', () => {
    const output = transform(
      `function Card(props) { return <div class={cond ? 'a' : 'b'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('cond')
    expect(output).toContain('\'a\'')
    expect(output).toContain('\'b\'')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('preserves semantic branch names in a ternary and forwards props.class', () => {
    const output = transform(
      `function Card(props) { return <div class={isActive ? 'active' : 'inactive'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('isActive')
    expect(output).toContain('\'active\'')
    expect(output).toContain('\'inactive\'')
  })
})

describe('nested ternary expressions', () => {
  it('wraps a chained nested ternary (a ? b ? x : y : z) and forwards props.class', () => {
    const output = transform(
      `function Card(props) { return <div class={a ? b ? 'x' : 'y' : 'z'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('\'x\'')
    expect(output).toContain('\'y\'')
    expect(output).toContain('\'z\'')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('wraps a parenthesized double ternary with both branches being ternaries', () => {
    const output = transform(
      `function Card(props) { return <div class={cond1 ? (cond2 ? 'a' : 'b') : (cond3 ? 'c' : 'd')}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('cond1')
    expect(output).toContain('cond2')
    expect(output).toContain('cond3')
    expect(output).toContain('\'a\'')
    expect(output).toContain('\'b\'')
    expect(output).toContain('\'c\'')
    expect(output).toContain('\'d\'')
    expect(countMergeClassCalls(output)).toBe(1)
  })
})

describe('ternary with template literals in branches', () => {
  it('wraps a ternary with a template literal in the consequent', () => {
    const output = transform(
      `function Card(props) { return <div class={cond ? \`base \${x}\` : 'b'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('base ')
    expect(output).toContain('${x}')
    expect(output).toContain('\'b\'')
  })

  it('wraps a ternary with a template literal in the alternate', () => {
    const output = transform(
      `function Card(props) { return <div class={cond ? 'a' : \`base \${y}\`}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('\'a\'')
    expect(output).toContain('base ')
    expect(output).toContain('${y}')
  })

  it('wraps a ternary with template literals in both branches', () => {
    const output = transform(
      `function Card(props) { return <div class={cond ? \`a \${x}\` : \`b \${y}\`}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('a ')
    expect(output).toContain('${x}')
    expect(output).toContain('b ')
    expect(output).toContain('${y}')
  })
})

describe('ternary with function calls in branches', () => {
  it('wraps a ternary with a function call in the consequent', () => {
    const output = transform(
      `function Card(props) { return <div class={cond ? getColor() : 'b'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('getColor()')
    expect(output).toContain('\'b\'')
  })

  it('wraps a ternary with a function call in the alternate', () => {
    const output = transform(
      `function Card(props) { return <div class={cond ? 'a' : getColor()}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('\'a\'')
    expect(output).toContain('getColor()')
  })
})

describe('ternary with member access in branches', () => {
  it('wraps a ternary with props.theme (not props.class) in the consequent', () => {
    const output = transform(
      `function Card(props) { return <div class={cond ? props.theme : 'b'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('props.theme')
    expect(output).toContain('\'b\'')
  })

  it('wraps a ternary with props.theme (not props.class) in the alternate', () => {
    const output = transform(
      `function Card(props) { return <div class={cond ? 'a' : props.theme}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('\'a\'')
    expect(output).toContain('props.theme')
  })
})

describe('ternary with logical operators', () => {
  it('wraps a ternary with a logical AND expression in the consequent', () => {
    const output = transform(
      `function Card(props) { return <div class={cond ? a && 'b' : 'c'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('a &&')
    expect(output).toContain('\'b\'')
    expect(output).toContain('\'c\'')
  })

  it('wraps a ternary with a logical OR expression in the alternate', () => {
    const output = transform(
      `function Card(props) { return <div class={cond ? 'a' : b || 'c'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('\'a\'')
    expect(output).toContain('|| \'c\'')
  })

  it('wraps a ternary whose test is a logical expression (cond && x)', () => {
    const output = transform(
      `function Card(props) { return <div class={cond && x ? 'a' : 'b'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('cond && x')
    expect(output).toContain('\'a\'')
    expect(output).toContain('\'b\'')
  })
})

describe('ternary returning null', () => {
  it('wraps a ternary with null in the consequent and forwards props.class', () => {
    const output = transform(
      `function Card(props) { return <div class={cond ? null : 'b'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toMatch(/_mergeClass\(cond \? null : 'b', props\.class\)/)
  })

  it('wraps a ternary with null in the alternate and forwards props.class', () => {
    const output = transform(
      `function Card(props) { return <div class={cond ? 'a' : null}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('\'a\'')
    expect(output).toMatch(/_mergeClass\(cond \? 'a' : null, props\.class\)/)
  })
})

describe('ternary returning undefined', () => {
  it('wraps a ternary with undefined in the consequent and forwards props.class', () => {
    const output = transform(
      `function Card(props) { return <div class={cond ? undefined : 'b'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toMatch(/_mergeClass\(cond \? undefined : 'b', props\.class\)/)
  })

  it('wraps a ternary with undefined in the alternate and forwards props.class', () => {
    const output = transform(
      `function Card(props) { return <div class={cond ? 'a' : undefined}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('\'a\'')
    expect(output).toMatch(/_mergeClass\(cond \? 'a' : undefined, props\.class\)/)
  })
})

describe('ternary returning empty string', () => {
  it('wraps a ternary with an empty string in the consequent', () => {
    const output = transform(
      `function Card(props) { return <div class={cond ? '' : 'b'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('\'\'')
    expect(output).toContain('\'b\'')
  })

  it('wraps a ternary with an empty string in the alternate', () => {
    const output = transform(
      `function Card(props) { return <div class={cond ? 'a' : ''}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('\'a\'')
    expect(output).toContain('\'\'')
  })
})

describe('ternary with signal (accessor) calls in branches', () => {
  it('wraps a ternary with a signal call in the consequent', () => {
    const output = transform(
      `function Card(props) { return <div class={cond ? count() : 'b'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('count()')
    expect(output).toContain('\'b\'')
  })

  it('wraps a ternary with a signal call in the alternate', () => {
    const output = transform(
      `function Card(props) { return <div class={cond ? 'a' : count()}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('\'a\'')
    expect(output).toContain('count()')
  })
})

describe('ternary with comparison operators in the test', () => {
  it('wraps a ternary with strict equality (===) in the test', () => {
    const output = transform(
      `function Card(props) { return <div class={x === y ? 'a' : 'b'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('x === y')
    expect(output).toContain('\'a\'')
    expect(output).toContain('\'b\'')
  })

  it('wraps a ternary with strict inequality (!==) in the test', () => {
    const output = transform(
      `function Card(props) { return <div class={x !== y ? 'a' : 'b'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('x !== y')
    expect(output).toContain('\'a\'')
    expect(output).toContain('\'b\'')
  })

  it('wraps a ternary with a relational operator (>=) in the test', () => {
    const output = transform(
      `function Card(props) { return <div class={x >= 0 ? 'a' : 'b'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('x >= 0')
    expect(output).toContain('\'a\'')
    expect(output).toContain('\'b\'')
  })
})

describe('ternary with typeof and instanceof', () => {
  it('wraps a ternary with a typeof expression in the test', () => {
    const output = transform(
      `function Card(props) { return <div class={typeof x === 'string' ? 'a' : 'b'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('typeof x')
    expect(output).toContain('\'a\'')
    expect(output).toContain('\'b\'')
  })

  it('wraps a ternary with an instanceof expression in the test', () => {
    const output = transform(
      `function Card(props) { return <div class={x instanceof Foo ? 'a' : 'b'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('x instanceof Foo')
    expect(output).toContain('\'a\'')
    expect(output).toContain('\'b\'')
  })
})

describe('ternary inside arrow and named function bodies', () => {
  it('wraps a ternary class in an arrow function with an expression body', () => {
    const output = transform(
      `const Card = (props) => <div class={cond ? 'a' : 'b'}>{props.children}</div>`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('\'a\'')
    expect(output).toContain('\'b\'')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('wraps a ternary class in an arrow function with a block body', () => {
    const output = transform(
      `const Card = (props) => { return <div class={cond ? 'a' : 'b'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('\'a\'')
    expect(output).toContain('\'b\'')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('wraps a ternary class in a named function declaration', () => {
    const output = transform(
      `function Card(props) { return <div class={cond ? 'a' : 'b'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('\'a\'')
    expect(output).toContain('\'b\'')
    expect(countMergeClassCalls(output)).toBe(1)
  })
})

describe('ternary with array methods in branches', () => {
  it('wraps a ternary with a .map().join() chain in the consequent', () => {
    const output = transform(
      `function Card(props) { return <div class={cond ? arr.map(c => c).join(' ') : 'b'}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('arr.map')
    expect(output).toContain('.join(\' \')')
    expect(output).toContain('\'b\'')
  })

  it('wraps a ternary with a .filter().join() chain in the alternate', () => {
    const output = transform(
      `function Card(props) { return <div class={cond ? 'a' : arr.filter(c => c).join(' ')}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('\'a\'')
    expect(output).toContain('arr.filter')
    expect(output).toContain('.join(\' \')')
  })
})

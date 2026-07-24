import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, transform } from './_helpers'

/**
 * Assert that a `class={...}` ternary expression is wrapped by `_mergeClass(...)`
 * exactly once, with the original ternary preserved as the first argument and
 * `props.class` forwarded as the second.
 */
function expectClassForwarded(input: string, marker: string): void {
  const out = transform(input)
  expect(out).toContain('_mergeClass(')
  expect(countMergeClassCalls(out)).toBe(1)
  expect(out).toContain(marker)
}

describe('class ternary expressions', () => {
  describe('simple ternary', () => {
    it('forwards a simple string ternary', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? 'a' : 'b'} />`, `'a' : 'b'`)
    })

    it('forwards a ternary with on/off strings', () => {
      expectClassForwarded(`const C = (props) => <div class={open ? 'on' : 'off'} />`, `'on' : 'off'`)
    })

    it('forwards a ternary with a literal true condition', () => {
      expectClassForwarded(`const C = (props) => <div class={true ? 'yes' : 'no'} />`, `true ? 'yes' : 'no'`)
    })

    it('forwards a ternary with an identifier condition', () => {
      expectClassForwarded(`const C = (props) => <div class={show ? 'show' : 'hide'} />`, `'show' : 'hide'`)
    })
  })

  describe('nested ternary', () => {
    it('forwards a nested ternary in the consequent', () => {
      expectClassForwarded(`const C = (props) => <div class={a ? (b ? 'x' : 'y') : 'z'} />`, `b ? 'x' : 'y'`)
    })

    it('forwards a nested ternary in the alternate', () => {
      expectClassForwarded(`const C = (props) => <div class={a ? 'x' : (b ? 'y' : 'z')} />`, `b ? 'y' : 'z'`)
    })

    it('forwards a right-associative three-way ternary', () => {
      expectClassForwarded(`const C = (props) => <div class={a ? 'x' : b ? 'y' : 'z'} />`, `a ? 'x' : b ? 'y' : 'z'`)
    })

    it('forwards a deeply nested four-level ternary', () => {
      expectClassForwarded(`const C = (props) => <div class={a ? b ? c ? '1' : '2' : '3' : '4'} />`, `c ? '1' : '2'`)
    })

    it('forwards nested ternaries in both branches', () => {
      expectClassForwarded(`const C = (props) => <div class={a ? (b ? 'p' : 'q') : (c ? 'r' : 's')} />`, `b ? 'p' : 'q'`)
    })
  })

  describe('ternary with template literals', () => {
    it('forwards a ternary with a template literal consequent', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? \`hi\${name}\` : 'b'} />`, `\${name}`)
    })

    it('forwards a ternary with a template literal alternate', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? 'a' : \`bye\${name}\`} />`, `\${name}`)
    })

    it('forwards a ternary with template literals in both branches', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? \`x\${a}\` : \`y\${b}\`} />`, `\${a}`)
    })

    it('forwards a ternary with a multi-expression template literal', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? \`a-\${x}-\${y}\` : 'b'} />`, `\${x}`)
    })
  })

  describe('ternary with function calls', () => {
    it('forwards a ternary with a function call consequent', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? fn() : 'b'} />`, `fn()`)
    })

    it('forwards a ternary with a function call alternate', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? 'a' : fn()} />`, `'a' : fn()`)
    })

    it('forwards a ternary with function calls in both branches', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? fa() : fb()} />`, `fa() : fb()`)
    })

    it('forwards a ternary with a function call with arguments', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? fn(x, y) : 'b'} />`, `fn(x, y)`)
    })

    it('forwards a ternary with a method call with arguments', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? obj.method(x, y) : 'b'} />`, `obj.method(x, y)`)
    })
  })

  describe('ternary with member access', () => {
    it('forwards a ternary with member access in the consequent', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? obj.prop : 'b'} />`, `obj.prop`)
    })

    it('forwards a ternary with member access in the alternate', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? 'a' : obj.prop} />`, `'a' : obj.prop`)
    })

    it('forwards a ternary with a deep member access chain', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? a.b.c.d : 'b'} />`, `a.b.c.d`)
    })

    it('forwards a ternary with member access in both branches', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? o.p : o.q} />`, `o.p : o.q`)
    })
  })

  describe('ternary with logical ops', () => {
    it('forwards a logical AND expression', () => {
      expectClassForwarded(`const C = (props) => <div class={cond && 'a'} />`, `cond && 'a'`)
    })

    it('forwards a logical OR expression', () => {
      expectClassForwarded(`const C = (props) => <div class={cond || 'a'} />`, `cond || 'a'`)
    })

    it('forwards a nullish coalescing expression', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ?? 'a'} />`, `cond ?? 'a'`)
    })

    it('forwards a logical expression inside a ternary branch', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? (a && 'x') : 'b'} />`, `a && 'x'`)
    })

    it('forwards a ternary with a logical expression condition', () => {
      expectClassForwarded(`const C = (props) => <div class={a && b ? 'x' : 'y'} />`, `a && b ? 'x' : 'y'`)
    })
  })

  describe('ternary returning null / undefined / empty / boolean / number', () => {
    it('forwards a ternary returning null', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? null : 'b'} />`, `null : 'b'`)
    })

    it('forwards a ternary returning undefined', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? undefined : 'b'} />`, `undefined : 'b'`)
    })

    it('forwards a ternary returning an empty string', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? '' : 'b'} />`, `? '' : 'b'`)
    })

    it('forwards a ternary returning boolean literals', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? true : false} />`, `true : false`)
    })

    it('forwards a ternary returning number literals', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? 1 : 2} />`, `1 : 2`)
    })
  })

  describe('signal call ternary', () => {
    it('forwards a ternary with a signal call consequent', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? count() : 'b'} />`, `count()`)
    })

    it('forwards a ternary with signal calls in both branches', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? sig() : other()} />`, `sig() : other()`)
    })

    it('forwards a ternary with a signal call in the condition', () => {
      expectClassForwarded(`const C = (props) => <div class={count() > 0 ? 'pos' : 'neg'} />`, `count() > 0`)
    })
  })

  describe('comparison ternary', () => {
    it('forwards a ternary with a strict equality condition', () => {
      expectClassForwarded(`const C = (props) => <div class={x === 1 ? 'a' : 'b'} />`, `x === 1`)
    })

    it('forwards a ternary with a greater-than condition', () => {
      expectClassForwarded(`const C = (props) => <div class={x > 0 ? 'pos' : 'neg'} />`, `x > 0`)
    })

    it('forwards a ternary with a less-than condition', () => {
      expectClassForwarded(`const C = (props) => <div class={x < 10 ? 'small' : 'big'} />`, `x < 10`)
    })

    it('forwards a ternary with a strict inequality condition', () => {
      expectClassForwarded(`const C = (props) => <div class={x !== 0 ? 'nz' : 'z'} />`, `x !== 0`)
    })
  })

  describe('typeof ternary', () => {
    it('forwards a ternary with typeof in a branch', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? typeof x : 'b'} />`, `typeof x`)
    })

    it('forwards a ternary with a typeof comparison condition', () => {
      expectClassForwarded(`const C = (props) => <div class={typeof x === 'string' ? 's' : 'o'} />`, `typeof x === 'string'`)
    })
  })

  describe('instanceof ternary', () => {
    it('forwards a ternary with instanceof in a branch', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? (x instanceof Y) : 'b'} />`, `x instanceof Y`)
    })

    it('forwards a ternary with an instanceof condition', () => {
      expectClassForwarded(`const C = (props) => <div class={x instanceof Foo ? 'is' : 'not'} />`, `x instanceof Foo`)
    })
  })

  describe('ternary in arrow body', () => {
    it('forwards a ternary in an arrow expression body', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? 'a' : 'b'} />`, `props => <div`)
    })

    it('forwards a ternary in an arrow block body', () => {
      expectClassForwarded(`const C = (props) => { return <div class={cond ? 'a' : 'b'} /> }`, `return <div`)
    })
  })

  describe('ternary in named function', () => {
    it('forwards a ternary in a function declaration', () => {
      expectClassForwarded(`function C(props) { return <div class={cond ? 'a' : 'b'} /> }`, `function C(props)`)
    })

    it('forwards a ternary in a function expression', () => {
      expectClassForwarded(`const C = function (props) { return <div class={cond ? 'a' : 'b'} /> }`, `function (props)`)
    })

    it('forwards a ternary in an exported function declaration', () => {
      expectClassForwarded(`export function C(props) { return <div class={cond ? 'a' : 'b'} /> }`, `export function C(props)`)
    })
  })

  describe('ternary with array methods', () => {
    it('forwards a ternary with a map call', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? items.map(i => i) : 'b'} />`, `items.map(i => i)`)
    })

    it('forwards a ternary with a filter call', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? items.filter(Boolean) : 'b'} />`, `items.filter(Boolean)`)
    })

    it('forwards a ternary with a join call', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? arr.join(' ') : 'b'} />`, `arr.join(' ')`)
    })

    it('forwards a ternary with a find call', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? arr.find(x => x) : 'b'} />`, `arr.find(x => x)`)
    })
  })

  describe('ternary with new expression', () => {
    it('forwards a ternary with a new expression without args', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? new Foo() : 'b'} />`, `new Foo()`)
    })

    it('forwards a ternary with a new expression with args', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? new Bar(x) : 'b'} />`, `new Bar(x)`)
    })
  })

  describe('ternary with binary expression', () => {
    it('forwards a ternary with an addition expression', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? a + b : 'c'} />`, `a + b`)
    })

    it('forwards a ternary with a subtraction expression', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? a - b : 'c'} />`, `a - b`)
    })

    it('forwards a ternary with a string concatenation expression', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? 'x' + 'y' : 'z'} />`, `'x' + 'y'`)
    })

    it('forwards a ternary with a multiplication expression', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? a * b : 'c'} />`, `a * b`)
    })
  })

  describe('ternary with object', () => {
    it('forwards a ternary with objects in both branches', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? { a: 1 } : { b: 2 }} />`, `a: 1`)
    })

    it('forwards a ternary with an object in the consequent', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? { active: true } : 'b'} />`, `active: true`)
    })

    it('forwards a ternary with a nested object', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? { a: { b: 1 } } : 'b'} />`, `b: 1`)
    })
  })

  describe('ternary with array', () => {
    it('forwards a ternary with an array index access', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? arr[0] : 'b'} />`, `arr[0]`)
    })

    it('forwards a ternary with an array literal', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? [1, 2, 3] : 'b'} />`, `[1, 2, 3]`)
    })

    it('forwards a ternary with an array spread', () => {
      expectClassForwarded(`const C = (props) => <div class={cond ? [...items] : 'b'} />`, `[...items]`)
    })
  })
})

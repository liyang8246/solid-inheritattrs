import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, transform } from './_helpers'

/**
 * Whitespace-insensitive comparison: removes all whitespace so that Babel's
 * formatting (space-after-comma, brace spacing, etc.) never causes a mismatch.
 * Only the token structure matters for verifying that a call expression is
 * preserved verbatim as the first argument to `_mergeClass`.
 */
function squash(s: string): string {
  return s.replace(/\s+/g, '')
}

/**
 * Build an arrow component `(props) => <div class={callExpr} />`, run it through
 * the plugin, and assert the class value is forwarded as
 * `_mergeClass(callExpr, props.class)` with exactly one mergeClass call.
 */
function expectClassCall(callExpr: string): void {
  const out = transform(`const C = (props) => <div class={${callExpr}} />`)
  expect(countMergeClassCalls(out)).toBe(1)
  expect(squash(out)).toContain(squash(`_mergeClass(${callExpr},props.class)`))
}

describe('class forwarding — function-call values', () => {
  describe('no-arg calls', () => {
    it('bare identifier callee with no arguments', () => {
      expectClassCall('fn()')
    })
    it('known utility callee with no arguments', () => {
      expectClassCall('clsx()')
    })
    it('method callee with no arguments', () => {
      expectClassCall('obj.method()')
    })
    it('no-arg call in a function declaration with a block body', () => {
      const out = transform('function Card(props) { return <div class={getClass()} /> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(squash(out)).toContain(squash('_mergeClass(getClass(),props.class)'))
    })
  })

  describe('string args', () => {
    it('single string argument', () => {
      expectClassCall(`clsx('a')`)
    })
    it('two string arguments', () => {
      expectClassCall(`clsx('a', 'b')`)
    })
    it('string argument containing a space', () => {
      expectClassCall(`clsx('foo bar', 'baz')`)
    })
    it('three string arguments', () => {
      expectClassCall(`clsx('a', 'b', 'c')`)
    })
  })

  describe('identifier args', () => {
    it('single identifier argument', () => {
      expectClassCall('clsx(a)')
    })
    it('two identifier arguments', () => {
      expectClassCall('clsx(a, b)')
    })
    it('three identifier arguments', () => {
      expectClassCall('clsx(base, extra, mod)')
    })
    it('four identifier arguments', () => {
      expectClassCall('clsx(a, b, c, d)')
    })
  })

  describe('spread args', () => {
    it('single spread argument', () => {
      expectClassCall('clsx(...rest)')
    })
    it('string followed by spread', () => {
      expectClassCall(`clsx('base', ...rest)`)
    })
    it('spread followed by string', () => {
      expectClassCall(`clsx(...rest, 'extra')`)
    })
    it('spread-only call with a non-clsx callee', () => {
      expectClassCall('fn(...args)')
    })
  })

  describe('object args', () => {
    it('single object argument with boolean value', () => {
      expectClassCall('clsx({ active: true })')
    })
    it('object argument with identifier value', () => {
      expectClassCall('clsx({ active: isActive })')
    })
    it('object argument with multiple keys', () => {
      expectClassCall('clsx({ a: true, b: false })')
    })
    it('string followed by object', () => {
      expectClassCall(`clsx('base', { mod: true })`)
    })
  })

  describe('array args', () => {
    it('array of string literals', () => {
      expectClassCall(`clsx(['a', 'b'])`)
    })
    it('array of identifiers', () => {
      expectClassCall('clsx([base, extra])')
    })
    it('nested array', () => {
      expectClassCall(`clsx(['a', ['b']])`)
    })
    it('string followed by array', () => {
      expectClassCall(`clsx('base', ['mod'])`)
    })
  })

  describe('ternary args', () => {
    it('ternary of string literals inside clsx', () => {
      expectClassCall(`clsx(cond ? 'a' : 'b')`)
    })
    it('ternary with empty string branch', () => {
      expectClassCall(`clsx(cond ? 'on' : '')`)
    })
    it('ternary of identifiers inside clsx', () => {
      expectClassCall('clsx(cond ? a : b)')
    })
    it('ternary of calls as the class value itself', () => {
      expectClassCall('cond ? a() : b()')
    })
  })

  describe('nested calls', () => {
    it('nested call as one argument among strings', () => {
      expectClassCall(`clsx(cx('a'), 'b')`)
    })
    it('single nested call argument', () => {
      expectClassCall(`clsx(cn('a', 'b'))`)
    })
    it('nested no-arg calls', () => {
      expectClassCall('outer(inner())')
    })
    it('triple-nested calls', () => {
      expectClassCall('a(b(c()))')
    })
  })

  describe('method calls', () => {
    it('method call with a string argument', () => {
      expectClassCall(`obj.method('a')`)
    })
    it('method call with identifier arguments', () => {
      expectClassCall('obj.method(a, b)')
    })
    it('method call with a string key argument', () => {
      expectClassCall(`obj.get('class')`)
    })
    it('string split method', () => {
      expectClassCall(`str.split(' ')`)
    })
  })

  describe('member expression chains', () => {
    it('three-level chain with a string argument', () => {
      expectClassCall(`a.b.c('x')`)
    })
    it('namespace member chain call', () => {
      expectClassCall(`mod.util.cls('a', 'b')`)
    })
    it('long member chain with a string argument', () => {
      expectClassCall(`lib.helpers.cn('base')`)
    })
    it('three-level chain with no arguments', () => {
      expectClassCall('a.b.c()')
    })
  })

  describe('template literal args', () => {
    it('plain template literal argument', () => {
      expectClassCall('clsx(`a`)')
    })
    it('template literal with interpolation', () => {
      // eslint-disable-next-line no-template-curly-in-string
      expectClassCall('clsx(`a ${b}`)')
    })
    it('two template literal arguments', () => {
      // eslint-disable-next-line no-template-curly-in-string
      expectClassCall('clsx(`a`, `b ${c}`)')
    })
    it('template literal with multiple interpolations', () => {
      // eslint-disable-next-line no-template-curly-in-string
      expectClassCall('clsx(`a-${b}-c`)')
    })
  })

  describe('arrow function args', () => {
    it('array method chain with arrow callback', () => {
      expectClassCall(`arr.filter(x => x).join(' ')`)
    })
    it('map with arrow callback inside clsx', () => {
      expectClassCall(`clsx(arr.map(x => 'item'))`)
    })
    it('reduce with arrow callback inside clsx', () => {
      expectClassCall(`clsx(arr.reduce((acc, x) => acc + x, ''))`)
    })
    it('arrow function as a direct call argument', () => {
      expectClassCall('fn(x => x.id)')
    })
  })

  describe('signal accessor calls', () => {
    it('bare signal accessor call', () => {
      expectClassCall('signal()')
    })
    it('count signal accessor call', () => {
      expectClassCall('count()')
    })
    it('two signal accessors inside clsx', () => {
      expectClassCall('clsx(active(), disabled())')
    })
    it('string followed by a signal accessor', () => {
      expectClassCall(`clsx('base', open())`)
    })
  })

  describe('multiple calls', () => {
    it('two calls inside a single clsx', () => {
      expectClassCall('clsx(a(), b())')
    })
    it('three calls inside a single clsx', () => {
      expectClassCall('clsx(a(), b(), c())')
    })
    it('multiple nested calls inside clsx', () => {
      expectClassCall(`clsx(cx('a'), cx('b'))`)
    })
    it('each call forwarded across two DOM roots in a ternary', () => {
      const out = transform('const C = (props) => cond ? <div class={a()} /> : <div class={b()} />')
      expect(countMergeClassCalls(out)).toBe(2)
      expect(squash(out)).toContain(squash('_mergeClass(a(),props.class)'))
      expect(squash(out)).toContain(squash('_mergeClass(b(),props.class)'))
    })
  })

  describe('call with member access result', () => {
    it('member access as a clsx argument', () => {
      expectClassCall('clsx(obj.state)')
    })
    it('member access followed by a string', () => {
      expectClassCall(`clsx(obj.state, 'base')`)
    })
    it('two member access arguments', () => {
      expectClassCall('clsx(a.b, c.d)')
    })
    it('two store member access arguments', () => {
      expectClassCall('clsx(store.count, store.visible)')
    })
  })

  describe('call with array method chain', () => {
    it('filter then map chain inside clsx', () => {
      expectClassCall('clsx(arr.filter(x => x).map(y => y))')
    })
    it('filter then join chain as the class value', () => {
      expectClassCall(`arr.filter(x => x).join(' ')`)
    })
    it('sort then join chain inside clsx', () => {
      expectClassCall(`clsx(arr.sort().join(' '))`)
    })
    it('map then filter chain inside clsx', () => {
      expectClassCall('clsx(arr.map(x => x.id).filter(Boolean))')
    })
  })
})

/* eslint-disable no-template-curly-in-string -- assertions intentionally match literal ${...} substrings in transformed code */
import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, transform } from '../_helpers'

// This file exercises `class={...}` when the value is a function call
// expression (clsx, cn, signal accessors, method chains, callbacks, etc.).
// The plugin must wrap the entire call verbatim in
// `_mergeClass(<call>, props.class)` and never skip it — none of these call
// args reference `props.class` directly, so the "already forwarded" guard
// must not trip.
describe('class forwarding with function call expressions', () => {
  describe('basic function calls', () => {
    it('wraps a no-arg call and forwards props.class (getClass())', () => {
      const output = transform(`function Card(props) { return <div class={getClass()}>{props.children}</div> }`)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(output).toContain('props.class')
      expect(output).toMatch(/_mergeClass\(getClass\(\), props\.class\)/)
    })

    it('wraps a no-arg call returning a string and forwards props.class (getString())', () => {
      const output = transform(`function Card(props) { return <div class={getString()}>{props.children}</div> }`)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(output).toContain('props.class')
      expect(output).toMatch(/_mergeClass\(getString\(\), props\.class\)/)
    })

    it('wraps a single-identifier-arg call and forwards props.class (format(name))', () => {
      const output = transform(`function Card(props) { return <div class={format(name)}>{props.children}</div> }`)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(output).toContain('props.class')
      expect(output).toMatch(/_mergeClass\(format\(name\), props\.class\)/)
    })

    it('wraps a two-string-arg clsx call and forwards props.class', () => {
      const output = transform(`function Card(props) { return <div class={clsx('a', 'b')}>{props.children}</div> }`)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(output).toContain('props.class')
      expect(output).toContain('clsx(')
      expect(output).toContain('\'a\'')
      expect(output).toContain('\'b\'')
      expect(output).toMatch(/_mergeClass\(clsx\(/)
    })

    it('wraps a two-identifier-arg cn call and forwards props.class', () => {
      const output = transform(`function Card(props) { return <div class={cn(base, extra)}>{props.children}</div> }`)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(output).toContain('props.class')
      expect(output).toMatch(/_mergeClass\(cn\(base, extra\), props\.class\)/)
    })
  })

  describe('calls with multiple and mixed arguments', () => {
    it('wraps a multi-string-arg call and forwards props.class', () => {
      const output = transform(`function Card(props) { return <div class={concat('a', 'b', 'c')}>{props.children}</div> }`)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(output).toContain('props.class')
      expect(output).toContain('concat(')
      expect(output).toContain('\'c\'')
      expect(output).toMatch(/_mergeClass\(concat\(/)
    })

    it('wraps a call with mixed string/identifier/object args and forwards props.class', () => {
      const output = transform(`function Card(props) { return <div class={clsx('a', cond, { b: true })}>{props.children}</div> }`)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(output).toContain('props.class')
      expect(output).toContain('clsx(')
      expect(output).toContain('\'a\'')
      expect(output).toContain('cond')
      expect(output).toContain('b:')
      expect(output).toMatch(/_mergeClass\(clsx\(/)
    })

    it('wraps a call with identifier args plus a spread and forwards props.class', () => {
      const output = transform(`function Card(props) { return <div class={combine(a, b, ...rest)}>{props.children}</div> }`)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(output).toContain('props.class')
      expect(output).toContain('...rest')
      expect(output).toMatch(/_mergeClass\(combine\(a, b, \.\.\.rest\), props\.class\)/)
    })

    it('wraps a call with string/object/array args and forwards props.class', () => {
      const output = transform(`function Card(props) { return <div class={clsx('a', { b: true }, ['c'])}>{props.children}</div> }`)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(output).toContain('props.class')
      expect(output).toContain('clsx(')
      expect(output).toContain('\'a\'')
      expect(output).toContain('\'c\'')
      expect(output).toMatch(/_mergeClass\(clsx\(/)
    })
  })

  describe('calls with spread arguments', () => {
    it('wraps a call with a single spread arg and forwards props.class', () => {
      const output = transform(`function Card(props) { return <div class={clsx(...classes)}>{props.children}</div> }`)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(output).toContain('props.class')
      expect(output).toContain('...classes')
      expect(output).toMatch(/_mergeClass\(clsx\(\.\.\.classes\), props\.class\)/)
    })

    it('wraps a call with a regular arg followed by spread and forwards props.class', () => {
      const output = transform(`function Card(props) { return <div class={clsx('base', ...rest)}>{props.children}</div> }`)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(output).toContain('props.class')
      expect(output).toContain('\'base\'')
      expect(output).toContain('...rest')
      expect(output).toMatch(/_mergeClass\(clsx\(/)
    })

    it('wraps a call spreading an array and forwards props.class', () => {
      const output = transform(`function Card(props) { return <div class={clsx(...arr)}>{props.children}</div> }`)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(output).toContain('props.class')
      expect(output).toContain('...arr')
      expect(output).toMatch(/_mergeClass\(clsx\(\.\.\.arr\), props\.class\)/)
    })
  })

  describe('calls with object and array arguments', () => {
    it('wraps a call with an object arg and forwards props.class', () => {
      const output = transform(`function Card(props) { return <div class={clsx({ active: true })}>{props.children}</div> }`)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(output).toContain('props.class')
      expect(output).toContain('active')
      expect(output).toMatch(/_mergeClass\(clsx\(/)
    })

    it('wraps a call with an object-spread arg and forwards props.class', () => {
      const output = transform(`function Card(props) { return <div class={clsx({...defaults, extra: true})}>{props.children}</div> }`)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(output).toContain('props.class')
      expect(output).toContain('...defaults')
      expect(output).toContain('extra')
      expect(output).toMatch(/_mergeClass\(clsx\(/)
    })

    it('wraps a call with an array arg and forwards props.class', () => {
      const output = transform(`function Card(props) { return <div class={clsx(['a', 'b'])}>{props.children}</div> }`)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(output).toContain('props.class')
      expect(output).toContain('clsx([')
      expect(output).toContain('\'a\'')
      expect(output).toContain('\'b\'')
      expect(output).toMatch(/_mergeClass\(clsx\(/)
    })
  })

  describe('calls with ternary arguments', () => {
    it('wraps a call with a single ternary arg and forwards props.class', () => {
      const output = transform(`function Card(props) { return <div class={clsx(isActive ? 'on' : 'off')}>{props.children}</div> }`)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(output).toContain('props.class')
      expect(output).toContain('isActive')
      expect(output).toContain('\'on\'')
      expect(output).toContain('\'off\'')
      expect(output).toMatch(/_mergeClass\(clsx\(isActive \? 'on' : 'off'\), props\.class\)/)
    })

    it('wraps a call with a ternary among multiple args and forwards props.class', () => {
      const output = transform(`function Card(props) { return <div class={clsx('a', cond ? 'on' : 'off', 'b')}>{props.children}</div> }`)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(output).toContain('props.class')
      expect(output).toContain('cond')
      expect(output).toContain('\'b\'')
      expect(output).toMatch(/_mergeClass\(clsx\(/)
    })

    it('wraps a call with a nested ternary arg and forwards props.class', () => {
      const output = transform(`function Card(props) { return <div class={clsx(a ? b ? 'x' : 'y' : 'z')}>{props.children}</div> }`)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(output).toContain('props.class')
      expect(output).toContain('\'x\'')
      expect(output).toContain('\'y\'')
      expect(output).toContain('\'z\'')
      expect(output).toMatch(/_mergeClass\(clsx\(/)
    })
  })

  describe('nested function calls', () => {
    it('wraps a nested call (wrapper(inner())) and forwards props.class', () => {
      const output = transform(`function Card(props) { return <div class={wrapper(inner())}>{props.children}</div> }`)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(output).toContain('props.class')
      expect(output).toMatch(/_mergeClass\(wrapper\(inner\(\)\), props\.class\)/)
    })

    it('wraps a 3-level nested call and forwards props.class', () => {
      const output = transform(`function Card(props) { return <div class={outer(inner(deep()))}>{props.children}</div> }`)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(output).toContain('props.class')
      expect(output).toMatch(/_mergeClass\(outer\(inner\(deep\(\)\)\), props\.class\)/)
    })

    it('wraps a call whose arg is itself a call and forwards props.class', () => {
      const output = transform(`function Card(props) { return <div class={clsx(getClass(), 'extra')}>{props.children}</div> }`)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(output).toContain('props.class')
      expect(output).toContain('getClass()')
      expect(output).toContain('\'extra\'')
      expect(output).toMatch(/_mergeClass\(clsx\(getClass\(\), 'extra'\), props\.class\)/)
    })
  })

  describe('calls with member expression chains', () => {
    it('wraps a plain member access (styles.button, not a call) and forwards props.class', () => {
      const output = transform(`function Card(props) { return <div class={styles.button}>{props.children}</div> }`)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(output).toContain('props.class')
      expect(output).toMatch(/_mergeClass\(styles\.button, props\.class\)/)
    })

    it('wraps a method call (obj.method()) and forwards props.class', () => {
      const output = transform(`function Card(props) { return <div class={obj.method()}>{props.children}</div> }`)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(output).toContain('props.class')
      expect(output).toMatch(/_mergeClass\(obj\.method\(\), props\.class\)/)
    })

    it('wraps a namespaced method call (lib.format(name)) and forwards props.class', () => {
      const output = transform(`function Card(props) { return <div class={lib.format(name)}>{props.children}</div> }`)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(output).toContain('props.class')
      expect(output).toMatch(/_mergeClass\(lib\.format\(name\), props\.class\)/)
    })

    it('wraps a method chain call (arr.map(...).join(...)) and forwards props.class', () => {
      const output = transform(`function Card(props) { return <div class={arr.map(x => x).join(' ')}>{props.children}</div> }`)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(output).toContain('props.class')
      expect(output).toContain('arr.map(')
      expect(output).toContain('.join(\' \')')
      expect(output).toContain('x => x')
      expect(output).toMatch(/_mergeClass\(arr\.map\(/)
    })
  })

  describe('calls with template literal arguments', () => {
    it('wraps a call with a plain template literal arg and forwards props.class', () => {
      const output = transform(`function Card(props) { return <div class={tag(\`btn\`)}>{props.children}</div> }`)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(output).toContain('props.class')
      expect(output).toContain('tag(`btn`)')
      expect(output).toMatch(/_mergeClass\(tag\(`btn`\), props\.class\)/)
    })

    it('wraps a call with an interpolated template literal arg and forwards props.class', () => {
      const output = transform(`function Card(props) { return <div class={tag(\`base-\${x}\`)}>{props.children}</div> }`)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(output).toContain('props.class')
      expect(output).toContain('base-')
      expect(output).toContain('${x}')
      expect(output).toMatch(/_mergeClass\(tag\(/)
    })

    it('wraps a call with two template literal args and forwards props.class', () => {
      const output = transform(`function Card(props) { return <div class={tag(\`a\`, \`b\`)}>{props.children}</div> }`)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(output).toContain('props.class')
      expect(output).toContain('tag(`a`')
      expect(output).toContain('`b`')
      expect(output).toMatch(/_mergeClass\(tag\(/)
    })
  })

  describe('calls with arrow function and callback arguments', () => {
    it('wraps a call with an arrow function arg and forwards props.class', () => {
      const output = transform(`function Card(props) { return <div class={apply(() => 'dyn')}>{props.children}</div> }`)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(output).toContain('props.class')
      expect(output).toContain('() => \'dyn\'')
      expect(output).toMatch(/_mergeClass\(apply\(\(\) => 'dyn'\), props\.class\)/)
    })

    it('wraps a call with a callback identifier arg and forwards props.class', () => {
      const output = transform(`function Card(props) { return <div class={compute(cb, v)}>{props.children}</div> }`)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(output).toContain('props.class')
      expect(output).toMatch(/_mergeClass\(compute\(cb, v\), props\.class\)/)
    })

    it('wraps a call with an arrow callback plus extra arg and forwards props.class', () => {
      const output = transform(`function Card(props) { return <div class={compute(() => signal(), extra)}>{props.children}</div> }`)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(output).toContain('props.class')
      expect(output).toContain('() => signal()')
      expect(output).toContain('extra')
      expect(output).toMatch(/_mergeClass\(compute\(/)
    })
  })

  describe('calls with signal accessors', () => {
    it('wraps a Solid signal accessor call and forwards props.class', () => {
      const output = transform(`function Card(props) { return <div class={signal()}>{props.children}</div> }`)
      expect(countMergeClassCalls(output)).toBe(1)
      expect(output).toContain('props.class')
      expect(output).toMatch(/_mergeClass\(signal\(\), props\.class\)/)
    })
  })
})

import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, transform } from './_helpers'

function comp(expr: string): string {
  return `function Btn(props) { return <button class={${expr}}>x</button> }`
}

describe('class member access', () => {
  describe('simple single-level member access', () => {
    it.each([
      'styles.btn',
      'styles.button',
      'css.card',
      'theme.btn',
      'utils.cls',
      'data.style',
      'config.active',
      'state.value',
    ])('forwards %s', (expr) => {
      const out = transform(comp(expr))
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain(`_mergeClass(${expr}, props.class)`)
    })
  })

  describe('chained multi-level member access', () => {
    it.each([
      'theme.colors.primary',
      'theme.colors.secondary',
      'a.b.c',
      'a.b.c.d',
      'ui.theme.color',
      'store.state.theme',
      'obj.a.b',
      'styles.theme.color',
    ])('forwards %s', (expr) => {
      const out = transform(comp(expr))
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain(`_mergeClass(${expr}, props.class)`)
    })
  })

  describe('computed member access with string keys', () => {
    it.each([
      `obj['key']`,
      'obj["key"]',
      `styles['btn']`,
      `map['active']`,
      `data['class']`,
      'styles[dynamicKey]',
      'map[name]',
      `obj[\`\${k}\`]`,
    ])('forwards %s', (expr) => {
      const out = transform(comp(expr))
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain(`_mergeClass(${expr}, props.class)`)
    })
  })

  describe('optional chaining access', () => {
    it.each([
      'obj?.class',
      'cfg?.a?.b',
      'styles?.btn',
      'theme?.color?.primary',
      `obj?.['key']`,
      'data?.value',
      'store?.state?.theme',
      'cfg?.a',
    ])('forwards %s', (expr) => {
      const out = transform(comp(expr))
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain(`_mergeClass(${expr}, props.class)`)
    })
  })

  describe('number index access', () => {
    it.each([
      'arr[0]',
      'arr[1]',
      'styles[0]',
      'list[42]',
      'classes[0]',
      'items[99]',
    ])('forwards %s', (expr) => {
      const out = transform(comp(expr))
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain(`_mergeClass(${expr}, props.class)`)
    })
  })

  describe('array and object property access', () => {
    it.each([
      'arr.length',
      'list.length',
      'str.length',
      'obj.toString',
    ])('forwards %s', (expr) => {
      const out = transform(comp(expr))
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain(`_mergeClass(${expr}, props.class)`)
    })
  })

  describe('call result member access', () => {
    it.each([
      'getStyles().btn',
      'fn().x',
      'getStyle().class',
      'create().result',
      'getClasses()[0]',
      'fn().a.b',
    ])('forwards %s', (expr) => {
      const out = transform(comp(expr))
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain(`_mergeClass(${expr}, props.class)`)
    })
  })

  describe('mixed computed and member access', () => {
    it.each([
      `obj['x'].y`,
      `obj.x['y']`,
      `data['a'].b`,
      `map.key['val']`,
      `obj['a']['b'].c`,
      `styles['btn'].active`,
    ])('forwards %s', (expr) => {
      const out = transform(comp(expr))
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain(`_mergeClass(${expr}, props.class)`)
    })
  })

  describe('this-based member access', () => {
    it.each([
      'this.className',
      'this.class',
      'this.state.theme',
    ])('forwards %s', (expr) => {
      const out = transform(comp(expr))
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain(`_mergeClass(${expr}, props.class)`)
    })
  })

  describe('skip: props.class exact match', () => {
    it('skips props.class in function declaration', () => {
      const out = transform('function Btn(props) { return <button class={props.class}>x</button> }')
      expect(countMergeClassCalls(out)).toBe(0)
      expect(out).toContain('class={props.class}')
    })

    it('skips props.class in arrow function', () => {
      const out = transform('const Btn = (props) => <button class={props.class}>x</button>')
      expect(countMergeClassCalls(out)).toBe(0)
      expect(out).toContain('class={props.class}')
    })

    it('skips p.class with param named p', () => {
      const out = transform('function Btn(p) { return <button class={p.class}>x</button> }')
      expect(countMergeClassCalls(out)).toBe(0)
      expect(out).toContain('class={p.class}')
    })

    it(`skips props.class || 'fallback'`, () => {
      const out = transform(`function Btn(props) { return <button class={props.class || 'fallback'}>x</button> }`)
      expect(countMergeClassCalls(out)).toBe(0)
      expect(out).toContain(`class={props.class || 'fallback'}`)
    })
  })

  describe('non-skip: props edge cases', () => {
    it.each([
      'props?.class',
      `props['class']`,
      'props.other',
    ])('forwards %s', (expr) => {
      const out = transform(comp(expr))
      expect(countMergeClassCalls(out)).toBe(1)
      expect(out).toContain(`_mergeClass(${expr}, props.class)`)
    })
  })
})

import { describe, expect, it } from 'vitest'
import { countMergeStyleCalls, transform } from './_helpers'

const norm = (s: string) => s.replace(/\s+/g, ' ').trim()

function expectStyleWrapped(code: string, expectedInner: string): void {
  const out = transform(code)
  expect(countMergeStyleCalls(out)).toBe(1)
  expect(norm(out)).toContain(`_mergeStyle(${expectedInner}, props.style)`)
}

describe('style CSS properties forwarding', () => {
  describe('single property - string values', () => {
    it('forwards a single string color', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ color: 'red' }}>x</div>`, '{ color: \'red\' }')
    })
    it('forwards a single string width with unit', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ width: '100px' }}>x</div>`, '{ width: \'100px\' }')
    })
    it('forwards a single string background url', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ background: 'url(x.png)' }}>x</div>`, '{ background: \'url(x.png)\' }')
    })
    it('forwards a single camelCase backgroundColor', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ backgroundColor: 'blue' }}>x</div>`, '{ backgroundColor: \'blue\' }')
    })
    it('forwards a single kebab-case font-weight', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ 'font-weight': 'bold' }}>x</div>`, '{ \'font-weight\': \'bold\' }')
    })
    it('forwards a single string display', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ display: 'flex' }}>x</div>`, '{ display: \'flex\' }')
    })
  })

  describe('single property - numeric values', () => {
    it('forwards a single numeric fontSize', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ fontSize: 12 }}>x</div>`, '{ fontSize: 12 }')
    })
    it('forwards a single decimal opacity', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ opacity: 0.5 }}>x</div>`, '{ opacity: 0.5 }')
    })
    it('forwards a single zero padding', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ padding: 0 }}>x</div>`, '{ padding: 0 }')
    })
    it('forwards a single negative marginLeft', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ marginLeft: -10 }}>x</div>`, '{ marginLeft: -10 }')
    })
    it('forwards a single decimal lineHeight', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ lineHeight: 1.5 }}>x</div>`, '{ lineHeight: 1.5 }')
    })
    it('forwards a single numeric zIndex', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ zIndex: 10 }}>x</div>`, '{ zIndex: 10 }')
    })
  })

  describe('multi property', () => {
    it('forwards two properties', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ color: 'red', background: 'blue' }}>x</div>`, '{ color: \'red\', background: \'blue\' }')
    })
    it('forwards three properties', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ color: 'red', fontSize: 12, margin: 0 }}>x</div>`, '{ color: \'red\', fontSize: 12, margin: 0 }')
    })
    it('forwards four properties', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ color: 'red', background: 'blue', fontSize: 14, padding: 8 }}>x</div>`, '{ color: \'red\', background: \'blue\', fontSize: 14, padding: 8 }')
    })
    it('forwards five properties', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ color: 'red', background: 'blue', fontSize: 14, margin: 4, padding: 2 }}>x</div>`, '{ color: \'red\', background: \'blue\', fontSize: 14, margin: 4, padding: 2 }')
    })
    it('forwards six properties', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ color: 'red', background: 'blue', fontSize: 14, margin: 4, padding: 2, border: '1px' }}>x</div>`, '{ color: \'red\', background: \'blue\', fontSize: 14, margin: 4, padding: 2, border: \'1px\' }')
    })
    it('forwards mixed value types', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ color: 'red', fontSize: 12, active: true }}>x</div>`, '{ color: \'red\', fontSize: 12, active: true }')
    })
  })

  describe('spread', () => {
    it('forwards an object with only a spread', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ ...base }}>x</div>`, '{ ...base }')
    })
    it('forwards spread then explicit property', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ ...base, color: 'red' }}>x</div>`, '{ ...base, color: \'red\' }')
    })
    it('forwards explicit property then spread', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ color: 'red', ...base }}>x</div>`, '{ color: \'red\', ...base }')
    })
    it('forwards spread with a later override spread', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ ...base, color: 'red', ...override }}>x</div>`, '{ ...base, color: \'red\', ...override }')
    })
  })

  describe('computed keys', () => {
    it('forwards a computed key with a string value', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ [key]: 'red' }}>x</div>`, '{ [key]: \'red\' }')
    })
    it('forwards a computed key with a numeric value', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ [key]: 12 }}>x</div>`, '{ [key]: 12 }')
    })
    it('forwards a computed key with an identifier value', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ [dynamicKey]: val }}>x</div>`, '{ [dynamicKey]: val }')
    })
    it('forwards a template literal computed key', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ [\`--\${name}\`]: 'red' }}>x</div>`, `{ [\`--\${name}\`]: 'red' }`)
    })
  })

  describe('custom properties (CSS variables)', () => {
    it('forwards a custom property with a string value', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ '--my-var': 'red' }}>x</div>`, '{ \'--my-var\': \'red\' }')
    })
    it('forwards a custom property with a hex value', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ '--brand-color': '#fff' }}>x</div>`, '{ \'--brand-color\': \'#fff\' }')
    })
    it('forwards multiple custom properties', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ '--a': 1, '--b': 2 }}>x</div>`, '{ \'--a\': 1, \'--b\': 2 }')
    })
    it('forwards a custom property with a numeric value', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ '--scale': 1.5 }}>x</div>`, '{ \'--scale\': 1.5 }')
    })
  })

  describe('member access values', () => {
    it('forwards a single-level member access value', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ color: theme.color }}>x</div>`, '{ color: theme.color }')
    })
    it('forwards a member access value on config', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ fontSize: config.size }}>x</div>`, '{ fontSize: config.size }')
    })
    it('forwards a nested member access value', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ color: styles.primary.color }}>x</div>`, '{ color: styles.primary.color }')
    })
    it('forwards a short member access value', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ width: obj.w }}>x</div>`, '{ width: obj.w }')
    })
  })

  describe('function call values', () => {
    it('forwards a function call value', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ color: getColor() }}>x</div>`, '{ color: getColor() }')
    })
    it('forwards a function call returning a size', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ fontSize: getSize() }}>x</div>`, '{ fontSize: getSize() }')
    })
    it('forwards a function call returning a margin', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ margin: getValue() }}>x</div>`, '{ margin: getValue() }')
    })
    it('forwards a method call value', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ color: obj.getColor() }}>x</div>`, '{ color: obj.getColor() }')
    })
  })

  describe('signal accessor values', () => {
    it('forwards a signal accessor value', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ color: sig() }}>x</div>`, '{ color: sig() }')
    })
    it('forwards a signal accessor returning a count', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ fontSize: count() }}>x</div>`, '{ fontSize: count() }')
    })
    it('forwards a signal accessor returning a theme object', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ margin: theme() }}>x</div>`, '{ margin: theme() }')
    })
  })

  describe('ternary values', () => {
    it('forwards a ternary with string branches', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ color: cond ? 'red' : 'blue' }}>x</div>`, '{ color: cond ? \'red\' : \'blue\' }')
    })
    it('forwards a ternary with numeric branches', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ fontSize: cond ? 12 : 14 }}>x</div>`, '{ fontSize: cond ? 12 : 14 }')
    })
    it('forwards a ternary switching display', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ display: cond ? 'block' : 'none' }}>x</div>`, '{ display: cond ? \'block\' : \'none\' }')
    })
    it('forwards a ternary with member access branches', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ color: active ? theme.active : theme.idle }}>x</div>`, '{ color: active ? theme.active : theme.idle }')
    })
  })

  describe('undefined null and boolean values', () => {
    it('forwards an undefined value', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ color: undefined }}>x</div>`, '{ color: undefined }')
    })
    it('forwards a null value', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ margin: null }}>x</div>`, '{ margin: null }')
    })
    it('forwards a boolean true value', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ display: true }}>x</div>`, '{ display: true }')
    })
    it('forwards a boolean false value', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ color: false }}>x</div>`, '{ color: false }')
    })
    it('forwards a null fontSize value', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ fontSize: null }}>x</div>`, '{ fontSize: null }')
    })
  })

  describe('nested objects', () => {
    it('forwards a nested object margin value', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ margin: { top: 1 } }}>x</div>`, '{ margin: { top: 1 } }')
    })
    it('forwards a nested object padding value', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ padding: { top: 2, bottom: 2 } }}>x</div>`, '{ padding: { top: 2, bottom: 2 } }')
    })
    it('forwards a nested object border value', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ border: { width: 1, style: 'solid' } }}>x</div>`, '{ border: { width: 1, style: \'solid\' } }')
    })
  })

  describe('empty object and missing style', () => {
    it('forwards an empty style object', () => {
      expectStyleWrapped(`const C = (props) => <div style={{}}>x</div>`, '{}')
    })
    it('forwards an empty style object alongside another attr', () => {
      expectStyleWrapped(`const C = (props) => <div id="x" style={{}}>x</div>`, '{}')
    })
    it('adds a merge call when style is missing', () => {
      expectStyleWrapped(`const C = (props) => <div>x</div>`, 'null')
    })
  })

  describe('mixed camelCase and kebab-case', () => {
    it('forwards a mix of camelCase and kebab-case keys', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ color: 'red', 'background-color': 'blue' }}>x</div>`, '{ color: \'red\', \'background-color\': \'blue\' }')
    })
    it('forwards a mix of backgroundColor and font-size', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ backgroundColor: 'blue', 'font-size': '12px' }}>x</div>`, '{ backgroundColor: \'blue\', \'font-size\': \'12px\' }')
    })
  })

  describe('vendor prefixed properties', () => {
    it('forwards a Webkit-prefixed property', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ WebkitTransform: 'rotate(90deg)' }}>x</div>`, '{ WebkitTransform: \'rotate(90deg)\' }')
    })
    it('forwards Moz and ms prefixed properties', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ MozAppearance: 'none', msFlex: '1' }}>x</div>`, '{ MozAppearance: \'none\', msFlex: \'1\' }')
    })
  })

  describe('shorthand properties', () => {
    it('forwards a shorthand margin with two values', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ margin: '10px 20px' }}>x</div>`, '{ margin: \'10px 20px\' }')
    })
    it('forwards a shorthand padding with four values', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ padding: '5px 10px 15px 20px' }}>x</div>`, '{ padding: \'5px 10px 15px 20px\' }')
    })
  })

  describe('longhand properties', () => {
    it('forwards longhand margin properties', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ marginTop: 10, marginRight: 20 }}>x</div>`, '{ marginTop: 10, marginRight: 20 }')
    })
    it('forwards longhand border width properties', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ borderTopWidth: 2, borderLeftWidth: 4 }}>x</div>`, '{ borderTopWidth: 2, borderLeftWidth: 4 }')
    })
  })
})

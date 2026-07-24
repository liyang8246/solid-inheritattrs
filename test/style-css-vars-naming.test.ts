import { describe, expect, it } from 'vitest'
import { countMergeStyleCalls, transform } from './_helpers'

// 64 tests covering CSS custom properties (32) and property naming (32).
// The plugin rewrites style={{...}} into style={_mergeStyle({...}, props.style)};
// a missing style attribute becomes style={_mergeStyle(null, props.style)}.
// String-style attributes (style="--x:y") become _mergeStyle("--x:y", props.style).
// Assertions normalize whitespace and check the exact _mergeStyle(base, props.style)
// shape, plus exactly one mergeStyle call. No style object references props.style
// (that would trigger the skip rule).

const norm = (s: string) => s.replace(/\s+/g, ' ').trim()

function expectStyleWrapped(code: string, expectedInner: string): void {
  const out = transform(code)
  expect(countMergeStyleCalls(out)).toBe(1)
  expect(norm(out)).toContain(`_mergeStyle(${expectedInner}, props.style)`)
}

describe('css custom properties and var() forwarding', () => {
  describe('basic custom property values', () => {
    it('forwards --color with a string value', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ '--color': 'red' }}>x</div>`, `{ '--color': 'red' }`)
    })
    it('forwards --color with a hex value', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ '--color': '#fff' }}>x</div>`, `{ '--color': '#fff' }`)
    })
    it('forwards --gap with a px value', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ '--gap': '10px' }}>x</div>`, `{ '--gap': '10px' }`)
    })
    it('forwards --gap with a rem value', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ '--gap': '0.5rem' }}>x</div>`, `{ '--gap': '0.5rem' }`)
    })
    it('forwards --size with a numeric value', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ '--size': 12 }}>x</div>`, `{ '--size': 12 }`)
    })
    it('forwards --size with a decimal value', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ '--size': 1.5 }}>x</div>`, `{ '--size': 1.5 }`)
    })
    it('forwards --size with a zero value', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ '--size': 0 }}>x</div>`, `{ '--size': 0 }`)
    })
  })

  describe('custom property with signal getter values', () => {
    it('forwards --color with an arrow signal getter', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ '--color': () => color() }}>x</div>`, `{ '--color': () => color() }`)
    })
    it('forwards --gap with an arrow signal getter', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ '--gap': () => gap() }}>x</div>`, `{ '--gap': () => gap() }`)
    })
    it('forwards --size with an arrow signal getter', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ '--size': () => size() }}>x</div>`, `{ '--size': () => size() }`)
    })
    it('forwards --size with a direct signal getter call', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ '--size': size() }}>x</div>`, `{ '--size': size() }`)
    })
  })

  describe('custom property with computed names', () => {
    it('forwards a computed name with a string value', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ ['--' + name]: 'red' }}>x</div>`, `{ ['--' + name]: 'red' }`)
    })
    it('forwards a computed name with a numeric value', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ ['--' + name]: 12 }}>x</div>`, `{ ['--' + name]: 12 }`)
    })
    it('forwards a computed name built from a prefix', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ ['--' + prefix]: 'blue' }}>x</div>`, `{ ['--' + prefix]: 'blue' }`)
    })
  })

  describe('custom property with template literal keys', () => {
    it('forwards a template literal key with a string value', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ [\`--\${name}\`]: 'red' }}>x</div>`, `{ [\`--\${name}\`]: 'red' }`)
    })
    it('forwards a compound template literal key', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ [\`--\${prefix}-color\`]: 'blue' }}>x</div>`, `{ [\`--\${prefix}-color\`]: 'blue' }`)
    })
  })

  describe('var() with and without fallback', () => {
    it('forwards a var() without fallback', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ color: 'var(--my-color)' }}>x</div>`, `{ color: 'var(--my-color)' }`)
    })
    it('forwards a var() with a string fallback', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ color: 'var(--a, red)' }}>x</div>`, `{ color: 'var(--a, red)' }`)
    })
    it('forwards a var() with a hex fallback', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ background: 'var(--bg, #fff)' }}>x</div>`, `{ background: 'var(--bg, #fff)' }`)
    })
    it('forwards a nested var() fallback', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ color: 'var(--a, var(--b))' }}>x</div>`, `{ color: 'var(--a, var(--b))' }`)
    })
    it('forwards a deeply nested var() fallback', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ background: 'var(--x, var(--y, #000))' }}>x</div>`, `{ background: 'var(--x, var(--y, #000))' }`)
    })
  })

  describe('custom properties in string style', () => {
    it('forwards a single custom property string style', () => {
      expectStyleWrapped(`const C = (props) => <div style="--color:red">x</div>`, `"--color:red"`)
    })
    it('forwards a custom gap property string style', () => {
      expectStyleWrapped(`const C = (props) => <div style="--gap:10px">x</div>`, `"--gap:10px"`)
    })
    it('forwards multiple custom properties in string style', () => {
      expectStyleWrapped(`const C = (props) => <div style="--color:red;--gap:10px">x</div>`, `"--color:red;--gap:10px"`)
    })
  })

  describe('custom property various value types', () => {
    it('forwards a custom property with a number value', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ '--scale': 2 }}>x</div>`, `{ '--scale': 2 }`)
    })
    it('forwards a custom property with a string value', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ '--font': 'sans-serif' }}>x</div>`, `{ '--font': 'sans-serif' }`)
    })
    it('forwards a custom property with a member access value', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ '--val': theme.val }}>x</div>`, `{ '--val': theme.val }`)
    })
    it('forwards a custom property with a function call value', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ '--val': getVal() }}>x</div>`, `{ '--val': getVal() }`)
    })
    it('forwards a custom property with a ternary value', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ '--val': cond ? 'a' : 'b' }}>x</div>`, `{ '--val': cond ? 'a' : 'b' }`)
    })
    it('forwards a custom property with a null value', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ '--val': null }}>x</div>`, `{ '--val': null }`)
    })
    it('forwards a custom property with a boolean true value', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ '--val': true }}>x</div>`, `{ '--val': true }`)
    })
  })

  describe('multiple custom properties together', () => {
    it('forwards multiple custom properties at once', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ '--color': 'red', '--gap': '10px' }}>x</div>`, `{ '--color': 'red', '--gap': '10px' }`)
    })
  })
})

describe('css property naming forwarding', () => {
  describe('camelCase properties', () => {
    it('forwards fontSize', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ fontSize: '14px' }}>x</div>`, `{ fontSize: '14px' }`)
    })
    it('forwards backgroundColor', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ backgroundColor: 'blue' }}>x</div>`, `{ backgroundColor: 'blue' }`)
    })
    it('forwards marginTop', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ marginTop: 10 }}>x</div>`, `{ marginTop: 10 }`)
    })
    it('forwards paddingLeft', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ paddingLeft: 8 }}>x</div>`, `{ paddingLeft: 8 }`)
    })
    it('forwards borderRadius', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ borderRadius: '4px' }}>x</div>`, `{ borderRadius: '4px' }`)
    })
    it('forwards boxShadow', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ boxShadow: '0 1px 2px black' }}>x</div>`, `{ boxShadow: '0 1px 2px black' }`)
    })
    it('forwards zIndex', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ zIndex: 5 }}>x</div>`, `{ zIndex: 5 }`)
    })
    it('forwards opacity', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ opacity: 0.5 }}>x</div>`, `{ opacity: 0.5 }`)
    })
  })

  describe('kebab-case properties in string keys', () => {
    it('forwards font-size', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ 'font-size': '14px' }}>x</div>`, `{ 'font-size': '14px' }`)
    })
    it('forwards background-color', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ 'background-color': 'blue' }}>x</div>`, `{ 'background-color': 'blue' }`)
    })
    it('forwards margin-top', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ 'margin-top': '10px' }}>x</div>`, `{ 'margin-top': '10px' }`)
    })
    it('forwards border-radius', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ 'border-radius': '4px' }}>x</div>`, `{ 'border-radius': '4px' }`)
    })
  })

  describe('mixed camelCase and kebab-case', () => {
    it('forwards color and background-color together', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ color: 'red', 'background-color': 'blue' }}>x</div>`, `{ color: 'red', 'background-color': 'blue' }`)
    })
    it('forwards backgroundColor and font-size together', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ backgroundColor: 'blue', 'font-size': '12px' }}>x</div>`, `{ backgroundColor: 'blue', 'font-size': '12px' }`)
    })
    it('forwards fontSize and margin-top together', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ fontSize: '14px', 'margin-top': '10px' }}>x</div>`, `{ fontSize: '14px', 'margin-top': '10px' }`)
    })
  })

  describe('vendor prefixed properties', () => {
    it('forwards WebkitTransform', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ WebkitTransform: 'rotate(90deg)' }}>x</div>`, `{ WebkitTransform: 'rotate(90deg)' }`)
    })
    it('forwards msFlex', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ msFlex: '1' }}>x</div>`, `{ msFlex: '1' }`)
    })
    it('forwards -webkit-transform as a string key', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ '-webkit-transform': 'rotate(45deg)' }}>x</div>`, `{ '-webkit-transform': 'rotate(45deg)' }`)
    })
    it('forwards -ms-flex as a string key', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ '-ms-flex': '1' }}>x</div>`, `{ '-ms-flex': '1' }`)
    })
    it('forwards MozAppearance', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ MozAppearance: 'none' }}>x</div>`, `{ MozAppearance: 'none' }`)
    })
  })

  describe('shorthand properties', () => {
    it('forwards padding shorthand', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ padding: 0 }}>x</div>`, `{ padding: 0 }`)
    })
    it('forwards margin shorthand with two values', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ margin: '10px 20px' }}>x</div>`, `{ margin: '10px 20px' }`)
    })
    it('forwards border shorthand', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ border: '1px solid black' }}>x</div>`, `{ border: '1px solid black' }`)
    })
    it('forwards background shorthand with url()', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ background: 'url(x.png)' }}>x</div>`, `{ background: 'url(x.png)' }`)
    })
    it('forwards flex shorthand', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ flex: '1' }}>x</div>`, `{ flex: '1' }`)
    })
    it('forwards background shorthand with var()', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ background: 'var(--bg, #fff)' }}>x</div>`, `{ background: 'var(--bg, #fff)' }`)
    })
  })

  describe('longhand properties', () => {
    it('forwards paddingTop', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ paddingTop: 10 }}>x</div>`, `{ paddingTop: 10 }`)
    })
    it('forwards marginTop', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ marginTop: 10 }}>x</div>`, `{ marginTop: 10 }`)
    })
    it('forwards marginTopLeft', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ marginTopLeft: '5px' }}>x</div>`, `{ marginTopLeft: '5px' }`)
    })
    it('forwards paddingBottom', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ paddingBottom: 8 }}>x</div>`, `{ paddingBottom: 8 }`)
    })
    it('forwards paddingRight', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ paddingRight: 16 }}>x</div>`, `{ paddingRight: 16 }`)
    })
    it('forwards borderTopWidth', () => {
      expectStyleWrapped(`const C = (props) => <div style={{ borderTopWidth: 2 }}>x</div>`, `{ borderTopWidth: 2 }`)
    })
  })
})

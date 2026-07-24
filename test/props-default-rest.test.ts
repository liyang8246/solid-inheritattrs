import { describe, expect, it } from 'vitest'
import {
  countMergeClassCalls,
  countMergeStyleCalls,
  RUNTIME,
  transform,
} from './_helpers'

describe('default props (AssignmentPattern with Identifier left) — forwarded', () => {
  describe('default value types — plain root', () => {
    it('forwards when default is {}', () => {
      const out = transform('const Card = (props = {}) => <div>x</div>')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(countMergeStyleCalls(out)).toBe(1)
      expect(out.includes(RUNTIME)).toBe(true)
    })

    it('forwards when default is null', () => {
      const out = transform('const Card = (props = null) => <div>x</div>')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(countMergeStyleCalls(out)).toBe(1)
      expect(out.includes(RUNTIME)).toBe(true)
    })

    it('forwards when default is undefined', () => {
      const out = transform('const Card = (props = undefined) => <div>x</div>')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(countMergeStyleCalls(out)).toBe(1)
      expect(out.includes(RUNTIME)).toBe(true)
    })

    it('forwards when default is empty string', () => {
      const out = transform('const Card = (props = "") => <div>x</div>')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(countMergeStyleCalls(out)).toBe(1)
      expect(out.includes(RUNTIME)).toBe(true)
    })

    it('forwards when default is empty array', () => {
      const out = transform('const Card = (props = []) => <div>x</div>')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(countMergeStyleCalls(out)).toBe(1)
      expect(out.includes(RUNTIME)).toBe(true)
    })

    it('forwards when default is a call expression createProps()', () => {
      const out = transform('const Card = (props = createProps()) => <div>x</div>')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(countMergeStyleCalls(out)).toBe(1)
      expect(out.includes(RUNTIME)).toBe(true)
    })

    it('forwards when default is a member expression defaults.card', () => {
      const out = transform('const Card = (props = defaults.card) => <div>x</div>')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(countMergeStyleCalls(out)).toBe(1)
      expect(out.includes(RUNTIME)).toBe(true)
    })

    it('forwards when default has a type annotation props: Props = {}', () => {
      const out = transform('const Card = (props: Props = {}) => <div>x</div>')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(countMergeStyleCalls(out)).toBe(1)
      expect(out.includes(RUNTIME)).toBe(true)
    })

    it('forwards when default is numeric 0', () => {
      const out = transform('const Card = (props = 0) => <div>x</div>')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(countMergeStyleCalls(out)).toBe(1)
      expect(out.includes(RUNTIME)).toBe(true)
    })

    it('forwards when default is boolean false', () => {
      const out = transform('const Card = (props = false) => <div>x</div>')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(countMergeStyleCalls(out)).toBe(1)
      expect(out.includes(RUNTIME)).toBe(true)
    })

    it('forwards when default is an object literal with class key', () => {
      const out = transform('const Card = (props = { class: "x" }) => <div>x</div>')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(countMergeStyleCalls(out)).toBe(1)
      expect(out.includes(RUNTIME)).toBe(true)
    })

    it('forwards when default is a new expression new Object()', () => {
      const out = transform('const Card = (props = new Object()) => <div>x</div>')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(countMergeStyleCalls(out)).toBe(1)
      expect(out.includes(RUNTIME)).toBe(true)
    })
  })

  describe('default value types — with existing class', () => {
    it('forwards class (merged) and adds style when default is {}', () => {
      const out = transform('const Card = (props = {}) => <div class="base">x</div>')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(countMergeStyleCalls(out)).toBe(1)
      expect(out.includes(RUNTIME)).toBe(true)
    })

    it('forwards when default is null and class exists', () => {
      const out = transform('const Card = (props = null) => <div class="base">x</div>')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(countMergeStyleCalls(out)).toBe(1)
      expect(out.includes(RUNTIME)).toBe(true)
    })

    it('forwards when default is undefined and class exists', () => {
      const out = transform('const Card = (props = undefined) => <div class="base">x</div>')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(countMergeStyleCalls(out)).toBe(1)
      expect(out.includes(RUNTIME)).toBe(true)
    })

    it('forwards when default is empty array and class exists', () => {
      const out = transform('const Card = (props = []) => <div class="base">x</div>')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(countMergeStyleCalls(out)).toBe(1)
      expect(out.includes(RUNTIME)).toBe(true)
    })

    it('forwards when default is createProps() and class exists', () => {
      const out = transform('const Card = (props = createProps()) => <div class="base">x</div>')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(countMergeStyleCalls(out)).toBe(1)
      expect(out.includes(RUNTIME)).toBe(true)
    })

    it('forwards when default is defaults.card and class exists', () => {
      const out = transform('const Card = (props = defaults.card) => <div class="base">x</div>')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(countMergeStyleCalls(out)).toBe(1)
      expect(out.includes(RUNTIME)).toBe(true)
    })
  })

  describe('non-standard param names with defaults', () => {
    it('forwards when param named data has default {}', () => {
      const out = transform('const Card = (data = {}) => <div>x</div>')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(countMergeStyleCalls(out)).toBe(1)
      expect(out.includes('data.class')).toBe(true)
      expect(out.includes(RUNTIME)).toBe(true)
    })

    it('forwards when param named config has default {}', () => {
      const out = transform('const Card = (config = {}) => <div>x</div>')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(countMergeStyleCalls(out)).toBe(1)
      expect(out.includes('config.class')).toBe(true)
      expect(out.includes(RUNTIME)).toBe(true)
    })

    it('forwards when param named rest has default {}', () => {
      const out = transform('const Card = (rest = {}) => <div>x</div>')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(countMergeStyleCalls(out)).toBe(1)
      expect(out.includes('rest.class')).toBe(true)
      expect(out.includes(RUNTIME)).toBe(true)
    })

    it('forwards when param named attrs has default {}', () => {
      const out = transform('const Card = (attrs = {}) => <div>x</div>')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(countMergeStyleCalls(out)).toBe(1)
      expect(out.includes('attrs.class')).toBe(true)
      expect(out.includes(RUNTIME)).toBe(true)
    })

    it('forwards when param named input has default {}', () => {
      const out = transform('const Card = (input = {}) => <div>x</div>')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(countMergeStyleCalls(out)).toBe(1)
      expect(out.includes('input.class')).toBe(true)
      expect(out.includes(RUNTIME)).toBe(true)
    })

    it('forwards when param named options has default {}', () => {
      const out = transform('const Card = (options = {}) => <div>x</div>')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(countMergeStyleCalls(out)).toBe(1)
      expect(out.includes('options.class')).toBe(true)
      expect(out.includes(RUNTIME)).toBe(true)
    })
  })

  describe('function forms with default', () => {
    it('forwards arrow function with default props = {}', () => {
      const out = transform('const Card = (props = {}) => <div>x</div>')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(countMergeStyleCalls(out)).toBe(1)
      expect(out.includes(RUNTIME)).toBe(true)
    })

    it('forwards named function declaration with default', () => {
      const out = transform('function Card(props = {}) { return <div>x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(countMergeStyleCalls(out)).toBe(1)
      expect(out.includes(RUNTIME)).toBe(true)
    })

    it('forwards exported const arrow with default', () => {
      const out = transform('export const Card = (props = {}) => <div>x</div>')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(countMergeStyleCalls(out)).toBe(1)
      expect(out.includes(RUNTIME)).toBe(true)
    })

    it('forwards exported function declaration with default', () => {
      const out = transform('export function Card(props = {}) { return <div>x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(countMergeStyleCalls(out)).toBe(1)
      expect(out.includes(RUNTIME)).toBe(true)
    })

    it('forwards arrow with default and both class and style existing', () => {
      const out = transform('const Card = (props = {}) => <div class="base" style="color:red">x</div>')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(countMergeStyleCalls(out)).toBe(1)
      expect(out.includes(RUNTIME)).toBe(true)
    })

    it('forwards named function with default and both class and style existing', () => {
      const out = transform('function Card(props = {}) { return <div class="base" style="color:red">x</div> }')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(countMergeStyleCalls(out)).toBe(1)
      expect(out.includes(RUNTIME)).toBe(true)
    })
  })

  describe('edge cases with defaults', () => {
    it('forwards both branches of a ternary return when default is {}', () => {
      const out = transform('const Card = (props = {}) => cond ? <div>a</div> : <span>b</span>')
      expect(countMergeClassCalls(out)).toBe(2)
      expect(countMergeStyleCalls(out)).toBe(2)
      expect(out.includes(RUNTIME)).toBe(true)
    })

    it('forwards right side of a logical return when default is {}', () => {
      const out = transform('const Card = (props = {}) => cond && <div>a</div>')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(countMergeStyleCalls(out)).toBe(1)
      expect(out.includes(RUNTIME)).toBe(true)
    })
  })
})

describe('objectPattern defaults — skipped', () => {
  it('skips when destructuring with renamed default { class: cls = "x" }', () => {
    const out = transform('const Card = ({ class: cls = "x" }) => <div>x</div>')
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countMergeStyleCalls(out)).toBe(0)
    expect(out.includes(RUNTIME)).toBe(false)
  })

  it('skips when destructuring with shorthand default { className = "x" }', () => {
    const out = transform('const Card = ({ className = "x" }) => <div>x</div>')
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countMergeStyleCalls(out)).toBe(0)
    expect(out.includes(RUNTIME)).toBe(false)
  })

  it('skips when destructuring style with renamed default { style: st = "x" }', () => {
    const out = transform('const Card = ({ style: st = "x" }) => <div>x</div>')
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countMergeStyleCalls(out)).toBe(0)
    expect(out.includes(RUNTIME)).toBe(false)
  })

  it('skips when destructuring style with shorthand default { style = "x" }', () => {
    const out = transform('const Card = ({ style = "x" }) => <div>x</div>')
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countMergeStyleCalls(out)).toBe(0)
    expect(out.includes(RUNTIME)).toBe(false)
  })

  it('skips when destructuring both class and style with defaults', () => {
    const out = transform('const Card = ({ class: cls = "x", style: st = "y" }) => <div>x</div>')
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countMergeStyleCalls(out)).toBe(0)
    expect(out.includes(RUNTIME)).toBe(false)
  })

  it('skips when default is a call expression getDefault()', () => {
    const out = transform('const Card = ({ class: cls = getDefault() }) => <div>x</div>')
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countMergeStyleCalls(out)).toBe(0)
    expect(out.includes(RUNTIME)).toBe(false)
  })

  it('skips when destructuring default and class attr already present', () => {
    const out = transform('const Card = ({ class: cls = "x" }) => <div class="base">x</div>')
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countMergeStyleCalls(out)).toBe(0)
    expect(out.includes(RUNTIME)).toBe(false)
  })

  it('skips arrow function with destructured default', () => {
    const out = transform('const Card = ({ class: cls = "x" }) => <div>x</div>')
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countMergeStyleCalls(out)).toBe(0)
    expect(out.includes(RUNTIME)).toBe(false)
  })

  it('skips named function declaration with destructured default', () => {
    const out = transform('function Card({ class: cls = "x" }) { return <div>x</div> }')
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countMergeStyleCalls(out)).toBe(0)
    expect(out.includes(RUNTIME)).toBe(false)
  })

  it('skips exported const with destructured default', () => {
    const out = transform('export const Card = ({ class: cls = "x" }) => <div>x</div>')
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countMergeStyleCalls(out)).toBe(0)
    expect(out.includes(RUNTIME)).toBe(false)
  })

  it('does not throw for DOM root with destructured default', () => {
    const out = transform('const Card = ({ class: cls = "x" }) => <div>x</div>')
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countMergeStyleCalls(out)).toBe(0)
    expect(out.includes(RUNTIME)).toBe(false)
  })

  it('skips when destructuring both className and style shorthand defaults', () => {
    const out = transform('const Card = ({ className = "x", style = "y" }) => <div>x</div>')
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countMergeStyleCalls(out)).toBe(0)
    expect(out.includes(RUNTIME)).toBe(false)
  })

  it('skips both branches of a ternary with destructured default', () => {
    const out = transform('const Card = ({ class: cls = "x" }) => cond ? <div>a</div> : <span>b</span>')
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countMergeStyleCalls(out)).toBe(0)
    expect(out.includes(RUNTIME)).toBe(false)
  })

  it('skips when destructured default and class and style attrs already present', () => {
    const out = transform('const Card = ({ class: cls = "x" }) => <div class="base" style="color:red">x</div>')
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countMergeStyleCalls(out)).toBe(0)
    expect(out.includes(RUNTIME)).toBe(false)
  })

  it('skips rest pattern { ...rest }', () => {
    const out = transform('const Card = ({ ...rest }) => <div>x</div>')
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countMergeStyleCalls(out)).toBe(0)
    expect(out.includes(RUNTIME)).toBe(false)
  })

  it('skips plain destructuring without defaults { className, style }', () => {
    const out = transform('const Card = ({ className, style }) => <div>x</div>')
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countMergeStyleCalls(out)).toBe(0)
    expect(out.includes(RUNTIME)).toBe(false)
  })
})

describe('spread attributes on root element', () => {
  describe('with spread — skipped', () => {
    it('skips when root has {...props}', () => {
      const out = transform('const Card = (props) => <div {...props}>x</div>')
      expect(countMergeClassCalls(out)).toBe(0)
      expect(countMergeStyleCalls(out)).toBe(0)
      expect(out.includes(RUNTIME)).toBe(false)
    })

    it('skips when root has {...rest}', () => {
      const out = transform('const Card = (props) => <div {...rest}>x</div>')
      expect(countMergeClassCalls(out)).toBe(0)
      expect(countMergeStyleCalls(out)).toBe(0)
      expect(out.includes(RUNTIME)).toBe(false)
    })

    it('skips when root has class attr before spread', () => {
      const out = transform('const Card = (props) => <div class="x" {...props}>x</div>')
      expect(countMergeClassCalls(out)).toBe(0)
      expect(countMergeStyleCalls(out)).toBe(0)
      expect(out.includes(RUNTIME)).toBe(false)
    })

    it('skips when root has spread before class attr', () => {
      const out = transform('const Card = (props) => <div {...props} class="x">x</div>')
      expect(countMergeClassCalls(out)).toBe(0)
      expect(countMergeStyleCalls(out)).toBe(0)
      expect(out.includes(RUNTIME)).toBe(false)
    })

    it('skips when root has multiple spreads', () => {
      const out = transform('const Card = (props) => <div {...a} {...b}>x</div>')
      expect(countMergeClassCalls(out)).toBe(0)
      expect(countMergeStyleCalls(out)).toBe(0)
      expect(out.includes(RUNTIME)).toBe(false)
    })

    it('skips when root spreads mergeProps result', () => {
      const out = transform('const Card = (props) => <div {...mergeProps(props, defaults)}>x</div>')
      expect(countMergeClassCalls(out)).toBe(0)
      expect(countMergeStyleCalls(out)).toBe(0)
      expect(out.includes(RUNTIME)).toBe(false)
    })

    it('skips when root spreads splitProps result', () => {
      const out = transform('const Card = (props) => <div {...splitProps(props, ["class"])[0]}>x</div>')
      expect(countMergeClassCalls(out)).toBe(0)
      expect(countMergeStyleCalls(out)).toBe(0)
      expect(out.includes(RUNTIME)).toBe(false)
    })

    it('skips when root spreads only props.style', () => {
      const out = transform('const Card = (props) => <div {...props.style}>x</div>')
      expect(countMergeClassCalls(out)).toBe(0)
      expect(countMergeStyleCalls(out)).toBe(0)
      expect(out.includes(RUNTIME)).toBe(false)
    })

    it('skips when root spreads only props.class', () => {
      const out = transform('const Card = (props) => <div {...props.class}>x</div>')
      expect(countMergeClassCalls(out)).toBe(0)
      expect(countMergeStyleCalls(out)).toBe(0)
      expect(out.includes(RUNTIME)).toBe(false)
    })

    it('skips when a span root has {...props}', () => {
      const out = transform('const Card = (props) => <span {...props}>x</span>')
      expect(countMergeClassCalls(out)).toBe(0)
      expect(countMergeStyleCalls(out)).toBe(0)
      expect(out.includes(RUNTIME)).toBe(false)
    })

    it('skips when root has style attr before spread', () => {
      const out = transform('const Card = (props) => <div style="color:red" {...props}>x</div>')
      expect(countMergeClassCalls(out)).toBe(0)
      expect(countMergeStyleCalls(out)).toBe(0)
      expect(out.includes(RUNTIME)).toBe(false)
    })

    it('skips when spread is a conditional expression', () => {
      const out = transform('const Card = (props) => <div {...(cond ? props : {})}>x</div>')
      expect(countMergeClassCalls(out)).toBe(0)
      expect(countMergeStyleCalls(out)).toBe(0)
      expect(out.includes(RUNTIME)).toBe(false)
    })

    it('skips when root has two spreads props and rest', () => {
      const out = transform('const Card = (props) => <div {...props} {...rest}>x</div>')
      expect(countMergeClassCalls(out)).toBe(0)
      expect(countMergeStyleCalls(out)).toBe(0)
      expect(out.includes(RUNTIME)).toBe(false)
    })
  })

  describe('without spread — forwarded', () => {
    it('forwards class and style on a plain div with no spread', () => {
      const out = transform('const Card = (props) => <div>x</div>')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(countMergeStyleCalls(out)).toBe(1)
      expect(out.includes(RUNTIME)).toBe(true)
    })

    it('forwards class and style on a div with class attr and no spread', () => {
      const out = transform('const Card = (props) => <div class="x">x</div>')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(countMergeStyleCalls(out)).toBe(1)
      expect(out.includes(RUNTIME)).toBe(true)
    })

    it('forwards class and style on a span with no spread', () => {
      const out = transform('const Card = (props) => <span>x</span>')
      expect(countMergeClassCalls(out)).toBe(1)
      expect(countMergeStyleCalls(out)).toBe(1)
      expect(out.includes(RUNTIME)).toBe(true)
    })
  })
})

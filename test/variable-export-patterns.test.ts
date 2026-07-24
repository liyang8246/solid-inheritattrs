import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, hasWarnCall, RUNTIME, transform } from './_helpers'

function assertForwarded(code: string): string {
  const output = transform(code)
  expect(countMergeClassCalls(output)).toBe(1)
  expect(countMergeStyleCalls(output)).toBe(1)
  expect(output).toContain(RUNTIME)
  return output
}

function assertForwardedTwice(code: string): string {
  const output = transform(code)
  expect(countMergeClassCalls(output)).toBe(2)
  expect(countMergeStyleCalls(output)).toBe(2)
  expect(output).toContain(RUNTIME)
  return output
}

function assertSkipped(code: string): string {
  const output = transform(code)
  expect(countMergeClassCalls(output)).toBe(0)
  expect(countMergeStyleCalls(output)).toBe(0)
  expect(output).not.toContain(RUNTIME)
  return output
}

describe('variable-declared arrow functions (const)', () => {
  it('forwards class and style on const arrow returning div', () => {
    assertForwarded('const Card = (props) => <div>hi</div>')
  })

  it('forwards class and style on const arrow returning span', () => {
    assertForwarded('const Card = (props) => <span>hi</span>')
  })

  it('forwards class and style on const arrow returning button', () => {
    assertForwarded('const Card = (props) => <button>hi</button>')
  })

  it('wraps existing class literal on const arrow', () => {
    const output = assertForwarded('const Card = (props) => <div class="base">hi</div>')
    expect(output).toContain('_mergeClass("base", props.class)')
  })

  it('wraps existing style literal on const arrow', () => {
    const output = assertForwarded('const Card = (props) => <div style="color:red">hi</div>')
    expect(output).toContain('_mergeStyle("color:red", props.style)')
  })

  it('wraps both existing class and style on const arrow', () => {
    const output = assertForwarded('const Card = (props) => <div class="base" style="color:red">hi</div>')
    expect(output).toContain('_mergeClass("base", props.class)')
    expect(output).toContain('_mergeStyle("color:red", props.style)')
  })

  it('forwards on const arrow with empty children', () => {
    assertForwarded('const Card = (props) => <div></div>')
  })

  it('forwards on const arrow with children expression', () => {
    assertForwarded('const Card = (props) => <div>{props.children}</div>')
  })

  it('skips class but transforms style when class already forwarded', () => {
    const output = transform('const Card = (props) => <div class={props.class}>hi</div>')
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('skips both when class and style already forwarded', () => {
    assertSkipped('const Card = (props) => <div class={props.class} style={props.style}>hi</div>')
  })

  it('skips element with spread attribute', () => {
    assertSkipped('const Card = (props) => <div {...props}>hi</div>')
  })
})

describe('function expressions assigned to const', () => {
  it('transforms anonymous function expression', () => {
    assertForwarded('const Card = function(props) { return <div>hi</div> }')
  })

  it('transforms named function expression', () => {
    assertForwarded('const Card = function Card(props) { return <div>hi</div> }')
  })

  it('wraps existing class in anonymous function expression', () => {
    const output = assertForwarded('const Card = function(props) { return <div class="base">hi</div> }')
    expect(output).toContain('_mergeClass("base", props.class)')
  })

  it('transforms named function expression returning span', () => {
    assertForwarded('const Card = function Card(props) { return <span>hi</span> }')
  })
})

describe('let and var declarations', () => {
  it('transforms let arrow', () => {
    assertForwarded('let Card = (props) => <div>hi</div>')
  })

  it('transforms var arrow', () => {
    assertForwarded('var Card = (props) => <div>hi</div>')
  })

  it('transforms let function expression', () => {
    assertForwarded('let Card = function(props) { return <div>hi</div> }')
  })

  it('transforms var named function expression', () => {
    assertForwarded('var Card = function Card(props) { return <div>hi</div> }')
  })
})

describe('type annotations on variable declarations', () => {
  it('transforms const with Component type annotation', () => {
    assertForwarded('const Card: Component = (props) => <div>hi</div>')
  })

  it('transforms const with Component<{title}> generic type', () => {
    assertForwarded('const Card: Component<{ title: string }> = (props) => <div>hi</div>')
  })

  it('transforms const with function type annotation', () => {
    assertForwarded('const Card: (props: { title: string }) => JSX.Element = (props) => <div>hi</div>')
  })

  it('transforms typed function expression', () => {
    assertForwarded('const Card: Component = function(props) { return <div>hi</div> }')
  })
})

describe('generic arrow functions', () => {
  it('transforms generic arrow with <T,>', () => {
    assertForwarded('const Card = <T,>(props) => <div>hi</div>')
  })

  it('transforms generic arrow with extends constraint', () => {
    assertForwarded('const Card = <T extends object>(props) => <div>hi</div>')
  })
})

describe('default parameters', () => {
  it('transforms arrow with default param empty object', () => {
    assertForwarded('const Card = (props = {}) => <div>hi</div>')
  })

  it('transforms arrow with default param value', () => {
    assertForwarded('const Card = (props = { title: "x" }) => <div>hi</div>')
  })

  it('transforms function expression with default param', () => {
    assertForwarded('const Card = function(props = {}) { return <div>hi</div> }')
  })
})

describe('destructured and rest params (skipped)', () => {
  it('skips destructured props {title}', () => {
    assertSkipped('const Card = ({ title }) => <div>hi</div>')
  })

  it('skips destructured props {class: cls}', () => {
    assertSkipped('const Card = ({ class: cls }) => <div>hi</div>')
  })

  it('skips destructured props {style}', () => {
    assertSkipped('const Card = ({ style }) => <div>hi</div>')
  })

  it('skips rest props {...rest}', () => {
    assertSkipped('const Card = ({ ...rest }) => <div>hi</div>')
  })
})

describe('non-DOM root warn injection (variable-declared)', () => {
  it('injects warn on const arrow returning component <Card>', () => {
    const output = transform('const Card = (props) => <Card>hi</Card>')
    expect(hasWarnCall(output)).toBe(true)
    expect(output).toMatch(/"Card"/)
    expect(output).toMatch(/"Card"/)
  })

  it('injects warn on const arrow returning <Show>', () => {
    const output = transform('const Card = (props) => <Show>hi</Show>')
    expect(hasWarnCall(output)).toBe(true)
    expect(output).toMatch(/"Card"/)
    expect(output).toMatch(/"Show"/)
  })

  it('injects warn on const arrow returning fragment', () => {
    const output = transform('const Card = (props) => <>hi</>')
    expect(hasWarnCall(output)).toBe(true)
    expect(output).toMatch(/"Fragment"/)
  })

  it('injects warn on const function expression returning <Show>', () => {
    const output = transform('const Card = function(props) { return <Show>hi</Show> }')
    expect(hasWarnCall(output)).toBe(true)
    expect(output).toMatch(/"Card"/)
    expect(output).toMatch(/"Show"/)
  })

  it('injects warn on const function expression returning fragment', () => {
    const output = transform('const Card = function(props) { return <>hi</> }')
    expect(hasWarnCall(output)).toBe(true)
    expect(output).toMatch(/"Fragment"/)
  })
})

describe('export function declarations', () => {
  it('transforms export default function Card', () => {
    assertForwarded('export default function Card(props) { return <div>hi</div> }')
  })

  it('transforms export default anonymous function', () => {
    assertForwarded('export default function(props) { return <div>hi</div> }')
  })

  it('transforms export function Card', () => {
    assertForwarded('export function Card(props) { return <div>hi</div> }')
  })

  it('wraps existing class in export function Card', () => {
    const output = assertForwarded('export function Card(props) { return <div class="base">hi</div> }')
    expect(output).toContain('_mergeClass("base", props.class)')
  })
})

describe('export const/let/var', () => {
  it('transforms export const arrow', () => {
    assertForwarded('export const Card = (props) => <div>hi</div>')
  })

  it('transforms export const anonymous function expression', () => {
    assertForwarded('export const Card = function(props) { return <div>hi</div> }')
  })

  it('transforms export const named function expression', () => {
    assertForwarded('export const Card = function Card(props) { return <div>hi</div> }')
  })

  it('transforms export let arrow', () => {
    assertForwarded('export let Card = (props) => <div>hi</div>')
  })

  it('transforms export var arrow', () => {
    assertForwarded('export var Card = (props) => <div>hi</div>')
  })
})

describe('default export arrows', () => {
  it('transforms export default arrow with expression body', () => {
    assertForwarded('export default (props) => <div>hi</div>')
  })

  it('transforms export default arrow with block body', () => {
    assertForwarded('export default (props) => { return <div>hi</div> }')
  })

  it('wraps existing class in export default arrow', () => {
    const output = assertForwarded('export default (props) => <div class="base">hi</div>')
    expect(output).toContain('_mergeClass("base", props.class)')
  })

  it('transforms export default arrow with default param', () => {
    assertForwarded('export default (props = {}) => <div>hi</div>')
  })
})

describe('separate export statements (const then export)', () => {
  it('transforms const then export default Card', () => {
    assertForwarded('const Card = (props) => <div>hi</div>; export default Card')
  })

  it('transforms const then export {Card}', () => {
    assertForwarded('const Card = (props) => <div>hi</div>; export { Card }')
  })

  it('transforms const then export {Card as default}', () => {
    assertForwarded('const Card = (props) => <div>hi</div>; export { Card as default }')
  })

  it('transforms const then export {Card as Alias}', () => {
    assertForwarded('const Card = (props) => <div>hi</div>; export { Card as Alias }')
  })
})

describe('re-export patterns (no body, no transform)', () => {
  it('does not transform re-export {Card as Alias} from module', () => {
    assertSkipped('export { Card as Alias } from "./mod"')
  })

  it('does not transform re-export * from module', () => {
    assertSkipped('export * from "./mod"')
  })

  it('does not transform re-export * as Card from module', () => {
    assertSkipped('export * as Card from "./mod"')
  })

  it('does not transform re-export {default as Card} from module', () => {
    assertSkipped('export { default as Card } from "./mod"')
  })

  it('does not transform const non-function with export default', () => {
    assertSkipped('const Card = 42; export default Card')
  })
})

describe('multiple exports', () => {
  it('transforms two export const components with single runtime import', () => {
    assertForwardedTwice('export const A = (props) => <div>a</div>; export const B = (props) => <div>b</div>')
  })

  it('transforms two const components with single export {A, B}', () => {
    assertForwardedTwice('const A = (props) => <div>a</div>; const B = (props) => <div>b</div>; export { A, B }')
  })

  it('transforms default function and export const together', () => {
    assertForwardedTwice('export default function A(props) { return <div>a</div> }; export const B = (props) => <div>b</div>')
  })
})

describe('export non-DOM and fragment warn injection', () => {
  it('injects warn on export const returning <Show>', () => {
    const output = transform('export const Card = (props) => <Show>hi</Show>')
    expect(hasWarnCall(output)).toBe(true)
    expect(output).toMatch(/"Card"/)
    expect(output).toMatch(/"Show"/)
  })

  it('injects warn on export default arrow returning fragment', () => {
    const output = transform('export default (props) => <>hi</>')
    expect(hasWarnCall(output)).toBe(true)
    expect(output).toMatch(/"Fragment"/)
  })
})

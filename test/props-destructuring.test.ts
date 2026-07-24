import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, RUNTIME, transform } from './_helpers'

function assertSkipped(code: string) {
  const output = transform(code)
  expect(countMergeClassCalls(output)).toBe(0)
  expect(countMergeStyleCalls(output)).toBe(0)
  expect(output).not.toContain(RUNTIME)
}

function assertForwarded(code: string) {
  const output = transform(code)
  expect(countMergeClassCalls(output)).toBeGreaterThanOrEqual(1)
  expect(countMergeStyleCalls(output)).toBeGreaterThanOrEqual(1)
  expect(output).toContain(RUNTIME)
}

describe('objectPattern first param — skipped (no forwarding, no import)', () => {
  it('skips function Card({children})', () => {
    assertSkipped('function Card({children}) { return <div /> }')
  })

  it('skips function Card({class: cls}) (renamed)', () => {
    assertSkipped('function Card({class: cls}) { return <div /> }')
  })

  it('skips function Card({style})', () => {
    assertSkipped('function Card({style}) { return <div /> }')
  })

  it('skips function Card({...rest}) (rest element)', () => {
    assertSkipped('function Card({...rest}) { return <div /> }')
  })

  it('skips function Card({class: cls = "default"}) (renamed with default)', () => {
    assertSkipped('function Card({class: cls = "default"}) { return <div /> }')
  })

  it('skips function Card({a, b}) (multiple bindings)', () => {
    assertSkipped('function Card({a, b}) { return <div /> }')
  })

  it('skips function Card({class: c, style: s}) (both renamed)', () => {
    assertSkipped('function Card({class: c, style: s}) { return <div /> }')
  })

  it('skips function Card({size = "x"}) (shorthand default)', () => {
    assertSkipped('function Card({size = "x"}) { return <div /> }')
  })

  it('skips function Card({style = {}}) (object default)', () => {
    assertSkipped('function Card({style = {}}) { return <div /> }')
  })

  it('skips function Card({children, class: c, style: s}) (mixed bindings)', () => {
    assertSkipped('function Card({children, class: c, style: s}) { return <div /> }')
  })

  it('skips const Card = ({children}) => <div /> (arrow expr body)', () => {
    assertSkipped('const Card = ({children}) => <div />')
  })

  it('skips const Card = ({class: cls}) => <div /> (arrow renamed)', () => {
    assertSkipped('const Card = ({class: cls}) => <div />')
  })

  it('skips const Card = ({style}) => <div /> (arrow style)', () => {
    assertSkipped('const Card = ({style}) => <div />')
  })

  it('skips const Card = ({...rest}) => <div /> (arrow rest)', () => {
    assertSkipped('const Card = ({...rest}) => <div />')
  })

  it('skips const Card = ({class: cls = "default"}) => <div /> (arrow default)', () => {
    assertSkipped('const Card = ({class: cls = "default"}) => <div />')
  })

  it('skips const Card = ({children}) => { return <div /> } (arrow block)', () => {
    assertSkipped('const Card = ({children}) => { return <div /> }')
  })

  it('skips export function Card({children}) (named export)', () => {
    assertSkipped('export function Card({children}) { return <div /> }')
  })

  it('skips export default function Card({children}) (default export)', () => {
    assertSkipped('export default function Card({children}) { return <div /> }')
  })
})

describe('arrayPattern / RestElement first param — skipped', () => {
  it('skips function Card([]) (empty array pattern)', () => {
    assertSkipped('function Card([]) { return <div /> }')
  })

  it('skips function Card([a]) (array destructuring)', () => {
    assertSkipped('function Card([a]) { return <div /> }')
  })

  it('skips function Card([first, second]) (array destructuring)', () => {
    assertSkipped('function Card([first, second]) { return <div /> }')
  })

  it('skips function Card([, second]) (array hole)', () => {
    assertSkipped('function Card([, second]) { return <div /> }')
  })

  it('skips function Card(...args) (rest element)', () => {
    assertSkipped('function Card(...args) { return <div /> }')
  })

  it('skips const Card = ([...rest]) => <div /> (arrow array rest)', () => {
    assertSkipped('const Card = ([...rest]) => <div />')
  })

  it('skips const Card = (...args) => <div /> (arrow rest)', () => {
    assertSkipped('const Card = (...args) => <div />')
  })

  it('skips export function Card([a, b]) (exported array destructuring)', () => {
    assertSkipped('export function Card([a, b]) { return <div /> }')
  })
})

describe('assignmentPattern with non-Identifier left — skipped', () => {
  it('skips function Card({a} = {}) (ObjectPattern left with default)', () => {
    assertSkipped('function Card({a} = {}) { return <div /> }')
  })

  it('skips function Card({class: c} = {}) (renamed ObjectPattern with default)', () => {
    assertSkipped('function Card({class: c} = {}) { return <div /> }')
  })

  it('skips function Card({style} = {}) (ObjectPattern left with default)', () => {
    assertSkipped('function Card({style} = {}) { return <div /> }')
  })

  it('skips function Card({...rest} = {}) (rest with default)', () => {
    assertSkipped('function Card({...rest} = {}) { return <div /> }')
  })

  it('skips function Card([a] = []) (ArrayPattern left with default)', () => {
    assertSkipped('function Card([a] = []) { return <div /> }')
  })

  it('skips function Card([a, b] = [1, 2]) (ArrayPattern left with default)', () => {
    assertSkipped('function Card([a, b] = [1, 2]) { return <div /> }')
  })

  it('skips const Card = ({children} = {}) => <div /> (arrow ObjectPattern default)', () => {
    assertSkipped('const Card = ({children} = {}) => <div />')
  })

  it('skips const Card = ([a] = []) => <div /> (arrow ArrayPattern default)', () => {
    assertSkipped('const Card = ([a] = []) => <div />')
  })
})

describe('no params — skipped', () => {
  it('skips function Card() (no params)', () => {
    assertSkipped('function Card() { return <div /> }')
  })

  it('skips const Card = () => <div /> (arrow no params)', () => {
    assertSkipped('const Card = () => <div />')
  })

  it('skips export function Card() (exported no params)', () => {
    assertSkipped('export function Card() { return <div /> }')
  })

  it('skips const Card = () => { return <div /> } (arrow block no params)', () => {
    assertSkipped('const Card = () => { return <div /> }')
  })
})

describe('identifier first param — forwarded', () => {
  it('forwards function Card(props)', () => {
    assertForwarded('function Card(props) { return <div /> }')
  })

  it('forwards function Card(p) (single-letter name)', () => {
    assertForwarded('function Card(p) { return <div /> }')
  })

  it('forwards function Card(config) (arbitrary name)', () => {
    assertForwarded('function Card(config) { return <div /> }')
  })

  it('forwards function Card(props = {}) (Identifier with default)', () => {
    assertForwarded('function Card(props = {}) { return <div /> }')
  })

  it('forwards function Card(props: P) (typed Identifier)', () => {
    assertForwarded('function Card(props: P) { return <div /> }')
  })

  it('forwards function Card<T>(props: T) (generic)', () => {
    assertForwarded('function Card<T>(props: T) { return <div /> }')
  })

  it('forwards const Card = (props) => <div /> (arrow expr body)', () => {
    assertForwarded('const Card = (props) => <div />')
  })

  it('forwards const Card = (p) => <div /> (arrow single-letter)', () => {
    assertForwarded('const Card = (p) => <div />')
  })

  it('forwards const Card = (props) => { return <div /> } (arrow block)', () => {
    assertForwarded('const Card = (props) => { return <div /> }')
  })

  it('forwards const Card = (props = {}) => <div /> (arrow with default)', () => {
    assertForwarded('const Card = (props = {}) => <div />')
  })

  it('forwards export function Card(props) (named export)', () => {
    assertForwarded('export function Card(props) { return <div /> }')
  })

  it('forwards export const Card = (props) => <div /> (exported arrow)', () => {
    assertForwarded('export const Card = (props) => <div />')
  })

  it('forwards export default function Card(props) (default export)', () => {
    assertForwarded('export default function Card(props) { return <div /> }')
  })

  it('forwards function Card(props: { class?: string }) (inline type)', () => {
    assertForwarded('function Card(props: { class?: string }) { return <div /> }')
  })

  it('forwards function Card<U, V>(props: U) (multiple generics)', () => {
    assertForwarded('function Card<U, V>(props: U) { return <div /> }')
  })

  it('forwards const Card = (props = {}) => { return <div /> } (arrow block default)', () => {
    assertForwarded('const Card = (props = {}) => { return <div /> }')
  })
})

describe('first-param wins edge cases', () => {
  it('forwards function Card(props, extra) (Identifier first, two params)', () => {
    assertForwarded('function Card(props, extra) { return <div /> }')
  })

  it('skips function Card({children}, extra) (ObjectPattern first, two params)', () => {
    assertSkipped('function Card({children}, extra) { return <div /> }')
  })

  it('forwards function Card(extra, props) (treats first param as props)', () => {
    assertForwarded('function Card(extra, props) { return <div /> }')
  })

  it('forwards function Card(props, {children}) (Identifier first, destructured second)', () => {
    assertForwarded('function Card(props, {children}) { return <div /> }')
  })
})

describe('forwarded with existing attributes', () => {
  it('wraps existing class when function Card(props) returns <div class="base" />', () => {
    const output = transform('function Card(props) { return <div class="base" /> }')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('wraps existing style when function Card(props) returns <div style="color:red" />', () => {
    const output = transform('function Card(props) { return <div style="color:red" /> }')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('wraps both when function Card(props) returns <div class="base" style="color:red" />', () => {
    const output = transform('function Card(props) { return <div class="base" style="color:red" /> }')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })
})

describe('skip rules within forwarded components', () => {
  it('skips class when already forwarded (class={props.class}) but still adds style', () => {
    const output = transform('function Card(props) { return <div class={props.class} /> }')
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(1)
    expect(output).toContain(RUNTIME)
  })

  it('skips element with spread attribute ({...props}) entirely', () => {
    const output = transform('function Card(props) { return <div {...props} /> }')
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })

  it('forwards both branches of a ternary (div and span)', () => {
    const output = transform('function Card(props) { return props.show ? <div /> : <span /> }')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
    expect(output).toContain(RUNTIME)
  })
})

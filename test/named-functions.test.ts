import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, hasWarnCall, RUNTIME, transform } from './_helpers'

const mc = countMergeClassCalls
const ms = countMergeStyleCalls

/** Count how many times the runtime import specifier appears in the output. */
function runtimeImportCount(output: string): number {
  return output.split(RUNTIME).length - 1
}

describe('named functions (FunctionDeclaration)', () => {
  // --- Basic forwarding (1-10) ---

  it('1. forwards class on a basic named function', () => {
    const out = transform(`function Card(props) { return <div class="base" /> }`)
    expect(mc(out)).toBe(1)
    expect(out).toContain('_mergeClass("base", props.class)')
  })

  it('2. forwards style on a basic named function', () => {
    const out = transform(`function Card(props) { return <div class="base" /> }`)
    expect(ms(out)).toBe(1)
    expect(out).toContain('_mergeStyle(null, props.style)')
  })

  it('3. forwards root only when children exist', () => {
    const out = transform(`function Card(props) { return <div class="base"><span class="child">hi</span></div> }`)
    expect(mc(out)).toBe(1)
    expect(out).toContain('_mergeClass("base", props.class)')
    expect(out).not.toContain('_mergeClass("child"')
  })

  it('4. uses null base for class on a classless root', () => {
    const out = transform(`function Card(props) { return <div /> }`)
    expect(out).toContain('_mergeClass(null, props.class)')
  })

  it('5. uses null base for style on a styleless root', () => {
    const out = transform(`function Card(props) { return <div /> }`)
    expect(out).toContain('_mergeStyle(null, props.style)')
  })

  it('6. forwards both class and style together', () => {
    const out = transform(`function Card(props) { return <div class="base" style={{ color: 'red' }} /> }`)
    expect(mc(out)).toBe(1)
    expect(ms(out)).toBe(1)
    expect(out).toContain('props.style')
    expect(out).toContain('_mergeClass("base", props.class)')
  })

  it('7. boolean class shorthand becomes true base', () => {
    const out = transform(`function Card(props) { return <div class /> }`)
    expect(out).toContain('_mergeClass(true, props.class)')
  })

  it('8. class as string-literal expression is wrapped', () => {
    const out = transform(`function Card(props) { return <div class={'expr'} /> }`)
    expect(out).toContain(`_mergeClass('expr', props.class)`)
  })

  it('9. statements before return still forward', () => {
    const out = transform(`function Card(props) { const x = 1; return <div class="base" /> }`)
    expect(mc(out)).toBe(1)
    expect(out).toContain('_mergeClass("base", props.class)')
  })

  it('10. adds exactly one runtime import', () => {
    const out = transform(`function Card(props) { return <div class="base" /> }`)
    expect(runtimeImportCount(out)).toBe(1)
  })

  // --- Props parameter variants (11-18) ---

  it('11. non-standard param name forwards as p.class', () => {
    const out = transform(`function Card(p) { return <div class="base" /> }`)
    expect(mc(out)).toBe(1)
    expect(out).toContain('p.class')
    expect(out).not.toContain('props.class')
  })

  it('12. default param is forwarded', () => {
    const out = transform(`function Card(props = {}) { return <div class="base" /> }`)
    expect(mc(out)).toBe(1)
    expect(out).toContain('props.class')
  })

  it('13. default param with type annotation is forwarded', () => {
    const out = transform(`function Card(props: P = {}) { return <div class="base" /> }`)
    expect(mc(out)).toBe(1)
  })

  it('14. type annotation on props is forwarded', () => {
    const out = transform(`function Card(props: Props) { return <div class="base" /> }`)
    expect(mc(out)).toBe(1)
  })

  it('15. generic type parameters are forwarded', () => {
    const out = transform(`function Card<T>(props) { return <div class="base" /> }`)
    expect(mc(out)).toBe(1)
  })

  it('16. bounded generic is forwarded', () => {
    const out = transform(`function Card<T extends Foo>(props) { return <div class="base" /> }`)
    expect(mc(out)).toBe(1)
  })

  it('17. uses first param as props with two params', () => {
    const out = transform(`function Card(props, ctx) { return <div class="base" /> }`)
    expect(mc(out)).toBe(1)
    expect(out).toContain('props.class')
  })

  it('18. rest param is not forwarded', () => {
    const out = transform(`function Card(...props) { return <div class="base" /> }`)
    expect(mc(out)).toBe(0)
  })

  // --- Non-forwardable params / bodies (19-23) ---

  it('19. function with no params is not forwarded', () => {
    const out = transform(`function Card() { return <div class="base" /> }`)
    expect(mc(out)).toBe(0)
  })

  it('20. destructured object param is not forwarded', () => {
    const out = transform(`function Card({ a }) { return <div class="base" /> }`)
    expect(mc(out)).toBe(0)
  })

  it('21. destructured param with default is not forwarded', () => {
    const out = transform(`function Card({ a } = {}) { return <div class="base" /> }`)
    expect(mc(out)).toBe(0)
  })

  it('22. empty body is not forwarded', () => {
    const out = transform(`function Card(props) {}`)
    expect(mc(out)).toBe(0)
  })

  it('23. adds no runtime import when nothing is forwarded', () => {
    const out = transform(`function Card() { return <div class="base" /> }`)
    expect(runtimeImportCount(out)).toBe(0)
  })

  // --- Return shapes (24-31) ---

  it('24. return null is not forwarded', () => {
    const out = transform(`function Card(props) { return null }`)
    expect(mc(out)).toBe(0)
  })

  it('25. bare return is not forwarded', () => {
    const out = transform(`function Card(props) { return }`)
    expect(mc(out)).toBe(0)
  })

  it('26. return identifier is not forwarded', () => {
    const out = transform(`function Card(props) { return props.x }`)
    expect(mc(out)).toBe(0)
  })

  it('27. return call expression is not forwarded', () => {
    const out = transform(`function Card(props) { return render() }`)
    expect(mc(out)).toBe(0)
  })

  it('28. return array is not forwarded', () => {
    const out = transform(`function Card(props) { return [<div class="base" />] }`)
    expect(mc(out)).toBe(0)
  })

  it('29. parenthesized return is forwarded', () => {
    const out = transform(`function Card(props) { return (<div class="base" />) }`)
    expect(mc(out)).toBe(1)
  })

  it('30. no return is not forwarded', () => {
    const out = transform(`function Card(props) { const x = 1 }`)
    expect(mc(out)).toBe(0)
  })

  it('31. only variable declarations is not forwarded', () => {
    const out = transform(`function Card(props) { let a = 1; const b = 2; var c = 3 }`)
    expect(mc(out)).toBe(0)
  })

  // --- Control flow before return (32-35) ---

  it('32. for loop before return is forwarded', () => {
    const out = transform(`function Card(props) { for (let i = 0; i < 10; i++) {} return <div class="base" /> }`)
    expect(mc(out)).toBe(1)
  })

  it('33. while loop before return is forwarded', () => {
    const out = transform(`function Card(props) { while (false) {} return <div class="base" /> }`)
    expect(mc(out)).toBe(1)
  })

  it('34. if statement before return is forwarded', () => {
    const out = transform(`function Card(props) { if (props.x) {} return <div class="base" /> }`)
    expect(mc(out)).toBe(1)
  })

  it('35. multiple variable declarations before return are forwarded', () => {
    const out = transform(`function Card(props) { let a = 1; const b = 2; var c = 3; return <div class="base" /> }`)
    expect(mc(out)).toBe(1)
  })

  // --- Multiple returns (36-39) ---

  it('36. early return in if-block: only final forwarded', () => {
    const out = transform(`function Card(props) { if (props.x) return <div class="early" />; return <div class="final" /> }`)
    expect(mc(out)).toBe(1)
    expect(out).toContain('_mergeClass("final", props.class)')
    expect(out).not.toContain('_mergeClass("early"')
  })

  it('37. return inside if-block is not collected, only final', () => {
    const out = transform(`function Card(props) { if (props.x) { return <div class="a" /> } return <span class="b" /> }`)
    expect(mc(out)).toBe(1)
    expect(out).toContain('_mergeClass("b", props.class)')
  })

  it('38. sequential bare returns both forwarded', () => {
    const out = transform(`function Card(props) { return <div class="a" />; return <span class="b" /> }`)
    expect(mc(out)).toBe(2)
  })

  it('39. if/else branch returns are not collected', () => {
    const out = transform(`function Card(props) { if (props.x) return <div class="a" />; else return <span class="b" /> }`)
    expect(mc(out)).toBe(0)
  })

  // --- Conditional / logical returns (40-44) ---

  it('40. ternary return forwards both branches', () => {
    const out = transform(`function Card(props) { return props.x ? <div class="a" /> : <span class="b" /> }`)
    expect(mc(out)).toBe(2)
  })

  it('41. nested ternary forwards all three branches', () => {
    const out = transform(`function Card(props) { return props.a ? <div class="a" /> : props.b ? <span class="b" /> : <button class="c" /> }`)
    expect(mc(out)).toBe(3)
  })

  it('42. logical AND return forwards right side', () => {
    const out = transform(`function Card(props) { return props.show && <div class="base" /> }`)
    expect(mc(out)).toBe(1)
  })

  it('43. logical OR return forwards right side', () => {
    const out = transform(`function Card(props) { return props.x || <div class="base" /> }`)
    expect(mc(out)).toBe(1)
  })

  it('44. logical chain forwards innermost element', () => {
    const out = transform(`function Card(props) { return props.a && props.b && <div class="base" /> }`)
    expect(mc(out)).toBe(1)
  })

  // --- Non-collected control-flow returns (45-47) ---

  it('45. try/catch return is not forwarded and adds no import', () => {
    const out = transform(`function Card(props) { try { return <div class="base" /> } catch (e) {} }`)
    expect(mc(out)).toBe(0)
    expect(ms(out)).toBe(0)
    expect(runtimeImportCount(out)).toBe(0)
  })

  it('46. switch return is not forwarded', () => {
    const out = transform(`function Card(props) { switch (props.x) { case 1: return <div class="base" /> } }`)
    expect(mc(out)).toBe(0)
  })

  it('47. return inside while-body is not collected, only final', () => {
    const out = transform(`function Card(props) { while (props.x) { return <div class="a" /> } return <span class="b" /> }`)
    expect(mc(out)).toBe(1)
    expect(out).toContain('_mergeClass("b", props.class)')
  })

  // --- Async / generator (48-49) ---

  it('48. async function is forwarded', () => {
    const out = transform(`async function Card(props) { return <div class="base" /> }`)
    expect(mc(out)).toBe(1)
  })

  it('49. generator function is forwarded', () => {
    const out = transform(`function* Card(props) { yield 1; return <div class="base" /> }`)
    expect(mc(out)).toBe(1)
  })

  // --- Exports (50-52) ---

  it('50. exported named function is forwarded', () => {
    const out = transform(`export function Card(props) { return <div class="base" /> }`)
    expect(mc(out)).toBe(1)
  })

  it('51. default exported named function is forwarded', () => {
    const out = transform(`export default function Card(props) { return <div class="base" /> }`)
    expect(mc(out)).toBe(1)
  })

  it('52. anonymous default export is forwarded', () => {
    const out = transform(`export default function(props) { return <div class="base" /> }`)
    expect(mc(out)).toBe(1)
  })

  // --- Nested functions (53-56) ---

  it('53. nested named function forwards both outer and inner', () => {
    const out = transform(`function Outer(props) { function Inner(p) { return <span class="inner" /> } return <div class="outer" /> }`)
    expect(mc(out)).toBe(2)
  })

  it('54. nested named function inner uses its own props name', () => {
    const out = transform(`function Outer(props) { function Inner(p) { return <span class="inner" /> } return <div class="outer" /> }`)
    expect(out).toContain('p.class')
    expect(out).toContain('props.class')
  })

  it('55. closure without param forwards only outer', () => {
    const out = transform(`function Card(props) { const h = () => <span class="inner" />; return <div class="outer" /> }`)
    expect(mc(out)).toBe(1)
    expect(out).toContain('_mergeClass("outer", props.class)')
  })

  it('56. closure with param forwards both', () => {
    const out = transform(`function Card(props) { const h = (p) => <span class="inner" />; return <div class="outer" /> }`)
    expect(mc(out)).toBe(2)
  })

  // --- Spread / already-forwarded skip (57-60) ---

  it('57. spread attribute skips both class and style', () => {
    const out = transform(`function Card(props) { return <div {...props} /> }`)
    expect(mc(out)).toBe(0)
    expect(ms(out)).toBe(0)
  })

  it('58. spread plus existing class skips the element', () => {
    const out = transform(`function Card(props) { return <div class="base" {...rest} /> }`)
    expect(mc(out)).toBe(0)
    expect(ms(out)).toBe(0)
  })

  it('59. already-forwarded class is skipped but style still added', () => {
    const out = transform(`function Card(props) { return <div class={props.class} /> }`)
    expect(mc(out)).toBe(0)
    expect(ms(out)).toBe(1)
  })

  it('60. already-forwarded style is skipped but class still added', () => {
    const out = transform(`function Card(props) { return <div style={props.style} /> }`)
    expect(mc(out)).toBe(1)
    expect(ms(out)).toBe(0)
  })

  // --- Warn cases: non-DOM roots (61-64) ---

  it('61. injects warn when root is a non-DOM component', () => {
    const out = transform(`function Card(props) { return <Show /> }`)
    expect(hasWarnCall(out)).toBe(true)
  })

  it('62. injects warn when root is a fragment', () => {
    const out = transform(`function Card(props) { return <>x</> }`)
    expect(hasWarnCall(out)).toBe(true)
    expect(out).toMatch(/"Fragment"/)
  })

  it('63. injects warn when root is a member-expression component', () => {
    const out = transform(`function Card(props) { return <Foo.Bar /> }`)
    expect(hasWarnCall(out)).toBe(true)
  })

  it('64. does not warn when a ternary branch mixes DOM and non-DOM', () => {
    const out = transform(`function Card(props) { return props.x ? <div /> : <Show /> }`)
    expect(hasWarnCall(out)).toBe(false)
    expect(mc(out)).toBeGreaterThan(0)
  })
})

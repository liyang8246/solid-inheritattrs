import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, countRuntimeImports, hasWarnCall, transform } from './_helpers'

describe('return patterns: direct return', () => {
  it('direct return <div> forwards class and style', () => {
    const out = transform(`function Foo(props) { return <div /> }`)
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
    expect(countRuntimeImports(out)).toBe(1)
  })

  it('direct return <span> forwards class and style', () => {
    const out = transform(`function Foo(props) { return <span /> }`)
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('direct return <button> forwards class and style', () => {
    const out = transform(`function Foo(props) { return <button /> }`)
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('direct return self-closing <input/> forwards both', () => {
    const out = transform(`function Foo(props) { return <input /> }`)
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('direct return with existing string class wraps base', () => {
    const out = transform(`function Foo(props) { return <div class="base" /> }`)
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
    expect(out).toContain('base')
  })

  it('direct return with existing style object wraps base', () => {
    const out = transform(`function Foo(props) { return <div style={{ color: 'red' }} /> }`)
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
    expect(out).toContain('color')
  })

  it('direct return with both class and style forwards both', () => {
    const out = transform(`function Foo(props) { return <div class="x" style={{ color: 'red' }} /> }`)
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('direct return with props.class already forwarded skips class only', () => {
    const out = transform(`function Foo(props) { return <div class={props.class} /> }`)
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('direct return with spread attribute skips element entirely', () => {
    const out = transform(`function Foo(props) { return <div {...props} /> }`)
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countMergeStyleCalls(out)).toBe(0)
    expect(countRuntimeImports(out)).toBe(0)
  })

  it('direct return with no props param does not transform', () => {
    const out = transform(`function Foo() { return <div /> }`)
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countMergeStyleCalls(out)).toBe(0)
    expect(countRuntimeImports(out)).toBe(0)
  })
})

describe('return patterns: ternary', () => {
  it('ternary with both DOM branches forwards both', () => {
    const out = transform(`function Foo(props) { return cond ? <div /> : <span /> }`)
    expect(countMergeClassCalls(out)).toBe(2)
    expect(countMergeStyleCalls(out)).toBe(2)
  })

  it('ternary with one DOM and one null forwards DOM only', () => {
    const out = transform(`function Foo(props) { return cond ? <div /> : null }`)
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('ternary with one DOM and one undefined forwards DOM only', () => {
    const out = transform(`function Foo(props) { return cond ? <div /> : undefined }`)
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('ternary with DOM then component does not warn and forwards DOM', () => {
    const out = transform(`function Foo(props) { return cond ? <div /> : <Card /> }`)
    expect(hasWarnCall(out)).toBe(false)
    expect(countMergeClassCalls(out)).toBeGreaterThan(0)
  })

  it('ternary with component then DOM does not warn and forwards DOM', () => {
    const out = transform(`function Foo(props) { return cond ? <Card /> : <div /> }`)
    expect(hasWarnCall(out)).toBe(false)
    expect(countMergeClassCalls(out)).toBeGreaterThan(0)
  })

  it('ternary with both components injects warn', () => {
    const out = transform(`function Foo(props) { return cond ? <Card /> : <Box /> }`)
    expect(hasWarnCall(out)).toBe(true)
  })

  it('nested ternary with 3 DOM branches forwards all three', () => {
    const out = transform(`function Foo(props) { return a ? <div /> : b ? <span /> : <p /> }`)
    expect(countMergeClassCalls(out)).toBe(3)
    expect(countMergeStyleCalls(out)).toBe(3)
  })

  it('nested ternary with 4 DOM branches forwards all four', () => {
    const out = transform(`function Foo(props) { return a ? <div /> : b ? <span /> : c ? <p /> : <section /> }`)
    expect(countMergeClassCalls(out)).toBe(4)
    expect(countMergeStyleCalls(out)).toBe(4)
  })

  it('ternary with DOM then fragment does not warn and forwards DOM', () => {
    const out = transform(`function Foo(props) { return cond ? <div /> : <>children</> }`)
    expect(hasWarnCall(out)).toBe(false)
    expect(countMergeClassCalls(out)).toBeGreaterThan(0)
  })

  it('ternary with both null forwards nothing', () => {
    const out = transform(`function Foo(props) { return cond ? null : null }`)
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countMergeStyleCalls(out)).toBe(0)
    expect(countRuntimeImports(out)).toBe(0)
  })
})

describe('return patterns: logical', () => {
  it('logical && with DOM forwards right side', () => {
    const out = transform(`function Foo(props) { return cond && <div /> }`)
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('logical || with DOM forwards right side', () => {
    const out = transform(`function Foo(props) { return cond || <div /> }`)
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('logical ?? with DOM forwards right side', () => {
    const out = transform(`function Foo(props) { return cond ?? <div /> }`)
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('logical && with component injects warn', () => {
    const out = transform(`function Foo(props) { return cond && <Card /> }`)
    expect(hasWarnCall(out)).toBe(true)
  })

  it('logical && with null forwards nothing', () => {
    const out = transform(`function Foo(props) { return cond && null }`)
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countMergeStyleCalls(out)).toBe(0)
    expect(countRuntimeImports(out)).toBe(0)
  })

  it('logical && with DOM having existing class wraps base', () => {
    const out = transform(`function Foo(props) { return cond && <div class="hot" /> }`)
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
    expect(out).toContain('hot')
  })

  it('nested logical a && b && DOM forwards rightmost only', () => {
    const out = transform(`function Foo(props) { return a && b && <div /> }`)
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('logical && with ternary DOM forwards both branches', () => {
    const out = transform(`function Foo(props) { return a && (b ? <div /> : <span />) }`)
    expect(countMergeClassCalls(out)).toBe(2)
    expect(countMergeStyleCalls(out)).toBe(2)
  })

  it('logical && with DOM having existing style wraps base', () => {
    const out = transform(`function Foo(props) { return cond && <div style={{ color: 'red' }} /> }`)
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
    expect(out).toContain('color')
  })

  it('logical && with self-closing DOM forwards both', () => {
    const out = transform(`function Foo(props) { return cond && <input /> }`)
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })
})

describe('return patterns: early and multiple returns', () => {
  it('early guard return null then final DOM forwards final only', () => {
    const out = transform(`function Foo(props) { if (!props.show) return null; return <div /> }`)
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('early guard return undefined then final DOM forwards final only', () => {
    const out = transform(`function Foo(props) { if (!props.ready) return undefined; return <span /> }`)
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('multiple direct returns all DOM forwards each', () => {
    const out = transform(`function Foo(props) { return <div />; return <span /> }`)
    expect(countMergeClassCalls(out)).toBe(2)
    expect(countMergeStyleCalls(out)).toBe(2)
  })

  it('multiple direct returns mixing DOM and null forwards DOM only', () => {
    const out = transform(`function Foo(props) { return null; return <div /> }`)
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('early guard return DOM then final DOM forwards final only', () => {
    const out = transform(`function Foo(props) { if (cond) return <div />; return <span /> }`)
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('early guard return component then final DOM does not throw', () => {
    const out = transform(`function Foo(props) { if (cond) return <Card />; return <div /> }`)
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('early guard return null then final component injects warn', () => {
    const out = transform(`function Foo(props) { if (cond) return null; return <Card /> }`)
    expect(hasWarnCall(out)).toBe(true)
  })

  it('if-else block returns both DOM forwards neither', () => {
    const out = transform(`function Foo(props) { if (cond) { return <div /> } else { return <span /> } }`)
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countMergeStyleCalls(out)).toBe(0)
    expect(countRuntimeImports(out)).toBe(0)
  })

  it('if-else-if-else block returns forwards neither', () => {
    const out = transform(`function Foo(props) { if (a) { return <div /> } else if (b) { return <span /> } else { return <p /> } }`)
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countMergeStyleCalls(out)).toBe(0)
    expect(countRuntimeImports(out)).toBe(0)
  })

  it('early guard return variable then final DOM forwards final only', () => {
    const out = transform(`function Foo(props) { if (cond) return result; return <div /> }`)
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })
})

describe('return patterns: non-JSX returns', () => {
  it('return null forwards nothing', () => {
    const out = transform(`function Foo(props) { return null }`)
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countRuntimeImports(out)).toBe(0)
  })

  it('return undefined forwards nothing', () => {
    const out = transform(`function Foo(props) { return undefined }`)
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countRuntimeImports(out)).toBe(0)
  })

  it('return variable forwards nothing', () => {
    const out = transform(`function Foo(props) { return result }`)
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countRuntimeImports(out)).toBe(0)
  })

  it('return call expression forwards nothing', () => {
    const out = transform(`function Foo(props) { return foo() }`)
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countRuntimeImports(out)).toBe(0)
  })

  it('return member expression forwards nothing', () => {
    const out = transform(`function Foo(props) { return obj.prop }`)
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countRuntimeImports(out)).toBe(0)
  })

  it('return ternary of numbers forwards nothing', () => {
    const out = transform(`function Foo(props) { return cond ? 1 : 2 }`)
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countRuntimeImports(out)).toBe(0)
  })

  it('return logical of numbers forwards nothing', () => {
    const out = transform(`function Foo(props) { return cond && 5 }`)
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countRuntimeImports(out)).toBe(0)
  })

  it('return number literal forwards nothing', () => {
    const out = transform(`function Foo(props) { return 42 }`)
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countRuntimeImports(out)).toBe(0)
  })

  it('return string literal forwards nothing', () => {
    const out = transform(`function Foo(props) { return 'hello' }`)
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countRuntimeImports(out)).toBe(0)
  })

  it('return boolean forwards nothing', () => {
    const out = transform(`function Foo(props) { return true }`)
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countRuntimeImports(out)).toBe(0)
  })
})

describe('return patterns: try/catch and switch', () => {
  it('return inside try block is not collected', () => {
    const out = transform(`function Foo(props) { try { return <div /> } catch (e) { return <span /> } }`)
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countMergeStyleCalls(out)).toBe(0)
    expect(countRuntimeImports(out)).toBe(0)
  })

  it('return inside catch block is not collected', () => {
    const out = transform(`function Foo(props) { try { doWork() } catch (e) { return <span /> } }`)
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countRuntimeImports(out)).toBe(0)
  })

  it('return inside switch case is not collected', () => {
    const out = transform(`function Foo(props) { switch (x) { case 1: return <div /> } }`)
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countRuntimeImports(out)).toBe(0)
  })

  it('return inside switch default is not collected', () => {
    const out = transform(`function Foo(props) { switch (x) { default: return <div /> } }`)
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countRuntimeImports(out)).toBe(0)
  })

  it('try-catch then direct return DOM forwards direct return', () => {
    const out = transform(`function Foo(props) { try { doWork() } catch (e) {} return <div /> }`)
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('switch then direct return DOM forwards direct return', () => {
    const out = transform(`function Foo(props) { switch (x) { case 1: break } return <div /> }`)
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('try with return and direct return after forwards only after', () => {
    const out = transform(`function Foo(props) { try { return <div /> } catch (e) { return <span /> } return <p /> }`)
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })
})

describe('return patterns: loops and declarations before return', () => {
  it('for loop before direct return forwards return', () => {
    const out = transform(`function Foo(props) { for (let i = 0; i < 10; i++) {} return <div /> }`)
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('while loop before direct return forwards return', () => {
    const out = transform(`function Foo(props) { while (cond) {} return <div /> }`)
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('variable declaration before direct return forwards return', () => {
    const out = transform(`function Foo(props) { const x = 5; return <div /> }`)
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })

  it('if statement before direct return forwards return', () => {
    const out = transform(`function Foo(props) { if (cond) { doSomething() } return <div /> }`)
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
  })
})

describe('return patterns: arrow and nested functions', () => {
  it('arrow expression body DOM forwards both', () => {
    const out = transform(`const Foo = (props) => <div />`)
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
    expect(countRuntimeImports(out)).toBe(1)
  })

  it('arrow block body DOM forwards both', () => {
    const out = transform(`const Foo = (props) => { return <div /> }`)
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
    expect(countRuntimeImports(out)).toBe(1)
  })

  it('nested function with non-DOM root does not throw, outer DOM forwarded', () => {
    const out = transform(`function Foo(props) { function Inner(p) { return <Card /> } return <div /> }`)
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(1)
    expect(countRuntimeImports(out)).toBe(1)
  })
})

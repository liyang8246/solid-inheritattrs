import { describe, expect, it } from 'vitest'
import { transform } from '../blackbox/_helpers'

function countMergeClassCalls(output: string): number {
  return (output.match(/_mergeClass\s*\(/g) ?? []).length
}

function countMergeStyleCalls(output: string): number {
  return (output.match(/_mergeStyle\s*\(/g) ?? []).length
}

// Background: Babel represents object method shorthand (`{ Card(props) {} }`)
// as an `ObjectMethod` node, and class methods (`{ render() {} }`) as a
// `ClassMethod` node. Neither is matched by the plugin visitor's
// `FunctionDeclaration|FunctionExpression|ArrowFunctionExpression` selector.
// Only object *properties* whose value is a function/arrow expression are
// visited (the value is a FunctionExpression/ArrowFunctionExpression, parent
// is an ObjectProperty — not top-level, so non-DOM roots are silently skipped
// rather than throwing).
describe('f07: object methods, class methods, getters and similar patterns', () => {
  it('object method shorthand with DOM root: NOT forwarded (ObjectMethod node is not visited)', () => {
    const output = transform(`const obj = { Card(props) { return <div class="c">{props.children}</div> } }`)
    // ObjectMethod is a distinct node type; the visitor never enters it.
    expect(output).not.toContain('_mergeClass')
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('@liyang8246/solid-attr-forward/runtime')
  })

  it('object property with function expression and DOM root: forwarded (value is a FunctionExpression)', () => {
    const output = transform(`const obj = { Card: function(props) { return <div class="c">{props.children}</div> } }`)
    // The function expression is visited; parent is ObjectProperty (not top-level),
    // so the DOM root is still forwarded.
    expect(output).toContain('@liyang8246/solid-attr-forward/runtime')
    expect(output).toContain('_mergeClass("c", props.class)')
    expect(output).toContain('props.style')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('object property with arrow expression and DOM root: forwarded (value is an ArrowFunctionExpression)', () => {
    const output = transform(`const obj = { Card: (props) => <div class="c">{props.children}</div> }`)
    expect(output).toContain('@liyang8246/solid-attr-forward/runtime')
    expect(output).toContain('_mergeClass("c", props.class)')
    expect(output).toContain('props.style')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('class method with DOM root: NOT forwarded (ClassMethod node is not visited)', () => {
    const output = transform(`class Foo { render(props) { return <div class="c">{props.children}</div> } }`)
    // ClassMethod is a distinct node type the visitor does not match.
    expect(output).not.toContain('_mergeClass')
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('@liyang8246/solid-attr-forward/runtime')
  })

  it('static class method with DOM root: NOT forwarded (ClassMethod node is not visited)', () => {
    const output = transform(`class Foo { static render(props) { return <div class="c">{props.children}</div> } }`)
    expect(output).not.toContain('_mergeClass')
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('@liyang8246/solid-attr-forward/runtime')
  })

  it('object method shorthand with NON-DOM root: does NOT throw (never visited)', () => {
    const code = `const obj = { Card(props) { return <Show /> } }`
    // Not a top-level function (and not visited at all), so no throw.
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(output).not.toContain('_mergeClass')
    expect(output).not.toContain('@liyang8246/solid-attr-forward/runtime')
  })

  it('class method with NON-DOM root: does NOT throw (never visited)', () => {
    const code = `class Foo { render(props) { return <Show /> } }`
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(output).not.toContain('_mergeClass')
    expect(output).not.toContain('@liyang8246/solid-attr-forward/runtime')
  })

  it('getter (no params): NOT forwarded (ClassMethod node, kind=get)', () => {
    const output = transform(`class Foo { get bar() { return <div class="c" /> } }`)
    expect(output).not.toContain('_mergeClass')
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('@liyang8246/solid-attr-forward/runtime')
  })

  it('constructor with props param: NOT forwarded (ClassMethod node, kind=constructor)', () => {
    const output = transform(`class Foo { constructor(props) { return <div class="c" /> } }`)
    // Although it has a props param and a DOM root return, ClassMethod is not
    // visited by the FunctionExpression selector.
    expect(output).not.toContain('_mergeClass')
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('@liyang8246/solid-attr-forward/runtime')
  })

  it('object method shorthand with ternary: NOT forwarded (ObjectMethod node is not visited)', () => {
    const output = transform(`const obj = { Card(props) { return props.cond ? <div class="a"/> : <div class="b"/> } }`)
    // Neither branch is forwarded because the enclosing method is an ObjectMethod.
    expect(output).not.toContain('_mergeClass')
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('@liyang8246/solid-attr-forward/runtime')
    // original classes survive verbatim, unwrapped
    expect(output).toContain('class="a"')
    expect(output).toContain('class="b"')
  })

  it('nested object method inside a top-level component: only the top-level App root is forwarded', () => {
    const output = transform(`
function App(props) {
  const helpers = {
    renderCard(p) {
      return <div class="card">{p.children}</div>
    }
  };
  return <div class="app">{helpers.renderCard(props)}</div>
}`)
    // App is a top-level FunctionDeclaration with a DOM root -> forwarded.
    expect(output).toContain('@liyang8246/solid-attr-forward/runtime')
    expect(output).toContain('_mergeClass("app", props.class)')
    expect(output).toContain('props.style')
    // renderCard is an ObjectMethod shorthand -> not visited -> stays a plain attribute
    expect(output).not.toContain('_mergeClass("card"')
    expect(output).toContain('class="card"')
    // exactly one of each helper call: only the App root, not the nested method
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

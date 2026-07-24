import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countRuntimeImports, transform } from './_helpers'

describe('transform interactions — multi-component, imports, mixed scenarios', () => {
  // The visitor walks EVERY FunctionDeclaration/FunctionExpression/
  // ArrowFunctionExpression in the file. Each is independently checked for a
  // props param + root JSX. The runtime import is injected exactly once at
  // Program.exit (via body.unshift, so it lands at the very top) when at least
  // one function was transformed. A top-level function with a non-DOM root
  // throws, aborting the whole transform.

  it('transforms two component function declarations, both with DOM roots', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{props.children}</div> }\nfunction Badge(props) { return <span class="b">{props.children}</span> }`,
    )
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
  })

  it('forwards the component with props and skips the component without props', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{props.children}</div> }\nfunction Logo() { return <svg /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countRuntimeImports(output)).toBe(1)
    // Card is forwarded: its class is wrapped in a merge call
    expect(output).toContain('_mergeClass')
    expect(output).toContain('props.class')
    // Logo has no props param -> left untouched, plain svg with no merge call
    expect(output).toContain('<svg />')
  })

  it('transforms three components using different props parameter names', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{props.children}</div> }\nfunction Badge(p) { return <div class="b">{p.children}</div> }\nfunction Tag(t) { return <div class="t">{t.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(3)
    expect(countRuntimeImports(output)).toBe(1)
    // each component forwards using its own param name
    expect(output).toContain('props.class')
    expect(output).toContain('p.class')
    expect(output).toContain('t.class')
  })

  it('throws when one of two top-level components has a non-DOM root', () => {
    // Bad is a top-level function with a component root (<Show/>) -> aborts
    expect(() =>
      transform(`function Card(props) { return <div/> }\nfunction Bad(props) { return <Show/> }`),
    ).toThrow(/non-DOM/)
  })

  it('preserves a named value import from solid-js alongside the runtime import', () => {
    const output = transform(
      `import { createSignal } from 'solid-js'\nfunction Card(props) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('solid-js')
    expect(output).toContain('createSignal')
    expect(countRuntimeImports(output)).toBe(1)
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('preserves a type-only import alongside the runtime import', () => {
    const output = transform(
      `import type { JSX } from 'solid-js'\nfunction Card(props) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('import type')
    expect(output).toContain('JSX')
    expect(output).toContain('solid-js')
    expect(countRuntimeImports(output)).toBe(1)
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('preserves a side-effect import alongside the runtime import', () => {
    const output = transform(
      `import './styles.css'\nfunction Card(props) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('styles.css')
    expect(countRuntimeImports(output)).toBe(1)
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('preserves a default import alongside the runtime import', () => {
    const output = transform(
      `import solid from 'solid-js'\nfunction Card(props) { return <div class="c">{props.children}</div> }`,
    )
    expect(output).toContain('import solid from')
    expect(output).toContain('solid-js')
    expect(countRuntimeImports(output)).toBe(1)
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards both the component root and a nested map callback root', () => {
    // The map callback `i => <li>` is itself an arrow function with an
    // identifier param `i` and a DOM root <li> -> it is independently
    // forwarded using `i.class` / `i.style`.
    const output = transform(
      `function List(props) { return <ul class="list">{props.items.map(i => <li class="item">{i}</li>)}</ul> }`,
    )
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('i.class')
  })

  it('transforms a mix of function declaration and arrow function expression', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{props.children}</div> }\nconst Badge = (p) => <span class="b">{p.children}</span>`,
    )
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
    expect(output).toContain('p.class')
  })

  it('transforms the component but leaves trailing non-component code untouched', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{props.children}</div> }\nconst config = { theme: 'dark' }\nexport default config`,
    )
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countRuntimeImports(output)).toBe(1)
    expect(output).toContain('props.class')
    // non-component code is preserved verbatim
    expect(output).toContain('theme')
    expect(output).toContain('dark')
    expect(output).toContain('export default config')
  })

  it('injects the runtime import at the top of the file, before existing imports', () => {
    // Program.exit does `path.node.body.unshift(importDecl)`, so the runtime
    // import lands before any pre-existing import statements.
    const output = transform(
      `import { createSignal } from 'solid-js'\nfunction Card(props) { return <div class="c">{props.children}</div> }`,
    )
    expect(countRuntimeImports(output)).toBe(1)
    const runtimeIdx = output.indexOf('@liyang8246/solid-inheritattrs/runtime')
    const solidIdx = output.indexOf('solid-js')
    expect(runtimeIdx).toBeGreaterThanOrEqual(0)
    expect(solidIdx).toBeGreaterThan(runtimeIdx)
  })
})

// The plugin operates on the AST, so JSX comments and formatting/whitespace
// variations must not change the transform outcome — Babel's parser handles
// them and they do not alter the attribute structure or root detection.
// These tests pin down that invariant and document how comments survive the
// round-trip through Babel's codegen.
describe('handles JSX comments, multi-line formatting, and whitespace variations', () => {
  it('forwards class with a JSX comment inside children', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{/* comment */}{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    // the JSX comment survives Babel codegen as an empty expression container
    expect(output).toContain('/* comment */')
  })

  it('forwards both class and style across multi-line attribute formatting', () => {
    const output = transform(`function Card(props) {
  return (
    <div
      class="c"
      style={{ color: 'red' }}
    >
      {props.children}
    </div>
  )
}`)
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toContain('mergeStyle')
    expect(output).toContain('props.style')
    expect(output).toContain('color')
    expect(output).toContain('red')
  })

  it('preserves leading/trailing whitespace inside a class string', () => {
    const output = transform(
      `function Card(props) { return <div class="  c  ">{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    // the whitespace inside the string literal is preserved verbatim
    expect(output).toContain('"  c  "')
  })

  it('preserves a tab character inside a class string', () => {
    const output = transform(
      'function Card(props) { return <div class="a\tb">{props.children}</div> }',
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    // tab is preserved as escaped \t in the generated string literal
    expect(output).toContain('a\\tb')
  })

  it('preserves a newline character inside a class string', () => {
    const output = transform(
      'function Card(props) { return <div class="a\nb">{props.children}</div> }',
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    // newline is preserved as escaped \n in the generated string literal
    expect(output).toContain('a\\nb')
  })

  it('forwards class with an empty JSX expression in children', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    // empty expression container does not affect root detection and survives
    expect(output).toContain('{}')
  })

  it('forwards class with multiple JSX comments interleaved in children', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{/* a */}{/* b */}{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    expect(output).toContain('/* a */')
    expect(output).toContain('/* b */')
  })

  it('forwards both class and style with a block comment between attributes', () => {
    const output = transform(
      `function Card(props) { return <div class="c" /* inline */ style={{ color: 'red' }}>{props.children}</div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('mergeStyle')
    expect(output).toContain('props.style')
    // the inline block comment between attributes parses and survives codegen
    expect(output).toContain('/* inline */')
  })

  it('forwards the root element but not a nested element when comments are present', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{/* c */}<span>{/* c2 */}text</span></div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    // only the root <div> is transformed — exactly one mergeClass call
    const callCount = (output.match(/mergeClass\s*\(/g) ?? []).length
    expect(callCount).toBe(1)
    // the nested <span> is left untouched (no class/style forwarding applied)
    expect(output).toContain('<span>')
    expect(output).toContain('text')
  })

  it('forwards class when children are whitespace-only text', () => {
    const output = transform(
      `function Card(props) { return <div class="c">   </div> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    // whitespace-only text children are preserved verbatim
    expect(output).toContain('>   </div>')
  })

  it('forwards class on a self-closing root with no children', () => {
    const output = transform(
      `function Card(props) { return <div class="c" /> }`,
    )
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"c"')
    // remains self-closing
    expect(output).toContain('/>')
  })

  it('forwards class to both branches of a multi-line ternary', () => {
    const output = transform(`function Card(props) {
  return props.cond
    ? <div class="a">A</div>
    : <div class="b">B</div>
}`)
    expect(output).toContain('mergeClass')
    expect(output).toContain('props.class')
    expect(output).toContain('"a"')
    expect(output).toContain('"b"')
    // both branches forwarded → two mergeClass calls
    const callCount = (output.match(/mergeClass\s*\(/g) ?? []).length
    expect(callCount).toBe(2)
  })
})

describe('f36: transform output structure and ordering', () => {
  it('1. import is the first line of output (starts with import after whitespace)', () => {
    const output = transform(`function Card(props) { return <div class="card">hi</div> }`)
    expect(output.trimStart()).toMatch(/^import/)
  })

  it('2. import path is @liyang8246/solid-inheritattrs/runtime', () => {
    const output = transform(`function Card(props) { return <div class="card">hi</div> }`)
    expect(output).toMatch(/from\s+['"]@liyang8246\/solid-inheritattrs\/runtime['"]/)
  })

  it('3. import has two specifiers: mergeClass and mergeStyle', () => {
    const output = transform(`function Card(props) { return <div class="card">hi</div> }`)
    expect(output).toMatch(/mergeClass\s+as\s+_mergeClass/)
    expect(output).toMatch(/mergeStyle\s+as\s+_mergeStyle/)
  })

  it('4. class with string value wraps as _mergeClass("card", props.class)', () => {
    const output = transform(`function Card(props) { return <div class="card">hi</div> }`)
    expect(output).toMatch(/_mergeClass\("card",\s*props\.class\)/)
  })

  it('5. class with expression wraps as _mergeClass(expr, props.class)', () => {
    const output = transform(`function E(props) { return <div class={dynamic}>hi</div> }`)
    expect(output).toMatch(/_mergeClass\(dynamic,\s*props\.class\)/)
  })

  it('6. missing class wraps as _mergeClass(null, props.class)', () => {
    const output = transform(`function Box(props) { return <div>hi</div> }`)
    expect(output).toMatch(/_mergeClass\(null,\s*props\.class\)/)
  })

  it('7. boolean class wraps as _mergeClass(true, props.class)', () => {
    const output = transform(`function Btn(props) { return <button class>hi</button> }`)
    expect(output).toMatch(/_mergeClass\(true,\s*props\.class\)/)
  })

  it('8. empty string class wraps as _mergeClass("", props.class)', () => {
    const output = transform(`function E(props) { return <div class="">hi</div> }`)
    expect(output).toMatch(/_mergeClass\("",\s*props\.class\)/)
  })

  it('9. style with object wraps as _mergeStyle({...}, props.style)', () => {
    const output = transform(`function S(props) { return <div style={{ color: "red" }}>hi</div> }`)
    expect(output).toMatch(/_mergeStyle\(\{[\s\S]*?color[\s\S]*?\},\s*props\.style\)/)
  })

  it('10. missing style wraps as _mergeStyle(null, props.style)', () => {
    const output = transform(`function S2(props) { return <div class="x">hi</div> }`)
    expect(output).toMatch(/_mergeStyle\(null,\s*props\.style\)/)
  })

  it('11. string style wraps as _mergeStyle("color:red", props.style)', () => {
    const output = transform(`function SS(props) { return <div style="color:red">hi</div> }`)
    expect(output).toMatch(/_mergeStyle\("color:red",\s*props\.style\)/)
  })

  it('12. both class and style are separate attributes, each wrapped independently', () => {
    const output = transform(`function B(props) { return <div class="x" style={{ color: "red" }}>hi</div> }`)
    expect(output).toMatch(/class=\{_mergeClass\("x",\s*props\.class\)\}/)
    expect(output).toMatch(/style=\{_mergeStyle\(\{[\s\S]*?\},\s*props\.style\)\}/)
  })

  it('13. class pushed to END of attributes when missing (not inserted at beginning)', () => {
    const output = transform(`function O(props) { return <div id="main" role="x">hi</div> }`)
    // class appears AFTER the existing id and role attributes
    expect(output).toMatch(/id="main".*role="x".*class=\{_mergeClass/)
    expect(output).not.toMatch(/class=\{_mergeClass.*id="main"/)
  })

  it('14. existing attributes order preserved (class stays in its original position among attrs)', () => {
    const output = transform(`function O2(props) { return <div id="main" class="x" role="y">hi</div> }`)
    // class stays between id and role (its original position); style pushed to end
    expect(output).toMatch(/id="main".*class=\{_mergeClass.*role="y"/)
    expect(output).toMatch(/role="y".*style=\{_mergeStyle/)
  })

  it('15. props reference uses the actual param name (p.class for function C(p))', () => {
    const output = transform(`function C(p) { return <div class="x">hi</div> }`)
    expect(output).toMatch(/_mergeClass\("x",\s*p\.class\)/)
    expect(output).toMatch(/_mergeStyle\(null,\s*p\.style\)/)
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
  })

  it('16. multiple components: single import at top, each independently transformed', () => {
    const output = transform(`function A(props) { return <div class="a">1</div> }\nfunction B(props) { return <div class="b">2</div> }`)
    // a single runtime import is injected for the whole file
    expect((output.match(/@liyang8246\/solid-inheritattrs\/runtime/g) ?? []).length).toBe(1)
    // both component roots are independently wrapped
    expect(output).toMatch(/_mergeClass\("a",\s*props\.class\)/)
    expect(output).toMatch(/_mergeClass\("b",\s*props\.class\)/)
  })

  it('17. arrow expression body: transform wraps inline (no extra braces)', () => {
    const output = transform(`const A = (props) => <div class="x">hi</div>`)
    // arrow body remains an expression — no block statement braces introduced
    expect(output).toMatch(/=>\s*<div/)
    expect(output).not.toMatch(/=>\s*\{/)
    expect(output).toMatch(/class=\{_mergeClass\("x",\s*props\.class\)\}/)
  })

  it('18. ternary: each branch class is independently wrapped', () => {
    const output = transform(`function T(props) { return props.show ? <div class="a">1</div> : <span class="b">2</span> }`)
    expect(output).toMatch(/_mergeClass\("a",\s*props\.class\)/)
    expect(output).toMatch(/_mergeClass\("b",\s*props\.class\)/)
    expect((output.match(/_mergeClass\s*\(/g) ?? []).length).toBe(2)
  })

  it('19. import uses as keyword: { mergeClass as _mergeClass, mergeStyle as _mergeStyle }', () => {
    const output = transform(`function Card(props) { return <div class="card">hi</div> }`)
    expect(output).toMatch(/import\s*\{\s*mergeClass\s+as\s+_mergeClass,\s*mergeStyle\s+as\s+_mergeStyle\s*\}\s*from/)
  })

  it('20. no import when nothing transformed: plain JS has no runtime import', () => {
    const output = transform(`const x = 1\nconst y = 2`)
    expect(output).not.toContain('mergeClass')
    expect(output).not.toContain('mergeStyle')
    expect(output).not.toContain('@liyang8246/solid-inheritattrs/runtime')
  })
})

describe('attribute ordering preserved during transform', () => {
  it('keeps class before style when class is first', () => {
    const output = transform(
      `function Card(props) { return <div class="c" style="x">{props.children}</div> }`,
    )
    expect(output.indexOf('class=')).toBeLessThan(output.indexOf('style='))
    expect(output).toContain('mergeClass')
    expect(output).toContain('mergeStyle')
  })

  it('keeps style before class when style is first', () => {
    const output = transform(
      `function Card(props) { return <div style="x" class="c">{props.children}</div> }`,
    )
    expect(output.indexOf('style=')).toBeLessThan(output.indexOf('class='))
    expect(output).toContain('mergeClass')
    expect(output).toContain('mergeStyle')
  })

  it('keeps class in the middle between id and role', () => {
    const output = transform(
      `function Card(props) { return <div id="x" class="c" role="r">{props.children}</div> }`,
    )
    expect(output.indexOf('id=')).toBeLessThan(output.indexOf('class='))
    expect(output.indexOf('class=')).toBeLessThan(output.indexOf('role='))
    // style was missing and is pushed to the end (after role)
    expect(output.indexOf('role=')).toBeLessThan(output.indexOf('style='))
  })

  it('pushes class to the end when class is missing', () => {
    const output = transform(
      `function Card(props) { return <div id="x" role="r">{props.children}</div> }`,
    )
    expect(output.indexOf('role=')).toBeLessThan(output.indexOf('class='))
    expect(output.indexOf('class=')).toBeLessThan(output.indexOf('style='))
    expect(output).toContain('mergeClass(null')
    expect(output).toContain('mergeStyle(null')
  })

  it('pushes style to the end when style is missing', () => {
    const output = transform(
      `function Card(props) { return <div id="x" class="c">{props.children}</div> }`,
    )
    expect(output.indexOf('id=')).toBeLessThan(output.indexOf('class='))
    expect(output.indexOf('class=')).toBeLessThan(output.indexOf('style='))
    expect(output).toContain('mergeStyle(null')
  })

  it('pushes both class then style to the end when both are missing', () => {
    const output = transform(
      `function Card(props) { return <div id="x">{props.children}</div> }`,
    )
    expect(output.indexOf('id=')).toBeLessThan(output.indexOf('class='))
    expect(output.indexOf('class=')).toBeLessThan(output.indexOf('style='))
    expect(output).toContain('mergeClass(null')
    expect(output).toContain('mergeStyle(null')
  })

  it('keeps class first among many attributes', () => {
    const output = transform(
      `function Card(props) { return <div class="c" id="x" data-y="1" onClick={fn}>{props.children}</div> }`,
    )
    expect(output.indexOf('class=')).toBeLessThan(output.indexOf('id='))
    expect(output.indexOf('class=')).toBeLessThan(output.indexOf('data-y='))
    expect(output.indexOf('class=')).toBeLessThan(output.indexOf('onClick='))
    // style was missing, pushed to the very end
    expect(output.indexOf('onClick=')).toBeLessThan(output.indexOf('style='))
    expect(output).toContain('mergeClass')
  })

  it('keeps class in last position among original attributes', () => {
    const output = transform(
      `function Card(props) { return <div id="x" data-y="1" onClick={fn} class="c">{props.children}</div> }`,
    )
    expect(output.indexOf('id=')).toBeLessThan(output.indexOf('class='))
    expect(output.indexOf('data-y=')).toBeLessThan(output.indexOf('class='))
    expect(output.indexOf('onClick=')).toBeLessThan(output.indexOf('class='))
    // style was missing and is pushed after class
    expect(output.indexOf('class=')).toBeLessThan(output.indexOf('style='))
    expect(output).toContain('mergeClass')
  })

  it('keeps class between data attributes', () => {
    const output = transform(
      `function Card(props) { return <div data-a="1" class="c" data-b="2">{props.children}</div> }`,
    )
    expect(output.indexOf('data-a=')).toBeLessThan(output.indexOf('class='))
    expect(output.indexOf('class=')).toBeLessThan(output.indexOf('data-b='))
    // style was missing, pushed after data-b
    expect(output.indexOf('data-b=')).toBeLessThan(output.indexOf('style='))
  })

  it('keeps style in the middle with id and event handler', () => {
    const output = transform(
      `function Card(props) { return <div id="x" style="x" onClick={fn}>{props.children}</div> }`,
    )
    expect(output.indexOf('id=')).toBeLessThan(output.indexOf('style='))
    expect(output.indexOf('style=')).toBeLessThan(output.indexOf('onClick='))
    // class was missing, pushed to the end (after onClick)
    expect(output.indexOf('onClick=')).toBeLessThan(output.indexOf('class='))
    expect(output).toContain('mergeClass(null')
  })

  it('preserves ref, class, style order', () => {
    const output = transform(
      `function Card(props) { return <div ref={r} class="c" style="x">{props.children}</div> }`,
    )
    expect(output.indexOf('ref=')).toBeLessThan(output.indexOf('class='))
    expect(output.indexOf('class=')).toBeLessThan(output.indexOf('style='))
    expect(output).toContain('mergeClass')
    expect(output).toContain('mergeStyle')
  })

  it('preserves classList, class, style order', () => {
    const output = transform(
      `function Card(props) { return <div classList={{}} class="c" style="x">{props.children}</div> }`,
    )
    expect(output.indexOf('classList=')).toBeLessThan(output.indexOf('class='))
    expect(output.indexOf('class=')).toBeLessThan(output.indexOf('style='))
    expect(output).toContain('mergeClass')
  })

  it('preserves aria attributes around class', () => {
    const output = transform(
      `function Card(props) { return <div aria-label="x" class="c" aria-hidden="true">{props.children}</div> }`,
    )
    expect(output.indexOf('aria-label=')).toBeLessThan(output.indexOf('class='))
    expect(output.indexOf('class=')).toBeLessThan(output.indexOf('aria-hidden='))
    // style was missing, pushed after aria-hidden
    expect(output.indexOf('aria-hidden=')).toBeLessThan(output.indexOf('style='))
  })

  it('preserves tabIndex before class', () => {
    const output = transform(
      `function Card(props) { return <div tabIndex={0} class="c">{props.children}</div> }`,
    )
    expect(output.indexOf('tabIndex=')).toBeLessThan(output.indexOf('class='))
    // style was missing, pushed after class
    expect(output.indexOf('class=')).toBeLessThan(output.indexOf('style='))
    expect(output).toContain('mergeClass')
  })

  it('handles boolean class shorthand and keeps class before style', () => {
    const output = transform(
      `function Card(props) { return <div class style="x">{props.children}</div> }`,
    )
    expect(output.indexOf('class=')).toBeLessThan(output.indexOf('style='))
    // boolean class becomes mergeClass(true, props.class)
    expect(output).toContain('mergeClass(true')
    expect(output).toContain('mergeStyle')
  })

  it('transforms class in place when it is the only attribute', () => {
    const output = transform(
      `function Card(props) { return <div class="c">{props.children}</div> }`,
    )
    // class stays first; style is pushed after it
    expect(output.indexOf('class=')).toBeLessThan(output.indexOf('style='))
    expect(output).toContain('mergeClass("c"')
    expect(output).toContain('mergeStyle(null')
  })

  it('transforms style in place and pushes class after it', () => {
    const output = transform(
      `function Card(props) { return <div style="x">{props.children}</div> }`,
    )
    expect(output.indexOf('style=')).toBeLessThan(output.indexOf('class='))
    expect(output).toContain('mergeStyle("x"')
    expect(output).toContain('mergeClass(null')
  })

  it('skips transform and preserves all attributes when spread is present', () => {
    const output = transform(
      `function Card(props) { return <div {...props} class="c" style="x">{props.children}</div> }`,
    )
    expect(output).not.toContain('mergeClass')
    expect(output).not.toContain('mergeStyle')
    expect(output).toContain('{...props}')
    expect(output.indexOf('class=')).toBeLessThan(output.indexOf('style='))
    // original string attrs preserved untouched
    expect(output).toContain('class="c"')
    expect(output).toContain('style="x"')
  })

  it('preserves order with class expression and style string', () => {
    const output = transform(
      `function Card(props) { return <div class={fn()} style="x:y">{props.children}</div> }`,
    )
    expect(output.indexOf('class=')).toBeLessThan(output.indexOf('style='))
    expect(output).toContain('mergeClass(fn()')
    expect(output).toContain('mergeStyle("x:y"')
  })

  it('preserves full order with many attributes (10+)', () => {
    const output = transform(
      `function Card(props) { return <div id="1" data-a="1" data-b="2" data-c="3" role="r" aria-hidden="true" tabIndex={0} ref={r} classList={{}} class="c" style="x">{props.children}</div> }`,
    )
    const order = [
      'id=',
      'data-a=',
      'data-b=',
      'data-c=',
      'role=',
      'aria-hidden=',
      'tabIndex=',
      'ref=',
      'classList=',
      'class=',
      'style=',
    ]
    const positions = order.map(tok => output.indexOf(tok))
    // every token must be found
    expect(positions.every(p => p !== -1)).toBe(true)
    // positions must be strictly increasing
    for (let i = 1; i < positions.length; i++)
      expect(positions[i]).toBeGreaterThan(positions[i - 1])
    // class and style are transformed in place (no null pushed)
    expect(output).toContain('mergeClass("c"')
    expect(output).toContain('mergeStyle("x"')
  })
})

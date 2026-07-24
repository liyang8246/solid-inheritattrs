import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, transform } from './_helpers'

/**
 * Transform `code` through the plugin and assert the common forwarding contract:
 * exactly one `_mergeClass(` call, and `props.class` passed as the incoming arg.
 * Returns the output for further content-specific assertions.
 */
function forwardClass(code: string): string {
  const output = transform(code)
  expect(countMergeClassCalls(output)).toBe(1)
  expect(output).toMatch(/_mergeClass\(/)
  expect(output).toMatch(/props\.class\)/)
  return output
}

describe('class template literals', () => {
  // --- simple interpolation ---
  it('simple single variable interpolation', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${active}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{active\}/)
  })

  it('simple interpolation with props member variant', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${props.variant}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{props\.variant\}/)
  })

  it('simple interpolation with camelCase local', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${className}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{className\}/)
  })

  it('interpolation at the start of template', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`\${active} btn\`}>x</div>`)
    expect(output).toMatch(/\$\{active\} btn/)
  })

  it('interpolation in the middle of template', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`a \${x} b\`}>x</div>`)
    expect(output).toMatch(/a \$\{x\} b/)
  })

  it('simple interpolation with boolean-ish local', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${isActive}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{isActive\}/)
  })

  // --- multi-var ---
  it('two variables interpolated', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`\${a} \${b}\`}>x</div>`)
    expect(output).toMatch(/\$\{a\} \$\{b\}/)
  })

  it('three variables interpolated', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`\${a} \${b} \${c}\`}>x</div>`)
    expect(output).toMatch(/\$\{a\} \$\{b\} \$\{c\}/)
  })

  it('text plus two variables interpolated', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${a} \${b}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{a\} \$\{b\}/)
  })

  it('two adjacent variables with no separator', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`\${a}\${b}\`}>x</div>`)
    expect(output).toMatch(/\$\{a\}\$\{b\}/)
  })

  it('variables separated by dashes', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn-\${a}-\${b}\`}>x</div>`)
    expect(output).toMatch(/btn-\$\{a\}-\$\{b\}/)
  })

  it('four variables interpolated', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`\${a} \${b} \${c} \${d}\`}>x</div>`)
    expect(output).toMatch(/\$\{a\} \$\{b\} \$\{c\} \$\{d\}/)
  })

  // --- ternary inside ---
  it('ternary with string literal branches', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${cond ? "a" : "b"}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{cond \? "a" : "b"\}/)
  })

  it('ternary with variable branches', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${cond ? x : y}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{cond \? x : y\}/)
  })

  it('ternary with member access branches', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${cond ? props.a : props.b}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{cond \? props\.a : props\.b\}/)
  })

  it('nested ternary inside template', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${cond ? (c2 ? "x" : "y") : "z"}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{cond \? c2 \? "x" : "y" : "z"\}/)
  })

  it('ternary with function call branches', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${cond ? fn() : other()}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{cond \? fn\(\) : other\(\)\}/)
  })

  // --- function call inside ---
  it('no-argument function call', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${getName()}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{getName\(\)\}/)
  })

  it('single-argument function call', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${format(x)}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{format\(x\)\}/)
  })

  it('two-argument function call', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${join(a, b)}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{join\(a, b\)\}/)
  })

  it('method call on object', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${obj.getName()}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{obj\.getName\(\)\}/)
  })

  it('nested function call', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${outer(inner())}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{outer\(inner\(\)\)\}/)
  })

  // --- member access inside ---
  it('simple member access', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${obj.name}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{obj\.name\}/)
  })

  it('nested member access', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${obj.a.b}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{obj\.a\.b\}/)
  })

  it('props member access (theme)', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${props.theme}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{props\.theme\}/)
  })

  it('computed member access with string key', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${obj["key"]}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{obj\["key"\]\}/)
  })

  it('deep member access chain', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${a.b.c.d}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{a\.b\.c\.d\}/)
  })

  // --- logical ops inside ---
  it('logical AND inside template', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${cond && "x"}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{cond && "x"\}/)
  })

  it('logical OR inside template', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${cond || "default"}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{cond \|\| "default"\}/)
  })

  it('logical AND with member access', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${cond && props.label}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{cond && props\.label\}/)
  })

  it('logical OR with function call', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${cond || fallback()}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{cond \|\| fallback\(\)\}/)
  })

  it('chained logical OR', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${a || b || c}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{a \|\| b \|\| c\}/)
  })

  // --- nullish coalescing ---
  it('simple nullish coalescing', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${a ?? "default"}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{a \?\? "default"\}/)
  })

  it('nullish coalescing with member access', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${props.x ?? "none"}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{props\.x \?\? "none"\}/)
  })

  it('nullish coalescing with function call', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${fn() ?? "none"}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{fn\(\) \?\? "none"\}/)
  })

  it('chained nullish coalescing', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${a ?? b ?? c}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{a \?\? b \?\? c\}/)
  })

  // --- array index ---
  it('array index with literal', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${arr[0]}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{arr\[0\]\}/)
  })

  it('array index with variable', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${arr[i]}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{arr\[i\]\}/)
  })

  it('array index with expression', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${arr[i + 1]}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{arr\[i \+ 1\]\}/)
  })

  it('nested array index', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${matrix[0][1]}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{matrix\[0\]\[1\]\}/)
  })

  // --- optional chaining ---
  it('simple optional chaining', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${obj?.name}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{obj\?\.name\}/)
  })

  it('nested optional chaining', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${obj?.a?.b}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{obj\?\.a\?\.b\}/)
  })

  it('optional call', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${fn?.()}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{fn\?\.\(\)\}/)
  })

  it('optional method call', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${obj?.getName()}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{obj\?\.getName\(\)\}/)
  })

  // --- nested templates ---
  it('nested template literal inside outer', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${\`inner \${x}\`}\`}>x</div>`)
    expect(output).toMatch(/inner \$\{x\}/)
  })

  it('nested template with surrounding text', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${\`a \${b} c\`}\`}>x</div>`)
    expect(output).toMatch(/a \$\{b\} c/)
  })

  it('nested template with only an expression', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${\`\${y}\`}\`}>x</div>`)
    expect(output).toMatch(/\$\{y\}/)
  })

  it('nested template between outer text segments', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`outer \${\`mid \${x}\`} end\`}>x</div>`)
    expect(output).toMatch(/mid \$\{x\}/)
  })

  // --- static-only template ---
  it('static single-word template', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn\`}>x</div>`)
    expect(output).toContain('`btn`')
  })

  it('static multi-word template', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn primary\`}>x</div>`)
    expect(output).toContain('`btn primary`')
  })

  it('static template with dashes', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn-primary\`}>x</div>`)
    expect(output).toContain('`btn-primary`')
  })

  // --- empty template ---
  it('empty template literal on div', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`\`}>x</div>`)
    expect(output).toContain('``')
  })

  it('empty template literal on span', () => {
    const output = forwardClass(`const Foo = (props) => <span class={\`\`}>x</span>`)
    expect(output).toContain('``')
  })

  // --- whitespace template ---
  it('single-space template literal', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\` \`}>x</div>`)
    expect(output).toContain('` `')
  })

  it('multi-space template literal', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`   \`}>x</div>`)
    expect(output).toContain('`   `')
  })

  // --- template with props member (NOT props.class) ---
  it('template with props.color member', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${props.color}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{props\.color\}/)
  })

  it('template with two props members', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`\${props.variant} \${props.size}\`}>x</div>`)
    expect(output).toMatch(/\$\{props\.variant\} \$\{props\.size\}/)
  })

  it('template with nested props member', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${props.obj.name}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{props\.obj\.name\}/)
  })

  // --- template with signal call ---
  it('template with signal accessor call', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${count()}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{count\(\)\}/)
  })

  it('template with two signal calls', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`\${theme()} \${mode()}\`}>x</div>`)
    expect(output).toMatch(/\$\{theme\(\)\} \$\{mode\(\)\}/)
  })

  // --- template with arrow expr ---
  it('template with arrow IIFE expression', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${(x => x + 1)(2)}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{\(x => x \+ 1\)\(2\)\}/)
  })

  it('template with no-arg arrow IIFE', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${(() => "active")()}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{\(\(\) => "active"\)\(\)\}/)
  })

  // --- template with binary expr ---
  it('template with binary addition expression', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${a + b}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{a \+ b\}/)
  })

  // --- template with comparison ---
  it('template with comparison expression', () => {
    const output = forwardClass(`const Foo = (props) => <div class={\`btn \${a > b}\`}>x</div>`)
    expect(output).toMatch(/btn \$\{a > b\}/)
  })
})

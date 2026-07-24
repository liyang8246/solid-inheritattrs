import { describe, expect, it } from 'vitest'
import {
  countMergeClassCalls,
  countMergeStyleCalls,
  countRuntimeImports,
  hasWarnCall,
  RUNTIME,
  transform,
} from './_helpers'

function firstLine(out: string): string {
  return out.split('\n')[0]
}

function lineIndexOf(out: string, needle: string): number {
  return out.split('\n').findIndex(line => line.includes(needle))
}

describe('import injected when class present', () => {
  it('class string literal triggers runtime import', () => {
    const out = transform('const Card = (props) => <div class="base">x</div>')
    expect(countRuntimeImports(out)).toBe(1)
  })

  it('class expression container string triggers runtime import', () => {
    const out = transform('const Card = (props) => <div class={"base"}>x</div>')
    expect(countRuntimeImports(out)).toBe(1)
  })

  it('class expression container identifier triggers runtime import', () => {
    const out = transform('const Card = (props) => <div class={someVar}>x</div>')
    expect(countRuntimeImports(out)).toBe(1)
  })

  it('class boolean shorthand triggers runtime import', () => {
    const out = transform('const Card = (props) => <div class>x</div>')
    expect(countRuntimeImports(out)).toBe(1)
  })

  it('class template literal triggers runtime import', () => {
    const out = transform('const Card = (props) => <div class={`base`}>x</div>')
    expect(countRuntimeImports(out)).toBe(1)
  })

  it('import contains mergeClass as _mergeClass specifier', () => {
    const out = transform('const Card = (props) => <div class="base">x</div>')
    expect(out).toContain('mergeClass as _mergeClass')
  })

  it('import contains mergeStyle as _mergeStyle specifier even when only class present', () => {
    const out = transform('const Card = (props) => <div class="base">x</div>')
    expect(out).toContain('mergeStyle as _mergeStyle')
  })

  it('import path is the RUNTIME subpath specifier', () => {
    const out = transform('const Card = (props) => <div class="base">x</div>')
    expect(out).toContain(`from "${RUNTIME}"`)
  })
})

describe('import injected when style present', () => {
  it('style string literal triggers runtime import', () => {
    const out = transform('const Card = (props) => <div style="color:red">x</div>')
    expect(countRuntimeImports(out)).toBe(1)
  })

  it('style expression container string triggers runtime import', () => {
    const out = transform('const Card = (props) => <div style={"color:red"}>x</div>')
    expect(countRuntimeImports(out)).toBe(1)
  })

  it('style identifier triggers runtime import', () => {
    const out = transform('const Card = (props) => <div style={someVar}>x</div>')
    expect(countRuntimeImports(out)).toBe(1)
  })

  it('style object triggers runtime import', () => {
    const out = transform('const Card = (props) => <div style={{ color: "red" }}>x</div>')
    expect(countRuntimeImports(out)).toBe(1)
  })

  it('import contains mergeClass specifier even when only style present', () => {
    const out = transform('const Card = (props) => <div style="color:red">x</div>')
    expect(out).toContain('mergeClass as _mergeClass')
  })

  it('import path is RUNTIME when only style present', () => {
    const out = transform('const Card = (props) => <div style="color:red">x</div>')
    expect(out).toContain(`from "${RUNTIME}"`)
  })
})

describe('import injected when both class and style present', () => {
  it('both string literals produce a single runtime import', () => {
    const out = transform('const Card = (props) => <div class="base" style="color:red">x</div>')
    expect(countRuntimeImports(out)).toBe(1)
  })

  it('both expression containers produce a single runtime import', () => {
    const out = transform('const Card = (props) => <div class={"base"} style={"color:red"}>x</div>')
    expect(countRuntimeImports(out)).toBe(1)
  })

  it('class string with style object produces a single runtime import', () => {
    const out = transform('const Card = (props) => <div class="base" style={{ color: "red" }}>x</div>')
    expect(countRuntimeImports(out)).toBe(1)
  })

  it('emits exactly one mergeClass call', () => {
    const out = transform('const Card = (props) => <div class="base" style="color:red">x</div>')
    expect(countMergeClassCalls(out)).toBe(1)
  })

  it('emits exactly one mergeStyle call', () => {
    const out = transform('const Card = (props) => <div class="base" style="color:red">x</div>')
    expect(countMergeStyleCalls(out)).toBe(1)
  })
})

describe('import injected when neither class nor style present', () => {
  it('no attributes still triggers runtime import', () => {
    const out = transform('const Card = (props) => <div>x</div>')
    expect(countRuntimeImports(out)).toBe(1)
  })

  it('class is added with null base', () => {
    const out = transform('const Card = (props) => <div>x</div>')
    expect(out).toContain('_mergeClass(null, props.class)')
  })

  it('style is added with null base', () => {
    const out = transform('const Card = (props) => <div>x</div>')
    expect(out).toContain('_mergeStyle(null, props.style)')
  })

  it('emits exactly one mergeClass call with null base', () => {
    const out = transform('const Card = (props) => <div>x</div>')
    expect(countMergeClassCalls(out)).toBe(1)
  })

  it('emits exactly one mergeStyle call with null base', () => {
    const out = transform('const Card = (props) => <div>x</div>')
    expect(countMergeStyleCalls(out)).toBe(1)
  })
})

describe('single import for multiple components', () => {
  it('two function declarations share a single runtime import', () => {
    const out = transform('function A(props){return <div class="a">x</div>} function B(props){return <div class="b">y</div>}')
    expect(countRuntimeImports(out)).toBe(1)
  })

  it('three components share a single runtime import', () => {
    const out = transform('function A(props){return <div class="a">x</div>} function B(props){return <div class="b">y</div>} function C(props){return <div class="c">z</div>}')
    expect(countRuntimeImports(out)).toBe(1)
  })

  it('two arrow const components share a single runtime import', () => {
    const out = transform('const A = (props) => <div class="a">x</div>; const B = (props) => <div class="b">y</div>')
    expect(countRuntimeImports(out)).toBe(1)
  })

  it('mixed function declaration and arrow share a single runtime import', () => {
    const out = transform('function A(props){return <div class="a">x</div>} const B = (props) => <div class="b">y</div>')
    expect(countRuntimeImports(out)).toBe(1)
  })

  it('class-only and style-only components share a single runtime import', () => {
    const out = transform('function A(props){return <div class="a">x</div>} function B(props){return <div style="color:red">y</div>}')
    expect(countRuntimeImports(out)).toBe(1)
  })

  it('component with attrs and component without attrs share a single runtime import', () => {
    const out = transform('function A(props){return <div class="a">x</div>} function B(props){return <div>y</div>}')
    expect(countRuntimeImports(out)).toBe(1)
  })
})

describe('uid conflict: existing _mergeClass binding', () => {
  it('renames mergeClass helper to _mergeClass2 in import', () => {
    const out = transform('const _mergeClass = 1; const Card = (props) => <div class="base">x</div>')
    expect(out).toContain('mergeClass as _mergeClass2')
  })

  it('preserves the user _mergeClass binding unchanged', () => {
    const out = transform('const _mergeClass = 1; const Card = (props) => <div class="base">x</div>')
    expect(out).toContain('const _mergeClass = 1')
  })

  it('leaves mergeStyle helper as _mergeStyle without suffix', () => {
    const out = transform('const _mergeClass = 1; const Card = (props) => <div class="base">x</div>')
    expect(out).toContain('mergeStyle as _mergeStyle')
  })

  it('class merge call references _mergeClass2 and not bare _mergeClass', () => {
    const out = transform('const _mergeClass = 1; const Card = (props) => <div class="base">x</div>')
    expect(out).toContain('_mergeClass2(')
    expect(out).not.toContain('_mergeClass(')
  })
})

describe('uid conflict: existing _mergeStyle binding', () => {
  it('renames mergeStyle helper to _mergeStyle2 in import', () => {
    const out = transform('const _mergeStyle = 1; const Card = (props) => <div style="color:red">x</div>')
    expect(out).toContain('mergeStyle as _mergeStyle2')
  })

  it('preserves the user _mergeStyle binding unchanged', () => {
    const out = transform('const _mergeStyle = 1; const Card = (props) => <div style="color:red">x</div>')
    expect(out).toContain('const _mergeStyle = 1')
  })

  it('leaves mergeClass helper as _mergeClass without suffix', () => {
    const out = transform('const _mergeStyle = 1; const Card = (props) => <div style="color:red">x</div>')
    expect(out).toContain('mergeClass as _mergeClass')
  })

  it('style merge call references _mergeStyle2 and not bare _mergeStyle', () => {
    const out = transform('const _mergeStyle = 1; const Card = (props) => <div style="color:red">x</div>')
    expect(out).toContain('_mergeStyle2(')
    expect(out).not.toContain('_mergeStyle(')
  })
})

describe('uid conflict: both _mergeClass and _mergeStyle existing', () => {
  it('renames both helpers in import', () => {
    const out = transform('const _mergeClass = 1; const _mergeStyle = 2; const Card = (props) => <div class="base" style="color:red">x</div>')
    expect(out).toContain('mergeClass as _mergeClass2')
    expect(out).toContain('mergeStyle as _mergeStyle2')
  })

  it('import contains mergeClass as _mergeClass2 specifier', () => {
    const out = transform('const _mergeClass = 1; const _mergeStyle = 2; const Card = (props) => <div class="base" style="color:red">x</div>')
    expect(out).toContain('mergeClass as _mergeClass2')
  })

  it('import contains mergeStyle as _mergeStyle2 specifier', () => {
    const out = transform('const _mergeClass = 1; const _mergeStyle = 2; const Card = (props) => <div class="base" style="color:red">x</div>')
    expect(out).toContain('mergeStyle as _mergeStyle2')
  })

  it('still emits a single runtime import despite both conflicts', () => {
    const out = transform('const _mergeClass = 1; const _mergeStyle = 2; const Card = (props) => <div class="base" style="color:red">x</div>')
    expect(countRuntimeImports(out)).toBe(1)
  })
})

describe('no import when no props param', () => {
  it('arrow function with zero params does not inject runtime import', () => {
    const out = transform('const Card = () => <div class="base">x</div>')
    expect(countRuntimeImports(out)).toBe(0)
  })

  it('function declaration with zero params does not inject runtime import', () => {
    const out = transform('function Card(){return <div>x</div>}')
    expect(countRuntimeImports(out)).toBe(0)
  })

  it('class present but no params produces no mergeClass calls', () => {
    const out = transform('const Card = () => <div class="base">x</div>')
    expect(countMergeClassCalls(out)).toBe(0)
  })
})

describe('non-DOM root injects warn import', () => {
  it('non-DOM component root injects warn import', () => {
    const output = transform('const Card = (props) => <Other>x</Other>')
    expect(hasWarnCall(output)).toBe(true)
    expect(countRuntimeImports(output)).toBeGreaterThan(0)
  })

  it('warn call includes the component name', () => {
    const output = transform('const Card = (props) => <Other>x</Other>')
    expect(hasWarnCall(output)).toBe(true)
    expect(output).toMatch(/"Card"/)
  })

  it('warn call includes the offending tag', () => {
    const output = transform('const Card = (props) => <Other>x</Other>')
    expect(hasWarnCall(output)).toBe(true)
    expect(output).toMatch(/"Other"/)
  })

  it('fragment root injects warn with Fragment', () => {
    const output = transform('const Card = (props) => <>x</>')
    expect(hasWarnCall(output)).toBe(true)
    expect(output).toMatch(/"Fragment"/)
  })
})

describe('no import when spread on root', () => {
  it('spread attribute on root does not inject runtime import', () => {
    const out = transform('const Card = (props) => <div {...props}>x</div>')
    expect(countRuntimeImports(out)).toBe(0)
  })

  it('spread with existing class does not inject runtime import', () => {
    const out = transform('const Card = (props) => <div class="base" {...props}>x</div>')
    expect(countRuntimeImports(out)).toBe(0)
  })

  it('spread root produces no mergeClass or mergeStyle calls', () => {
    const out = transform('const Card = (props) => <div {...props}>x</div>')
    expect(countMergeClassCalls(out)).toBe(0)
    expect(countMergeStyleCalls(out)).toBe(0)
  })
})

describe('import with existing imports', () => {
  it('existing named import keeps runtime import as first line', () => {
    const out = transform('import { foo } from "bar"; const Card = (props) => <div class="base">x</div>')
    expect(firstLine(out)).toContain(RUNTIME)
  })

  it('existing type-only import keeps runtime import as first line', () => {
    const out = transform('import type { Foo } from "bar"; const Card = (props) => <div class="base">x</div>')
    expect(firstLine(out)).toContain(RUNTIME)
  })

  it('existing default import keeps runtime import as first line', () => {
    const out = transform('import foo from "bar"; const Card = (props) => <div class="base">x</div>')
    expect(firstLine(out)).toContain(RUNTIME)
  })

  it('existing namespace import keeps runtime import as first line', () => {
    const out = transform('import * as foo from "bar"; const Card = (props) => <div class="base">x</div>')
    expect(firstLine(out)).toContain(RUNTIME)
  })

  it('existing side-effect import keeps runtime import as first line', () => {
    const out = transform('import "bar"; const Card = (props) => <div class="base">x</div>')
    expect(firstLine(out)).toContain(RUNTIME)
  })
})

describe('import placement', () => {
  it('runtime import is the first statement in the output', () => {
    const out = transform('const Card = (props) => <div class="base">x</div>')
    expect(firstLine(out)).toContain(RUNTIME)
  })

  it('runtime import appears before the component declaration', () => {
    const out = transform('const Card = (props) => <div class="base">x</div>')
    expect(lineIndexOf(out, RUNTIME)).toBeLessThan(lineIndexOf(out, 'const Card'))
  })

  it('runtime import appears before existing non-runtime imports', () => {
    const out = transform('import { foo } from "bar"; const Card = (props) => <div class="base">x</div>')
    expect(lineIndexOf(out, RUNTIME)).toBeLessThan(lineIndexOf(out, 'import { foo }'))
  })
})

describe('import path correctness', () => {
  it('import source is exactly the RUNTIME constant value', () => {
    const out = transform('const Card = (props) => <div class="base">x</div>')
    expect(out).toContain(`from "${RUNTIME}"`)
  })
})

describe('duplicate prevention', () => {
  it('existing runtime import with mergeClass only prevents a new import', () => {
    const out = transform(`import { mergeClass } from "${RUNTIME}"; const Card = (props) => <div class="base">x</div>`)
    expect(countRuntimeImports(out)).toBe(1)
  })

  it('existing runtime import with both helpers prevents a new import', () => {
    const out = transform(`import { mergeClass, mergeStyle } from "${RUNTIME}"; const Card = (props) => <div class="base">x</div>`)
    expect(countRuntimeImports(out)).toBe(1)
  })

  it('existing runtime import prevents injection of an aliased import', () => {
    const out = transform(`import { mergeClass } from "${RUNTIME}"; const Card = (props) => <div class="base">x</div>`)
    expect(out).not.toContain('mergeClass as _mergeClass')
  })
})

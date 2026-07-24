import type { Plugin } from 'vite'
import { describe, expect, it } from 'vitest'
import { solidInheritAttrs } from '../src/index'
import {
  countMergeClassCalls,
  countMergeStyleCalls,
  countRuntimeImports,
  RUNTIME,
  transform,
} from './_helpers'

describe('integration: multi-component files', () => {
  it('two arrow components share a single runtime import', () => {
    const out = transform(`const A = (props) => <div class="a">x</div>
const B = (props) => <div class="b">y</div>`)
    expect(countRuntimeImports(out)).toBe(1)
    expect(countMergeClassCalls(out)).toBe(2)
  })

  it('three arrow components share a single runtime import', () => {
    const out = transform(`const A = (props) => <div class="a">x</div>
const B = (props) => <div class="b">y</div>
const C = (props) => <div class="c">z</div>`)
    expect(countRuntimeImports(out)).toBe(1)
    expect(countMergeClassCalls(out)).toBe(3)
  })

  it('five arrow components produce five mergeClass calls with one import', () => {
    const out = transform(`const C1 = (props) => <div class="c1">x</div>
const C2 = (props) => <div class="c2">x</div>
const C3 = (props) => <div class="c3">x</div>
const C4 = (props) => <div class="c4">x</div>
const C5 = (props) => <div class="c5">x</div>`)
    expect(countRuntimeImports(out)).toBe(1)
    expect(countMergeClassCalls(out)).toBe(5)
  })

  it('two function declarations each forwarded independently', () => {
    const out = transform(`function A(props) { return <div class="a">x</div> }
function B(props) { return <div class="b">y</div> }`)
    expect(countRuntimeImports(out)).toBe(1)
    expect(countMergeClassCalls(out)).toBe(2)
    expect(out).toContain('_mergeClass("a", props.class)')
    expect(out).toContain('_mergeClass("b", props.class)')
  })

  it('two components with different param names (props, p) both forwarded', () => {
    const out = transform(`const A = (props) => <div class="a">x</div>
const B = (p) => <div class="b">y</div>`)
    expect(countRuntimeImports(out)).toBe(1)
    expect(countMergeClassCalls(out)).toBe(2)
    expect(out).toContain('props.class')
    expect(out).toContain('p.class')
  })

  it('identifier and assignment-pattern params both forwarded', () => {
    const out = transform(`const A = (props) => <div class="a">x</div>
const B = (p = {}) => <div class="b">y</div>`)
    expect(countRuntimeImports(out)).toBe(1)
    expect(countMergeClassCalls(out)).toBe(2)
    expect(out).toContain('props.class')
    expect(out).toContain('p.class')
  })

  it('one forwarded, one without params is skipped', () => {
    const out = transform(`const A = (props) => <div class="a">x</div>
const B = () => <div>y</div>`)
    expect(countRuntimeImports(out)).toBe(1)
    expect(countMergeClassCalls(out)).toBe(1)
  })

  it('one forwarded, one with spread attribute is skipped', () => {
    const out = transform(`const A = (props) => <div class="a">x</div>
const B = (props) => <div {...props}>y</div>`)
    expect(countRuntimeImports(out)).toBe(1)
    expect(countMergeClassCalls(out)).toBe(1)
    expect(out).toContain('_mergeClass("a", props.class)')
  })

  it('exported and non-exported components both forwarded', () => {
    const out = transform(`const A = (props) => <div class="a">x</div>
export const B = (props) => <div class="b">y</div>`)
    expect(countRuntimeImports(out)).toBe(1)
    expect(countMergeClassCalls(out)).toBe(2)
  })

  it('default export arrow and named declaration share a single import', () => {
    const out = transform(`const A = (props) => <div class="a">x</div>
export default A`)
    expect(countRuntimeImports(out)).toBe(1)
    expect(countMergeClassCalls(out)).toBe(1)
  })

  it('arrow component and named function declaration mix', () => {
    const out = transform(`const A = (props) => <div class="a">x</div>
function B(props) { return <div class="b">y</div> }`)
    expect(countRuntimeImports(out)).toBe(1)
    expect(countMergeClassCalls(out)).toBe(2)
  })

  it('nested map callback with identifier param is also transformed', () => {
    const out = transform(`const List = (props) => <ul>{items.map(i => <li class={i.id}>{i.name}</li>)}</ul>`)
    expect(countRuntimeImports(out)).toBe(1)
    expect(countMergeClassCalls(out)).toBe(2)
    expect(out).toContain('i.class')
  })

  it('ternary with two DOM roots plus a single component', () => {
    const out = transform(`const T = (props) => props.x ? <div class="a">1</div> : <span class="b">2</span>
const S = (props) => <div class="c">3</div>`)
    expect(countRuntimeImports(out)).toBe(1)
    expect(countMergeClassCalls(out)).toBe(3)
  })

  it('four components forwarded independently with distinct base values', () => {
    const out = transform(`const A = (props) => <div class="alpha">x</div>
const B = (props) => <div class="beta">x</div>
const C = (props) => <div class="gamma">x</div>
const D = (props) => <div class="delta">x</div>`)
    expect(countRuntimeImports(out)).toBe(1)
    expect(countMergeClassCalls(out)).toBe(4)
    expect(out).toContain('_mergeClass("alpha", props.class)')
    expect(out).toContain('_mergeClass("beta", props.class)')
    expect(out).toContain('_mergeClass("gamma", props.class)')
    expect(out).toContain('_mergeClass("delta", props.class)')
  })

  it('component with existing props.class skips class only, style still added', () => {
    const out = transform(`const A = (props) => <div class={props.class}>x</div>
const B = (props) => <div class="b">y</div>`)
    expect(countRuntimeImports(out)).toBe(1)
    expect(countMergeClassCalls(out)).toBe(1)
    expect(countMergeStyleCalls(out)).toBe(2)
    expect(out).toContain('class={props.class}')
  })

  it('non-standard param name cfg forwarded correctly', () => {
    const out = transform(`const A = (cfg) => <div class="a">x</div>`)
    expect(countMergeClassCalls(out)).toBe(1)
    expect(out).toContain('cfg.class')
    expect(out).toContain('cfg.style')
  })
})

describe('integration: exact output verification', () => {
  it('exact import statement format', () => {
    const out = transform(`const C = (props) => <div class="base">x</div>`)
    expect(out).toContain('import { mergeClass as _mergeClass, mergeStyle as _mergeStyle } from "@liyang8246/solid-inheritattrs/runtime";')
  })

  it('mergeClass call with string base format', () => {
    const out = transform(`const C = (props) => <div class="base">x</div>`)
    expect(out).toContain('_mergeClass("base", props.class)')
  })

  it('mergeStyle call with object base format', () => {
    const out = transform(`const C = (props) => <div style={{ color: "red" }}>x</div>`)
    expect(out).toContain('_mergeStyle({')
    expect(out).toContain('color: "red"')
    expect(out).toContain('props.style)')
  })

  it('null base format for class', () => {
    const out = transform(`const C = (props) => <div>x</div>`)
    expect(out).toContain('_mergeClass(null, props.class)')
  })

  it('null base format for style', () => {
    const out = transform(`const C = (props) => <div>x</div>`)
    expect(out).toContain('_mergeStyle(null, props.style)')
  })

  it('props reference uses props.class and props.style', () => {
    const out = transform(`const C = (props) => <div>x</div>`)
    expect(out).toContain('props.class')
    expect(out).toContain('props.style')
  })

  it('original string base value preserved', () => {
    const out = transform(`const C = (props) => <div class="base">x</div>`)
    expect(out).toContain('_mergeClass("base",')
  })

  it('nested non-root element class is untouched', () => {
    const out = transform(`const C = (props) => <div class="root"><span class="inner">x</span></div>`)
    expect(out).toContain('class="inner"')
    expect(out).not.toContain('_mergeClass("inner"')
  })

  it('import is the first statement in the output', () => {
    const out = transform(`const C = (props) => <div>x</div>`)
    expect(out.indexOf('import { mergeClass')).toBe(0)
    expect(out.startsWith('import')).toBe(true)
  })

  it('mergeStyle with string base format', () => {
    const out = transform(`const C = (props) => <div style="color:red">x</div>`)
    expect(out).toContain('_mergeStyle("color:red", props.style)')
  })

  it('both class and style on the same element', () => {
    const out = transform(`const C = (props) => <div class="a" style="c:d">x</div>`)
    expect(out).toContain('_mergeClass("a", props.class)')
    expect(out).toContain('_mergeStyle("c:d", props.style)')
  })

  it('import uses aliased identifiers _mergeClass and _mergeStyle', () => {
    const out = transform(`const C = (props) => <div>x</div>`)
    expect(out).toContain('mergeClass as _mergeClass')
    expect(out).toContain('mergeStyle as _mergeStyle')
  })

  it('import source matches the RUNTIME constant', () => {
    const out = transform(`const C = (props) => <div>x</div>`)
    expect(out).toContain(RUNTIME)
  })

  it('transformed output ends with a semicolon', () => {
    const out = transform(`const C = (props) => <div>hi</div>`)
    expect(out.endsWith(';')).toBe(true)
  })

  it('no runtime import when nothing is transformed', () => {
    const out = transform(`const x = 1`)
    expect(countRuntimeImports(out)).toBe(0)
    expect(countMergeClassCalls(out)).toBe(0)
  })

  it('existing props.class reference is left unchanged', () => {
    const out = transform(`const C = (props) => <div class={props.class}>x</div>`)
    expect(out).toContain('class={props.class}')
    expect(countMergeClassCalls(out)).toBe(0)
  })
})

describe('integration: real-world file structures', () => {
  it('component with solid-js import keeps both imports, runtime first', () => {
    const out = transform(`import { createSignal } from 'solid-js'
const C = (props) => <div class="a">x</div>`)
    expect(countRuntimeImports(out)).toBe(1)
    expect(out).toContain('import { createSignal } from \'solid-js\'')
    expect(out.indexOf(RUNTIME)).toBeLessThan(out.indexOf('createSignal'))
  })

  it('component with type-only import preserves it', () => {
    const out = transform(`import type { JSX } from 'solid-js'
const C = (props) => <div class="a">x</div>`)
    expect(out).toContain('import type { JSX } from \'solid-js\'')
    expect(countMergeClassCalls(out)).toBe(1)
  })

  it('component with side-effect import preserves it', () => {
    const out = transform(`import './styles.css'
const C = (props) => <div class="a">x</div>`)
    expect(out).toContain('import \'./styles.css\'')
    expect(countMergeClassCalls(out)).toBe(1)
  })

  it('component with other library import preserved', () => {
    const out = transform(`import clsx from 'clsx'
const C = (props) => <div class="a">x</div>`)
    expect(out).toContain('from \'clsx\'')
    expect(countMergeClassCalls(out)).toBe(1)
  })

  it('multiple exports share a single runtime import', () => {
    const out = transform(`export const A = (props) => <div class="a">x</div>
export const B = (props) => <span class="b">y</span>`)
    expect(countRuntimeImports(out)).toBe(1)
    expect(countMergeClassCalls(out)).toBe(2)
  })

  it('utility function with params but no JSX is not transformed', () => {
    const out = transform(`function add(a, b) { return a + b }
const C = (props) => <div class="a">x</div>`)
    expect(countRuntimeImports(out)).toBe(1)
    expect(countMergeClassCalls(out)).toBe(1)
    expect(out).toContain('return a + b')
  })

  it('constant declaration preserved and used as merge base', () => {
    const out = transform(`const COLORS = { red: '#f00' }
const C = (props) => <div class={COLORS.red}>x</div>`)
    expect(out).toContain('COLORS.red')
    expect(out).toContain('_mergeClass(COLORS.red, props.class)')
  })

  it('component with context calls preserved', () => {
    const out = transform(`import { createContext, useContext } from 'solid-js'
const C = (props) => { const v = useContext(Ctx); return <div class="a">{v}</div> }`)
    expect(out).toContain('createContext')
    expect(out).toContain('useContext(Ctx)')
    expect(countMergeClassCalls(out)).toBe(1)
  })

  it('component with createSignal preserved', () => {
    const out = transform(`const [s, setS] = createSignal(0)
const Counter = (props) => <div class="box">count</div>`)
    expect(out).toContain('createSignal(0)')
    expect(countMergeClassCalls(out)).toBe(1)
  })

  it('component with createMemo preserved', () => {
    const out = transform(`import { createMemo } from 'solid-js'
const C = (props) => { const m = createMemo(() => 1); return <div class="a">{m()}</div> }`)
    expect(out).toContain('createMemo')
    expect(countMergeClassCalls(out)).toBe(1)
  })

  it('component with onMount lifecycle preserved', () => {
    const out = transform(`import { onMount } from 'solid-js'
const C = (props) => { onMount(() => {}); return <div class="a">x</div> }`)
    expect(out).toContain('onMount(')
    expect(countMergeClassCalls(out)).toBe(1)
  })

  it('destructured props parameter skips transformation', () => {
    const out = transform(`const C = ({ title }) => <div class="a">{title}</div>`)
    expect(countRuntimeImports(out)).toBe(0)
    expect(countMergeClassCalls(out)).toBe(0)
  })

  it('generic TypeScript component is transformed', () => {
    const out = transform(`function Card<T>(props) { return <div class="a">x</div> }`)
    expect(countRuntimeImports(out)).toBe(1)
    expect(countMergeClassCalls(out)).toBe(1)
    expect(out).toContain('props.class')
  })

  it('interface declaration preserved', () => {
    const out = transform(`interface Props { title: string }
const C = (props: Props) => <div class="a">x</div>`)
    expect(out).toContain('interface Props')
    expect(out).toContain('title: string')
    expect(countMergeClassCalls(out)).toBe(1)
  })

  it('early return inside if-block untouched, final return transformed', () => {
    const out = transform(`function C(props) { if (!props.show) return <div class="empty">none</div>; return <div class="full">full</div> }`)
    expect(out).toContain('class="empty"')
    expect(out).toContain('_mergeClass("full", props.class)')
  })

  it('comment before component is preserved', () => {
    const out = transform(`// hello
const C = (props) => <div class="a">x</div>`)
    expect(out).toContain('// hello')
    expect(countMergeClassCalls(out)).toBe(1)
  })
})

describe('integration: vite plugin behavior', () => {
  const plugin: Plugin = solidInheritAttrs()

  interface TransformResult {
    code: string
    map?: unknown
  }
  type TransformFn = (code: string, id: string) => TransformResult | null
  function runTransform(code: string, id: string): TransformResult | null {
    const fn = plugin.transform as unknown as TransformFn
    return fn(code, id)
  }

  it('returns a plugin object', () => {
    expect(plugin).toBeTypeOf('object')
    expect(plugin).not.toBeNull()
  })

  it('plugin name is solid-inheritattrs', () => {
    expect(plugin.name).toBe('solid-inheritattrs')
  })

  it('plugin enforce is pre', () => {
    expect(plugin.enforce).toBe('pre')
  })

  it('plugin has a transform method', () => {
    expect(typeof plugin.transform).toBe('function')
  })

  it('transform on .tsx returns an object with code', () => {
    const r = runTransform(`const C = (props) => <div class="a">x</div>`, 'Foo.tsx')
    expect(r).not.toBeNull()
    const code = r ? r.code : ''
    expect(code).toContain('mergeClass')
  })

  it('transform on .tsx returns an object with map', () => {
    const r = runTransform(`const C = (props) => <div class="a">x</div>`, 'Foo.tsx')
    expect(r).not.toBeNull()
    expect(r ? 'map' in r : false).toBe(true)
  })

  it('transform on .tsx applies the babel plugin', () => {
    const r = runTransform(`const C = (props) => <div class="a">x</div>`, 'Foo.tsx')
    const code = r ? r.code : ''
    expect(code).toContain(RUNTIME)
    expect(code).toContain('_mergeClass("a", props.class)')
  })

  it('transform on .jsx returns an object', () => {
    const r = runTransform(`const C = (props) => <div class="a">x</div>`, 'Foo.jsx')
    expect(r).not.toBeNull()
  })

  it('transform on .jsx applies the babel plugin', () => {
    const r = runTransform(`const C = (props) => <div class="a">x</div>`, 'Foo.jsx')
    const code = r ? r.code : ''
    expect(code).toContain('_mergeClass("a", props.class)')
  })

  it('transform on .ts returns null (guard matches [jt]sx only)', () => {
    const r = runTransform(`const C = (props) => <div>x</div>`, 'Foo.ts')
    expect(r).toBeNull()
  })

  it('transform on .js returns null', () => {
    const r = runTransform(`const x = 1`, 'Foo.js')
    expect(r).toBeNull()
  })

  it('transform on .css returns null', () => {
    const r = runTransform('.a { color: red }', 'Foo.css')
    expect(r).toBeNull()
  })

  it('transform on .json returns null', () => {
    const r = runTransform('{}', 'Foo.json')
    expect(r).toBeNull()
  })

  it('transform on .mjs returns null', () => {
    const r = runTransform(`const x = 1`, 'Foo.mjs')
    expect(r).toBeNull()
  })

  it('transform on empty id returns null', () => {
    const r = runTransform(`const x = 1`, '')
    expect(r).toBeNull()
  })

  it('transform on .tsx with no component still returns code', () => {
    const r = runTransform(`const x = 1`, 'Foo.tsx')
    expect(r).not.toBeNull()
    const code = r ? r.code : ''
    expect(code).toBe('const x = 1;')
  })
})

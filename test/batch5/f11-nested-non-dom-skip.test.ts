import { describe, expect, it } from 'vitest'
import { transform } from '../blackbox/_helpers'

function countMergeClassCalls(output: string): number {
  return (output.match(/_mergeClass\s*\(/g) ?? []).length
}

function countMergeStyleCalls(output: string): number {
  return (output.match(/_mergeStyle\s*\(/g) ?? []).length
}

describe('batch5-f11: nested non-DOM roots are silently skipped (no throw)', () => {
  it('map callback returning <Show> is silently skipped; only the root <div> is forwarded', () => {
    const code = 'function Card(props) { return <div class="c">{props.items.map(i => <Show when={i}>{i}</Show>)}</div> }'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('render helper returning <For> is silently skipped; root <div> is forwarded without throwing', () => {
    const code = 'function Card(props) { const renderList = () => <For each={props.items}>{i => <li>{i}</li>}</For>; return <div class="c">{renderList()}</div> }'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('props.class')
  })

  it('inline Fragment inside JSX children does not throw; root <div> is forwarded', () => {
    const code = 'function Card(props) { return <div class="c">{props.cond && (<>empty</>)}</div> }'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(output).toContain('_mergeClass("c"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('event handler returning <Modal> is silently skipped; root <div> is forwarded', () => {
    const code = 'function Card(props) { const handler = (e) => <Modal data={e} />; return <div class="c" onClick={handler}>{props.children}</div> }'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('nested function declaration returning <Show> is silently skipped; root <div> is forwarded', () => {
    const code = 'function Card(props) { function Inner(p) { return <Show when={p.x}/> }; return <div class="c"><Inner x={props.x} /></div> }'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(output).toContain('_mergeClass("c"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('contrast: top-level <Show> root DOES throw a non-DOM error', () => {
    const code = 'function Card(props) { return <Show /> }'
    expect(() => transform(code)).toThrow(/non-DOM/)
    expect(() => transform(code)).toThrow(/Show/)
    expect(() => transform(code)).toThrow(/Card/)
  })

  it('contrast: top-level Fragment root DOES throw a Fragment error', () => {
    const code = 'function Card(props) { return <>x</> }'
    expect(() => transform(code)).toThrow(/Fragment/)
    expect(() => transform(code)).toThrow(/Card/)
  })

  it('multiple nested non-DOM roots are all silently skipped; only the root <div> is forwarded', () => {
    const code = 'function Card(props) { const a = () => <Show/>; const b = () => <For each={[]}>{() => null}</For>; return <div class="c">{a()}{b()}</div> }'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('<Show')
    expect(output).toContain('<For')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('nested function with a DOM root IS forwarded: both root <div> elements get mergeClass', () => {
    const code = 'function Card(props) { const renderHeader = (p) => <div class="hdr">{p.title}</div>; return <div class="c">{renderHeader(props)}</div> }'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('_mergeClass("hdr"')
    expect(countMergeClassCalls(output)).toBe(2)
    expect(countMergeStyleCalls(output)).toBe(2)
  })

  it('deeply nested non-DOM inside a map callback block body is silently skipped', () => {
    const code = 'function Card(props) { return <div class="c">{[1,2].map(i => { const helper = () => <Show when={i}/>; return helper() })}</div> }'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(output).toContain('_mergeClass("c"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })

  it('nested arrow with props returning a Fragment is silently skipped; root <div> is forwarded', () => {
    const code = 'function Card(props) { const empties = props.items.map(p => <>x</>); return <div class="c">{empties}</div> }'
    expect(() => transform(code)).not.toThrow()
    const output = transform(code)
    expect(output).toContain('_mergeClass("c"')
    expect(countMergeClassCalls(output)).toBe(1)
    expect(countMergeStyleCalls(output)).toBe(1)
  })
})

import { describe, expect, it } from 'vitest'
import { transform } from '../blackbox/_helpers'

const RUNTIME = '@liyang8246/solid-attr-forward/runtime'

/** Count _mergeClass( call sites (the import alias is `mergeClass as _mergeClass`, so the `(` excludes the import line). */
function countMC(output: string): number {
  return (output.match(/_mergeClass\s*\(/g) ?? []).length
}

/** Count _mergeStyle( call sites. */
function countMS(output: string): number {
  return (output.match(/_mergeStyle\s*\(/g) ?? []).length
}

describe('skip-rule interactions: spread skips entire element', () => {
  // hasSpreadAttribute(element) => continue — the whole element is skipped for
  // BOTH class and style, regardless of what other attributes it carries.

  it('spread + class + style => 0 merge calls and no runtime import', () => {
    const output = transform(
      `function Card(props) { return <div {...props.rest} class="c" style={{ color: 'red' }}>{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(0)
    expect(countMS(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    // the spread and original attrs survive verbatim
    expect(output).toContain('{...props.rest}')
    expect(output).toContain('class="c"')
  })

  it('spread + class only => 0 merge calls', () => {
    const output = transform(
      `function Card(props) { return <div {...props.rest} class="c">{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(0)
    expect(countMS(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })

  it('spread + no class/style => 0 merge calls', () => {
    const output = transform(
      `function Card(props) { return <div {...props.rest} data-x="1">{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(0)
    expect(countMS(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })

  it('spread on one ternary branch, plain on other => 1 mergeClass (plain branch only)', () => {
    const output = transform(
      `function Card(props) { return props.cond ? <div {...props.rest} class="a" data-branch="a">{props.children}</div> : <div class="b" data-branch="b">{props.children}</div> }`,
    )
    // only the plain branch is forwarded
    expect(countMC(output)).toBe(1)
    expect(countMS(output)).toBe(1)
    expect(output).toContain(RUNTIME)
    // spread branch left untouched
    expect(output).toContain('{...props.rest}')
    expect(output).toContain('class="a"')
    expect(output).not.toContain('_mergeClass("a"')
    // plain branch forwarded
    expect(output).toContain('_mergeClass("b"')
  })

  it('spread on root, no spread on child => root skipped, child untouched (never forwarded anyway)', () => {
    const output = transform(
      `function Card(props) { return <div {...props.rest} class="c"><span class="child">x</span></div> }`,
    )
    // root skipped (spread) => nothing transformed => no runtime import
    expect(countMC(output)).toBe(0)
    expect(countMS(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    // child is non-root: plugin never touches it, preserved verbatim
    expect(output).toContain('{...props.rest}')
    expect(output).toContain('class="c"')
    expect(output).toContain('class="child"')
  })
})

describe('skip-rule interactions: already-forwarded skips one attribute', () => {
  // containsMemberAccess(value, propsName, attrName) => return false for THAT
  // attribute only. The other attribute is still forwarded independently.

  it('class={props.class} + style object => 0 mergeClass, 1 mergeStyle', () => {
    const output = transform(
      `function Card(props) { return <div class={props.class} style={{ color: 'red' }}>{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(0)
    expect(countMS(output)).toBe(1)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.style')
  })

  it('class="c" + style={props.style} => 1 mergeClass, 0 mergeStyle', () => {
    const output = transform(
      `function Card(props) { return <div class="c" style={props.style}>{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(1)
    expect(countMS(output)).toBe(0)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.class')
  })

  it('class={props.class} + style={props.style} => 0 merge calls and NO runtime import (transformed stays false)', () => {
    // Both attributes return false from transformAttribute, so the local
    // `transformed` flag never flips to true => transformComponent returns
    // false => state.transformed stays false => Program.exit injects nothing.
    const output = transform(
      `function Card(props) { return <div class={props.class} style={props.style}>{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(0)
    expect(countMS(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    // original member accesses preserved verbatim
    expect(output).toContain('class={props.class}')
    expect(output).toContain('style={props.style}')
  })

  it('class={props.class} only (no style attr) => 0 mergeClass, style injected with null => 1 mergeStyle', () => {
    const output = transform(
      `function Card(props) { return <div class={props.class}>{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(0)
    expect(countMS(output)).toBe(1)
    expect(output).toContain(RUNTIME)
    // style was absent => injected as mergeStyle(null, props.style)
    expect(output).toContain('_mergeStyle(null, props.style)')
  })

  it('style={props.style} only (no class attr) => 0 mergeStyle, class injected with null => 1 mergeClass', () => {
    const output = transform(
      `function Card(props) { return <div style={props.style}>{props.children}</div> }`,
    )
    expect(countMS(output)).toBe(0)
    expect(countMC(output)).toBe(1)
    expect(output).toContain(RUNTIME)
    // class was absent => injected as mergeClass(null, props.class)
    expect(output).toContain('_mergeClass(null, props.class)')
  })
})

describe('skip-rule interactions: combined scenarios', () => {
  it('spread on root => no runtime import at all (no transform happened)', () => {
    const output = transform(
      `function Card(props) { return <div {...props} class="c">{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(0)
    expect(countMS(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })

  it('both class and style already forwarded => runtime import NOT injected (transformed stays false)', () => {
    const output = transform(
      `function Card(props) { return <div class={props.class} style={props.style}>{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(0)
    expect(countMS(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
  })

  it('spread on root + another component in file => other component forwarded, spread component skipped', () => {
    const output = transform(
      `function Card(props) { return <div {...props.rest} class="c">{props.children}</div> }\nfunction Badge(props) { return <span class="b">{props.children}</span> }`,
    )
    // Card skipped (spread), Badge forwarded
    expect(countMC(output)).toBe(1)
    expect(countMS(output)).toBe(1)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.class')
    expect(output).toContain('props.style')
    // spread component untouched
    expect(output).toContain('{...props.rest}')
    expect(output).toContain('class="c"')
  })

  it('ternary: branch A spread, branch B props.class => branch A skipped (spread), branch B skipped (already forwarded) => 0 mergeClass', () => {
    const output = transform(
      `function Card(props) { return props.cond ? <div {...props.rest} class="a" data-branch="a">{props.children}</div> : <div class={props.class} data-branch="b">{props.children}</div> }`,
    )
    // branch A: spread => skip entire element. branch B: class already forwarded => skip class only.
    expect(countMC(output)).toBe(0)
    // branch B has no style attr => style injected => 1 mergeStyle
    expect(countMS(output)).toBe(1)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('{...props.rest}')
  })

  it('ternary: branch A spread, branch B plain class => 1 mergeClass (branch B only)', () => {
    const output = transform(
      `function Card(props) { return props.cond ? <div {...props.rest} class="a" data-branch="a">{props.children}</div> : <div class="b" data-branch="b">{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(1)
    expect(countMS(output)).toBe(1)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('_mergeClass("b"')
    expect(output).not.toContain('_mergeClass("a"')
    expect(output).toContain('{...props.rest}')
  })

  it('spread on non-root child element => root still forwarded (plugin does not touch non-root elements)', () => {
    const output = transform(
      `function Card(props) { return <div class="c"><span {...props.rest} class="child">x</span></div> }`,
    )
    // root <div> has no spread => forwarded (class + injected style)
    expect(countMC(output)).toBe(1)
    expect(countMS(output)).toBe(1)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('_mergeClass("c"')
    expect(output).toContain('props.class')
    // child spread + class preserved verbatim (non-root, never collected)
    expect(output).toContain('{...props.rest}')
    expect(output).toContain('class="child"')
  })

  it('class={props.theme} (different member, NOT props.class) => forwarded (1 mergeClass)', () => {
    const output = transform(
      `function Card(props) { return <div class={props.theme}>{props.children}</div> }`,
    )
    // props.theme is not props.class => containsMemberAccess returns false => forwarded
    expect(countMC(output)).toBe(1)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('props.class')
    // the original props.theme is wrapped as the base arg
    expect(output).toContain('props.theme')
  })

  it('class={props.class} on one ternary branch, class="plain" on other => 1 mergeClass (only plain branch)', () => {
    const output = transform(
      `function Card(props) { return props.cond ? <div class={props.class} data-branch="a">{props.children}</div> : <div class="plain" data-branch="b">{props.children}</div> }`,
    )
    // branch A: class already forwarded => skip class. branch B: class forwarded.
    expect(countMC(output)).toBe(1)
    expect(output).toContain(RUNTIME)
    expect(output).toContain('_mergeClass("plain"')
    // branch A's props.class left as-is (not wrapped)
    expect(output).toContain('class={props.class}')
  })

  it('both ternary branches have class={props.class} => 0 mergeClass (both skipped)', () => {
    const output = transform(
      `function Card(props) { return props.cond ? <div class={props.class} data-branch="a">{props.children}</div> : <div class={props.class} data-branch="b">{props.children}</div> }`,
    )
    expect(countMC(output)).toBe(0)
    // both branches lack a style attr => style injected on each => 2 mergeStyle
    expect(countMS(output)).toBe(2)
    expect(output).toContain(RUNTIME)
    expect(output).not.toContain('_mergeClass(')
  })

  it('no props param + spread on root => 0 merge calls (no props => skip entire function)', () => {
    const output = transform(
      `function Card() { return <div {...props} class="c">x</div> }`,
    )
    // no params => transformComponent returns false before even checking spread
    expect(countMC(output)).toBe(0)
    expect(countMS(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...props}')
    expect(output).toContain('class="c"')
  })
})

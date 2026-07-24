/* eslint-disable no-template-curly-in-string -- assertions intentionally match literal ${...} substrings in transformed code */
import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, transform } from '../_helpers'

// This file exercises class attribute values built from template literals.
// The plugin wraps whatever template literal sits in class={...} inside
// _mergeClass(`<template>`, props.class) as long as the expression does NOT
// already contain a props.class member access (which would trigger the skip
// rule). None of the templates below reference props.class, so every case
// forwards props.class onto the root DOM element exactly once.

describe('simple and multi-interpolation template literals', () => {
  it('forwards props.class for a simple single-interpolation template (`btn ${active}`)', () => {
    const output = transform(
      `function Card(props) { return <div class={\`btn \${active}\`}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('btn ')
    expect(output).toContain('${active}')
  })

  it('forwards props.class for a template with leading and trailing static text (`card ${variant} end`)', () => {
    const output = transform(
      `function Card(props) { return <div class={\`card \${variant} end\`}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('card ')
    expect(output).toContain(' end')
    expect(output).toContain('${variant}')
  })

  it('forwards props.class for a multi-var template with two interpolations (`btn ${variant} ${size}`)', () => {
    const output = transform(
      `function Button(props) { return <button class={\`btn \${variant} \${size}\`}>{props.children}</button> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('btn ')
    expect(output).toContain('${variant}')
    expect(output).toContain('${size}')
  })

  it('forwards props.class for a three-interpolation template (`a ${x} ${y} ${z}`)', () => {
    const output = transform(
      `function Card(props) { return <div class={\`a \${x} \${y} \${z}\`}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('a ')
    expect(output).toContain('${x}')
    expect(output).toContain('${y}')
    expect(output).toContain('${z}')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards props.class for an interpolation-only template with no static text (`${active}`)', () => {
    const output = transform(
      `function Card(props) { return <div class={\`\${active}\`}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('${active}')
  })

  it('forwards props.class for adjacent interpolations with no spaces (`${a}${b}`)', () => {
    const output = transform(
      `function Card(props) { return <div class={\`\${a}\${b}\`}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('${a}')
    expect(output).toContain('${b}')
  })

  it('forwards props.class for a leading interpolation with trailing static (`${prefix} suffix`)', () => {
    const output = transform(
      `function Card(props) { return <div class={\`\${prefix} suffix\`}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain(' suffix')
    expect(output).toContain('${prefix}')
  })

  it('forwards props.class for a trailing interpolation with leading static (`prefix ${suffix}`)', () => {
    const output = transform(
      `function Card(props) { return <div class={\`prefix \${suffix}\`}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('prefix ')
    expect(output).toContain('${suffix}')
    expect(countMergeClassCalls(output)).toBe(1)
  })
})

describe('expressions interpolated inside template literals', () => {
  it('forwards props.class for a template interpolating a ternary (`card ${isActive ? \'active\' : \'inactive\'}`)', () => {
    const output = transform(
      `function Card(props) { return <div class={\`card \${isActive ? 'active' : 'inactive'}\`}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('card ')
    expect(output).toContain('isActive')
    expect(output).toMatch(/'active'/)
    expect(output).toMatch(/'inactive'/)
  })

  it('forwards props.class for a ternary surrounded by static text (`x ${cond ? \'y\' : \'z\'} w`)', () => {
    const output = transform(
      `function Card(props) { return <div class={\`x \${cond ? 'y' : 'z'} w\`}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('x ')
    expect(output).toContain(' w')
    expect(output).toMatch(/'y'/)
    expect(output).toMatch(/'z'/)
  })

  it('forwards props.class for a template interpolating a function call (`color ${getColor()}`)', () => {
    const output = transform(
      `function Tag(props) { return <span class={\`color \${getColor()}\`}>{props.children}</span> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('color ')
    expect(output).toContain('getColor()')
  })

  it('forwards props.class for a template interpolating a props member access (`theme-${props.theme}`)', () => {
    const output = transform(
      `function Box(props) { return <div class={\`theme-\${props.theme}\`}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('theme-')
    expect(output).toContain('props.theme')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards props.class for a template interpolating an arrow expression (`${() => \'dyn\'}`)', () => {
    const output = transform(
      `function Card(props) { return <div class={\`\${() => 'dyn'}\`}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toMatch(/\(\) => 'dyn'/)
  })

  it('forwards props.class for a template interpolating a logical AND (`a ${cond && \'active\'}`)', () => {
    const output = transform(
      `function Card(props) { return <div class={\`a \${cond && 'active'}\`}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('a ')
    expect(output).toContain('cond')
    expect(output).toMatch(/'active'/)
  })

  it('forwards props.class for a template interpolating a nullish coalescing (`a ${props.cls ?? \'default\'}`)', () => {
    const output = transform(
      `function Card(props) { return <div class={\`a \${props.cls ?? 'default'}\`}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('props.cls')
    expect(output).toMatch(/'default'/)
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards props.class for a template interpolating a binary expression (`${base + \'-\' + suffix}`)', () => {
    const output = transform(
      `function Card(props) { return <div class={\`\${base + '-' + suffix}\`}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('base')
    expect(output).toContain('suffix')
    expect(output).toMatch(/'-'/)
  })
})

describe('member access, index, spread, and nested templates', () => {
  it('forwards props.class for a template interpolating an array index (`i ${arr[0]}`)', () => {
    const output = transform(
      `function Card(props) { return <div class={\`i \${arr[0]}\`}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('i ')
    expect(output).toContain('arr[0]')
  })

  it('forwards props.class for a template interpolating an object property (`o ${obj.key}`)', () => {
    const output = transform(
      `function Card(props) { return <div class={\`o \${obj.key}\`}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('o ')
    expect(output).toContain('obj.key')
  })

  it('forwards props.class for a template interpolating a nested member access (`${props.theme.color}`)', () => {
    const output = transform(
      `function Card(props) { return <div class={\`\${props.theme.color}\`}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('props.theme.color')
  })

  it('forwards props.class for a template interpolating optional chaining (`${props.data?.cls}`)', () => {
    const output = transform(
      `function Card(props) { return <div class={\`\${props.data?.cls}\`}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('props.data?.cls')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards props.class for a template interpolating a spread call (`${fn(...args)}`)', () => {
    const output = transform(
      `function Card(props) { return <div class={\`\${fn(...args)}\`}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('fn(...args)')
  })

  it('forwards props.class for a template interpolating a spread-array join (`${[...base].join(\' \')}`)', () => {
    const output = transform(
      `function Card(props) { return <div class={\`\${[...base].join(' ')}\`}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('[...base]')
    expect(output).toMatch(/\.join\(/)
  })

  it('forwards props.class for a nested template literal inside an interpolation (`outer ${`inner ${x}`}`)', () => {
    const output = transform(
      `function Wrap(props) { return <div class={\`outer \${\`inner \${x}\`}\`}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('outer ')
    expect(output).toContain('inner ')
    expect(output).toContain('${x}')
  })

  it('forwards props.class for a deeply nested template (`a ${`b ${`c ${x}`}`}`)', () => {
    const output = transform(
      `function Card(props) { return <div class={\`a \${\`b \${\`c \${x}\`}\`}\`}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('a ')
    expect(output).toContain('b ')
    expect(output).toContain('c ')
    expect(output).toContain('${x}')
    expect(countMergeClassCalls(output)).toBe(1)
  })
})

describe('edge templates and component contexts', () => {
  it('forwards props.class for a static-only template with no interpolation (`static-class`)', () => {
    const output = transform(
      `function Card(props) { return <div class={\`static-class\`}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('static-class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards props.class for an empty template (``)', () => {
    const output = transform(
      `function Card(props) { return <div class={\`\`}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards props.class for a whitespace-only template (`   `)', () => {
    const output = transform(
      `function Card(props) { return <div class={\`   \`}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards props.class for a template class on an arrow-function component', () => {
    const output = transform(
      `const Card = (props) => <div class={\`btn \${active}\`}>{props.children}</div>`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('btn ')
    expect(output).toContain('${active}')
  })

  it('forwards props.class for a template class on a button root element', () => {
    const output = transform(
      `function Button(props) { return <button class={\`btn \${variant} \${size}\`}>{props.children}</button> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('btn ')
    expect(output).toContain('${variant}')
    expect(output).toContain('${size}')
  })

  it('forwards props.class for a template class on a section root element', () => {
    const output = transform(
      `function Panel(props) { return <section class={\`panel \${type}\`}>{props.children}</section> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('panel ')
    expect(output).toContain('${type}')
    expect(countMergeClassCalls(output)).toBe(1)
  })

  it('forwards props.class for a template mixing static text and multiple expression types', () => {
    const output = transform(
      `function Card(props) { return <div class={\`card \${variant} \${isActive ? 'on' : 'off'} \${size}\`}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('card ')
    expect(output).toContain('${variant}')
    expect(output).toContain('${size}')
    expect(output).toContain('isActive')
    expect(output).toMatch(/'on'/)
    expect(output).toMatch(/'off'/)
  })

  it('forwards props.class for a template interpolating a method call on props (`${props.getClassName()}`)', () => {
    const output = transform(
      `function Card(props) { return <div class={\`\${props.getClassName()}\`}>{props.children}</div> }`,
    )
    expect(output).toContain('_mergeClass(')
    expect(output).toContain('props.class')
    expect(output).toContain('props.getClassName()')
    expect(countMergeClassCalls(output)).toBe(1)
  })
})

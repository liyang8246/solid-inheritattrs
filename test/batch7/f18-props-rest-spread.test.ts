import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, countMergeStyleCalls, RUNTIME, transform } from '../_helpers'

// This batch focuses exclusively on JSXSpreadAttribute present on the root
// element of a component. Documented skip rule: "Do NOT transform a root
// element if it has a JSXSpreadAttribute (user is manually managing props)."
//
// The rule fires per-element: whenever ANY spread sits on the root, the entire
// element is skipped for BOTH class and style — no matter the spread's
// position, the spread's source (props, rest, mergeProps, splitProps,
// combineProps, computed keys, nested objects carrying class/style), or what
// other attributes accompany it. The runtime import is only injected when at
// least one OTHER root element in the file is transformed.

describe('bare spread on root => full skip', () => {
  it('1. <div {...props}> only => 0 merge calls, no runtime import', () => {
    const output = transform(
      `function Card(props) { return <div {...props}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain('props.class')
    expect(output).not.toContain('props.style')
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...props}')
  })

  it('2. <div {...rest}> (rest, not props) => 0 merge calls', () => {
    const output = transform(
      `function Card(props) { return <div {...rest}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...rest}')
  })

  it('3. <div {...props}> with no children => 0 merge calls', () => {
    const output = transform(
      `function Card(props) { return <div {...props} /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...props}')
  })

  it('4. <div {...props}> self-closing with text child inside => 0 merge calls', () => {
    const output = transform(
      `function Card(props) { return <div {...props}>hi</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...props}')
  })
})

describe('spread alongside class/style => still full skip', () => {
  it('5. <div class="base" {...props}> => spread after class => 0 merge calls', () => {
    const output = transform(
      `function Card(props) { return <div class="base" {...props}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...props}')
    expect(output).toContain('class="base"')
  })

  it('6. <div style={{color:"red"}} {...props}> => spread after style => 0 merge calls', () => {
    const output = transform(
      `function Card(props) { return <div style={{ color: 'red' }} {...props}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...props}')
    expect(output).toContain('color')
  })

  it('7. <div {...props} class="base"> => spread before class => 0 merge calls', () => {
    const output = transform(
      `function Card(props) { return <div {...props} class="base">{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...props}')
    expect(output).toContain('class="base"')
  })

  it('8. <div {...props} style={{color:"red"}}> => spread before style => 0 merge calls', () => {
    const output = transform(
      `function Card(props) { return <div {...props} style={{ color: 'red' }}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...props}')
    expect(output).toContain('color')
  })

  it('9. spread BETWEEN class and style => 0 merge calls', () => {
    const output = transform(
      `function Card(props) { return <div class="c" {...props} style={{ color: 'red' }}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...props}')
    expect(output).toContain('class="c"')
    expect(output).toContain('color')
  })

  it('10. spread + class + style + data + aria + onClick => 0 merge calls, all preserved', () => {
    const output = transform(
      `function Card(props) { return <div {...props} class="c" style={{ color: 'red' }} data-id="1" aria-label="x" onClick={props.onClick}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...props}')
    expect(output).toContain('class="c"')
    expect(output).toContain('color')
    expect(output).toContain('data-id="1"')
    expect(output).toContain('aria-label')
    expect(output).toContain('onClick={props.onClick}')
  })

  it('11. spread + class only (no style) => 0 merge calls', () => {
    const output = transform(
      `function Card(props) { return <div {...props} class="c">{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class="c"')
  })

  it('12. spread + style only (no class) => 0 merge calls', () => {
    const output = transform(
      `function Card(props) { return <div {...props} style={{ color: 'red' }}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('color')
  })
})

describe('multiple spreads => full skip', () => {
  it('13. two spreads {...a}{...b} => 0 merge calls, both preserved', () => {
    const output = transform(
      `function Card(props) { return <div {...defaults} {...props}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...defaults}')
    expect(output).toContain('{...props}')
  })

  it('14. three spreads surrounding class => 0 merge calls', () => {
    const output = transform(
      `function Card(props) { return <div {...a} {...b} class="c" {...c} {...d}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...a}')
    expect(output).toContain('{...b}')
    expect(output).toContain('{...c}')
    expect(output).toContain('{...d}')
    expect(output).toContain('class="c"')
  })

  it('15. duplicate identical spreads {...props}{...props} => 0 merge calls', () => {
    const output = transform(
      `function Card(props) { return <div {...props} {...props} class="c">{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class="c"')
  })

  it('16. spread of an object literal {...{a:1,b:2}} => 0 merge calls', () => {
    const output = transform(
      `function Card(props) { return <div {...{ a: 1, b: 2 }} class="c">{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class="c"')
  })
})

describe('spread source variants (rest/props/mergeProps/splitProps/combineProps) => skip', () => {
  it('17. spread {...props.rest} (member access source) => 0 merge calls', () => {
    const output = transform(
      `function Card(props) { return <div {...props.rest} class="c">{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...props.rest}')
    expect(output).toContain('class="c"')
  })

  it('18. spread {...rest} from rest props destructure => 0 merge calls', () => {
    const output = transform(
      `function Card(props) { const [state, set, rest] = splitProps(props, ["a"]); return <div {...rest} class="c">{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...rest}')
    expect(output).toContain('class="c"')
  })

  it('19. spread {...mergeProps(props, defaults)} (call expression source) => 0 merge calls', () => {
    const output = transform(
      `function Card(props) { return <div {...mergeProps(props, defaults)} class="c">{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class="c"')
  })

  it('20. spread {...mergeProps(...)} + explicit style => 0 merge calls', () => {
    const output = transform(
      `function Card(props) { return <div {...mergeProps({ class: "x" }, props)} style={{ color: 'red' }}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('color')
  })

  it('21. spread {...local} from splitProps local => 0 merge calls', () => {
    const output = transform(
      `function Card(props) { const [local, others] = splitProps(props, ["onClick"]); return <div {...others} class="c">{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...others}')
    expect(output).toContain('class="c"')
  })

  it('22. spread {...combineProps(...)} => 0 merge calls', () => {
    const output = transform(
      `function Card(props) { return <div {...combineProps(props, defaults, overrides)} class="c">{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('class="c"')
  })
})

describe('spread whose source object carries class/style keys => still skip (plugin inspects attributes, not object literals)', () => {
  it('23. spread of object literal containing class key => 0 merge calls', () => {
    const output = transform(
      `function Card(props) { const rest = { class: 'x', style: 'color: blue', placeholder: 'p' }; return <input {...rest} class="c" type="text" /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...rest}')
    expect(output).toContain('class="c"')
  })

  it('24. spread of object literal with computed class/style keys => 0 merge calls', () => {
    const output = transform(
      `function Card(props) { const rest = { ['class']: 'x', ['style']: 'color: blue' }; return <input {...rest} class="c" /> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...rest}')
    expect(output).toContain('class="c"')
  })

  it('25. spread of object literal with data-* and aria-* computed keys => 0 merge calls', () => {
    const output = transform(
      `function Card(props) { const rest = { ['data-x']: 1, ['aria-label']: 'y', ['class']: 'z' }; return <div {...rest} class="c">{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...rest}')
    expect(output).toContain('class="c"')
  })
})

describe('spread + classList / className / ref => full skip', () => {
  it('26. spread + classList + class + style => 0 merge calls, classList untouched', () => {
    const output = transform(
      `function Card(props) { return <div {...props.rest} class="c" classList={{ active: props.active }} style={{ color: 'red' }}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...props.rest}')
    expect(output).toContain('class="c"')
    expect(output).toContain('classList')
    expect(output).toContain('active')
    expect(output).toContain('color')
  })

  it('27. spread + className (React-compat) => 0 merge calls, className untouched', () => {
    const output = transform(
      `function Card(props) { return <div {...props} className="c">{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...props}')
    expect(output).toContain('className="c"')
  })

  it('28. spread + ref + onClick + tabIndex => 0 merge calls, all preserved', () => {
    const output = transform(
      `function Card(props) { return <div {...props} ref={props.ref} onClick={props.onClick} tabIndex={0}>{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...props}')
    expect(output).toContain('ref={props.ref}')
    expect(output).toContain('onClick={props.onClick}')
    expect(output).toContain('tabIndex={0}')
  })
})

describe('spread in function forms (arrow expression, arrow block, named)', () => {
  it('29. arrow function expression body with spread => 0 merge calls', () => {
    const output = transform(
      `const Card = (props) => <div {...props} class="c">{props.children}</div>`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...props}')
    expect(output).toContain('class="c"')
  })

  it('30. arrow function block body with spread => 0 merge calls', () => {
    const output = transform(
      `const Card = (props) => { return <div {...props} class="c">{props.children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...props}')
    expect(output).toContain('class="c"')
  })

  it('31. destructured props param + spread on root => 0 merge calls', () => {
    const output = transform(
      `function Card({ children, ...rest }) { return <div {...rest} class="c">{children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...rest}')
    expect(output).toContain('class="c"')
  })

  it('32. destructured props with defaults + spread => 0 merge calls', () => {
    const output = transform(
      `function Card({ children, ...rest } = {}) { return <div {...rest} class="c">{children}</div> }`,
    )
    expect(countMergeClassCalls(output)).toBe(0)
    expect(countMergeStyleCalls(output)).toBe(0)
    expect(output).not.toContain(RUNTIME)
    expect(output).toContain('{...rest}')
    expect(output).toContain('class="c"')
  })
})

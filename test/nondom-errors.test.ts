import { describe, expect, it } from 'vitest'
import { countMergeClassCalls, hasWarnCall, transform } from './_helpers'

describe('non-DOM root: capitalized tags (function declaration)', () => {
  it('injects warn on <Other/> root', () => {
    const output = transform('function Foo(props) { return <Other /> }')
    expect(hasWarnCall(output)).toBe(true)
  })

  it('injects warn on <Show> root', () => {
    const output = transform('function Foo(props) { return <Show>{props.children}</Show> }')
    expect(hasWarnCall(output)).toBe(true)
  })

  it('injects warn on <For> root', () => {
    const output = transform('function Foo(props) { return <For each={props.items}>{(item) => <li>{item}</li>}</For> }')
    expect(hasWarnCall(output)).toBe(true)
  })

  it('injects warn on <Switch> root', () => {
    const output = transform('function Foo(props) { return <Switch><Match when={props.x}>yes</Match></Switch> }')
    expect(hasWarnCall(output)).toBe(true)
  })

  it('injects warn on <Match> root', () => {
    const output = transform('function Foo(props) { return <Match when={props.x}>{props.children}</Match> }')
    expect(hasWarnCall(output)).toBe(true)
  })

  it('injects warn on <Portal> root', () => {
    const output = transform('function Foo(props) { return <Portal><div>{props.children}</div></Portal> }')
    expect(hasWarnCall(output)).toBe(true)
  })

  it('injects warn on <Suspense> root', () => {
    const output = transform('function Foo(props) { return <Suspense>{props.children}</Suspense> }')
    expect(hasWarnCall(output)).toBe(true)
  })

  it('injects warn on <ErrorBoundary> root', () => {
    const output = transform('function Foo(props) { return <ErrorBoundary>{props.children}</ErrorBoundary> }')
    expect(hasWarnCall(output)).toBe(true)
  })

  it('injects warn on <Dynamic> root', () => {
    const output = transform('function Foo(props) { return <Dynamic component={props.comp} /> }')
    expect(hasWarnCall(output)).toBe(true)
  })

  it('injects warn on <Card/> root', () => {
    const output = transform('function Foo(props) { return <Card title={props.title} /> }')
    expect(hasWarnCall(output)).toBe(true)
  })

  it('injects warn on <Button> root', () => {
    const output = transform('function Foo(props) { return <Button onClick={props.onClick}>Click</Button> }')
    expect(hasWarnCall(output)).toBe(true)
  })

  it('injects warn on <Tag> root', () => {
    const output = transform('function Foo(props) { return <Tag>{props.children}</Tag> }')
    expect(hasWarnCall(output)).toBe(true)
  })
})

describe('non-DOM root: capitalized tags (arrow expression body)', () => {
  it('injects warn on <Show/> root in arrow expression', () => {
    const output = transform('const Foo = (props) => <Show />')
    expect(hasWarnCall(output)).toBe(true)
  })

  it('injects warn on <Card/> root in arrow expression', () => {
    const output = transform('const Foo = (props) => <Card />')
    expect(hasWarnCall(output)).toBe(true)
  })

  it('injects warn on <For/> root in arrow expression', () => {
    const output = transform('const Foo = (props) => <For each={props.items} />')
    expect(hasWarnCall(output)).toBe(true)
  })

  it('injects warn on <Dynamic/> root in arrow expression', () => {
    const output = transform('const Foo = (props) => <Dynamic component={props.comp} />')
    expect(hasWarnCall(output)).toBe(true)
  })
})

describe('non-DOM root: capitalized tags (arrow block body)', () => {
  it('injects warn on <Button/> root in arrow block', () => {
    const output = transform('const Foo = (props) => { return <Button /> }')
    expect(hasWarnCall(output)).toBe(true)
  })

  it('injects warn on <Tag/> root in arrow block', () => {
    const output = transform('const Foo = (props) => { return <Tag /> }')
    expect(hasWarnCall(output)).toBe(true)
  })

  it('injects warn on <Portal/> root in arrow block', () => {
    const output = transform('const Foo = (props) => { return <Portal /> }')
    expect(hasWarnCall(output)).toBe(true)
  })

  it('injects warn on <ErrorBoundary/> root in arrow block', () => {
    const output = transform('const Foo = (props) => { return <ErrorBoundary /> }')
    expect(hasWarnCall(output)).toBe(true)
  })
})

describe('non-DOM root: capitalized tags (const function expression)', () => {
  it('injects warn on <Switch/> root in function expression', () => {
    const output = transform('const Foo = function (props) { return <Switch /> }')
    expect(hasWarnCall(output)).toBe(true)
  })

  it('injects warn on <Match/> root in function expression', () => {
    const output = transform('const Foo = function (props) { return <Match /> }')
    expect(hasWarnCall(output)).toBe(true)
  })

  it('injects warn on <Suspense/> root in function expression', () => {
    const output = transform('const Foo = function (props) { return <Suspense /> }')
    expect(hasWarnCall(output)).toBe(true)
  })

  it('injects warn on <Other/> root in function expression', () => {
    const output = transform('const Foo = function (props) { return <Other /> }')
    expect(hasWarnCall(output)).toBe(true)
  })
})

describe('non-DOM root: member expression tags', () => {
  it('injects warn on <Ui.Card/> root in arrow expression', () => {
    const output = transform('const Foo = (props) => <Ui.Card />')
    expect(hasWarnCall(output)).toBe(true)
  })

  it('injects warn on <Foo.Bar/> root in arrow expression', () => {
    const output = transform('const Comp = (props) => <Foo.Bar />')
    expect(hasWarnCall(output)).toBe(true)
  })

  it('injects warn on <Ui.Card/> root in function declaration', () => {
    const output = transform('function Foo(props) { return <Ui.Card /> }')
    expect(hasWarnCall(output)).toBe(true)
  })

  it('injects warn on <Foo.Bar/> root in function declaration', () => {
    const output = transform('function Foo(props) { return <Foo.Bar /> }')
    expect(hasWarnCall(output)).toBe(true)
  })

  it('injects warn on <Ui.Card/> root in const function expression', () => {
    const output = transform('const Foo = function (props) { return <Ui.Card /> }')
    expect(hasWarnCall(output)).toBe(true)
  })

  it('injects warn on <Foo.Bar/> root in const arrow block', () => {
    const output = transform('const Comp = (props) => { return <Foo.Bar /> }')
    expect(hasWarnCall(output)).toBe(true)
  })
})

describe('non-DOM root: fragment roots', () => {
  it('injects warn on <>...</> root in arrow expression', () => {
    const output = transform('const Foo = (props) => <> <span /> <span /> </>')
    expect(hasWarnCall(output)).toBe(true)
    expect(output).toMatch(/"Fragment"/)
  })

  it('injects warn on explicit <Fragment> root in arrow expression', () => {
    const output = transform('const Foo = (props) => <Fragment><span /></Fragment>')
    expect(hasWarnCall(output)).toBe(true)
    expect(output).toMatch(/"Fragment"/)
  })

  it('injects warn on <>...</> root in function declaration', () => {
    const output = transform('function Foo(props) { return <> <span /> <span /> </> }')
    expect(hasWarnCall(output)).toBe(true)
    expect(output).toMatch(/"Fragment"/)
  })

  it('injects warn on explicit <Fragment> root in function declaration', () => {
    const output = transform('function Foo(props) { return <Fragment><span /></Fragment> }')
    expect(hasWarnCall(output)).toBe(true)
    expect(output).toMatch(/"Fragment"/)
  })

  it('injects warn on <>...</> root in const function expression', () => {
    const output = transform('const Foo = function (props) { return <> <span /> <span /> </> }')
    expect(hasWarnCall(output)).toBe(true)
    expect(output).toMatch(/"Fragment"/)
  })

  it('injects warn on explicit <Fragment> root in const arrow block', () => {
    const output = transform('const Foo = (props) => { return <Fragment><span /></Fragment> }')
    expect(hasWarnCall(output)).toBe(true)
    expect(output).toMatch(/"Fragment"/)
  })
})

describe('non-DOM root: ternary with non-DOM branches', () => {
  it('injects warn when both ternary branches are non-DOM (Show / For)', () => {
    const output = transform('function Foo(props) { return props.x ? <Show /> : <For /> }')
    expect(hasWarnCall(output)).toBe(true)
  })

  it('injects warn when both ternary branches are non-DOM (Card / Button)', () => {
    const output = transform('function Foo(props) { return props.x ? <Card /> : <Button /> }')
    expect(hasWarnCall(output)).toBe(true)
  })

  it('injects warn when both ternary branches are member-expression tags (Ui.Card / Foo.Bar)', () => {
    const output = transform('function Foo(props) { return props.x ? <Ui.Card /> : <Foo.Bar /> }')
    expect(hasWarnCall(output)).toBe(true)
  })

  it('injects warn when both ternary branches are non-DOM (Other / Tag)', () => {
    const output = transform('function Foo(props) { return props.x ? <Other /> : <Tag /> }')
    expect(hasWarnCall(output)).toBe(true)
  })

  it('does not warn when ternary mixes DOM and non-DOM (div / Show)', () => {
    const output = transform('function Foo(props) { return props.x ? <div /> : <Show /> }')
    expect(hasWarnCall(output)).toBe(false)
    expect(countMergeClassCalls(output)).toBeGreaterThan(0)
  })

  it('does not warn when ternary mixes DOM and non-DOM (span / Card)', () => {
    const output = transform('function Foo(props) { return props.x ? <span /> : <Card /> }')
    expect(hasWarnCall(output)).toBe(false)
    expect(countMergeClassCalls(output)).toBeGreaterThan(0)
  })
})

describe('non-DOM root: logical expression with non-DOM', () => {
  it('injects warn on logical && with non-DOM (Card)', () => {
    const output = transform('function Foo(props) { return props.x && <Card /> }')
    expect(hasWarnCall(output)).toBe(true)
  })

  it('injects warn on logical || with non-DOM (ErrorBoundary)', () => {
    const output = transform('function Foo(props) { return props.x || <ErrorBoundary /> }')
    expect(hasWarnCall(output)).toBe(true)
  })
})

describe('non-DOM root: export styles', () => {
  it('injects warn on export const arrow returning <Show/>', () => {
    const output = transform('export const Foo = (props) => <Show />')
    expect(hasWarnCall(output)).toBe(true)
  })

  it('injects warn on export default function returning <For/>', () => {
    const output = transform('export default function Foo(props) { return <For /> }')
    expect(hasWarnCall(output)).toBe(true)
  })

  it('injects warn on export default arrow returning <Card/>', () => {
    const output = transform('export default (props) => <Card />')
    expect(hasWarnCall(output)).toBe(true)
  })

  it('injects warn on export default function returning <Ui.Card/>', () => {
    const output = transform('export default function Foo(props) { return <Ui.Card /> }')
    expect(hasWarnCall(output)).toBe(true)
  })
})

describe('non-DOM root: props parameter forms', () => {
  it('injects warn with assignment pattern props = {} returning <Suspense/>', () => {
    const output = transform('function Foo(props = {}) { return <Suspense /> }')
    expect(hasWarnCall(output)).toBe(true)
  })

  it('injects warn with single-letter param p returning <Portal/>', () => {
    const output = transform('function Foo(p) { return <Portal /> }')
    expect(hasWarnCall(output)).toBe(true)
  })

  it('injects warn with assignment pattern p = {} returning <Button/>', () => {
    const output = transform('function Foo(p = {}) { return <Button /> }')
    expect(hasWarnCall(output)).toBe(true)
  })

  it('injects warn with assignment pattern cfg = {} returning <Tag/>', () => {
    const output = transform('function Foo(cfg = {}) { return <Tag /> }')
    expect(hasWarnCall(output)).toBe(true)
  })
})

describe('non-DOM root errors: nested functions silently skip (no throw)', () => {
  it('does not throw when nested arrow returns <Card/> inside DOM wrapper', () => {
    const code = `
      function Wrapper(props) {
        const renderCard = () => <Card />
        return <div>{renderCard()}</div>
      }
    `
    expect(() => transform(code)).not.toThrow()
  })

  it('does not throw when nested map callback returns <Button/> inside DOM wrapper', () => {
    const code = `
      function Wrapper(props) {
        return <div>{props.items.map((item) => <Button item={item} />)}</div>
      }
    `
    expect(() => transform(code)).not.toThrow()
  })

  it('does not throw when nested function declaration returns <Show> inside DOM wrapper', () => {
    const code = `
      function Wrapper(props) {
        function Helper(p) {
          return <Show>{p.children}</Show>
        }
        return <div><Helper /></div>
      }
    `
    expect(() => transform(code)).not.toThrow()
  })

  it('does not throw when nested arrow returns a Fragment inside DOM wrapper', () => {
    const code = `
      function Wrapper(props) {
        const Items = () => <> <span /> <span /> </>
        return <div><Items /></div>
      }
    `
    expect(() => transform(code)).not.toThrow()
  })
})

describe('non-DOM root errors: no props param skips before throw check (no throw)', () => {
  it('does not throw with zero params and <Card/> root', () => {
    expect(() => transform('function Foo() { return <Card /> }')).not.toThrow()
  })

  it('does not throw with destructured params and <Button/> root', () => {
    expect(() => transform('function Foo({ title: t }) { return <Button /> }')).not.toThrow()
  })

  it('does not throw with destructured params + default and <Show/> root', () => {
    expect(() => transform('function Foo({ name: n } = {}) { return <Show /> }')).not.toThrow()
  })

  it('does not throw with zero-param arrow and <Portal/> root', () => {
    expect(() => transform('const Foo = () => <Portal />')).not.toThrow()
  })
})

describe('non-DOM root errors: DOM root with component children (no throw)', () => {
  it('does not throw when <div> root has <Card/> child', () => {
    expect(() => transform('function Foo(props) { return <div><Card /></div> }')).not.toThrow()
  })

  it('does not throw when <section> root has <Show> and <For> children', () => {
    const code = 'function Foo(props) { return <section><Show><For each={props.items}>{(item) => <li>{item}</li>}</For></Show></section> }'
    expect(() => transform(code)).not.toThrow()
  })

  it('does not throw when <ul> root has <For> child', () => {
    expect(() => transform('function Foo(props) { return <ul><For each={props.items}>{(item) => <li>{item.name}</li>}</For></ul> }')).not.toThrow()
  })

  it('does not throw when <main> root has <Suspense> child', () => {
    expect(() => transform('function Foo(props) { return <main><Suspense>{props.children}</Suspense></main> }')).not.toThrow()
  })
})

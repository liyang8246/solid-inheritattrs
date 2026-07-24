import { describe, expect, it } from 'vitest'
import { transform } from './_helpers'

describe('non-DOM root errors: capitalized tags (function declaration)', () => {
  it('throws on <Other/> root', () => {
    expect(() => transform('function Foo(props) { return <Other /> }')).toThrow()
  })

  it('throws on <Show> root', () => {
    expect(() => transform('function Foo(props) { return <Show>{props.children}</Show> }')).toThrow()
  })

  it('throws on <For> root', () => {
    expect(() => transform('function Foo(props) { return <For each={props.items}>{(item) => <li>{item}</li>}</For> }')).toThrow()
  })

  it('throws on <Switch> root', () => {
    expect(() => transform('function Foo(props) { return <Switch><Match when={props.x}>yes</Match></Switch> }')).toThrow()
  })

  it('throws on <Match> root', () => {
    expect(() => transform('function Foo(props) { return <Match when={props.x}>{props.children}</Match> }')).toThrow()
  })

  it('throws on <Portal> root', () => {
    expect(() => transform('function Foo(props) { return <Portal><div>{props.children}</div></Portal> }')).toThrow()
  })

  it('throws on <Suspense> root', () => {
    expect(() => transform('function Foo(props) { return <Suspense>{props.children}</Suspense> }')).toThrow()
  })

  it('throws on <ErrorBoundary> root', () => {
    expect(() => transform('function Foo(props) { return <ErrorBoundary>{props.children}</ErrorBoundary> }')).toThrow()
  })

  it('throws on <Dynamic> root', () => {
    expect(() => transform('function Foo(props) { return <Dynamic component={props.comp} /> }')).toThrow()
  })

  it('throws on <Card/> root', () => {
    expect(() => transform('function Foo(props) { return <Card title={props.title} /> }')).toThrow()
  })

  it('throws on <Button> root', () => {
    expect(() => transform('function Foo(props) { return <Button onClick={props.onClick}>Click</Button> }')).toThrow()
  })

  it('throws on <Tag> root', () => {
    expect(() => transform('function Foo(props) { return <Tag>{props.children}</Tag> }')).toThrow()
  })
})

describe('non-DOM root errors: capitalized tags (arrow expression body)', () => {
  it('throws on <Show/> root in arrow expression', () => {
    expect(() => transform('const Foo = (props) => <Show />')).toThrow()
  })

  it('throws on <Card/> root in arrow expression', () => {
    expect(() => transform('const Foo = (props) => <Card />')).toThrow()
  })

  it('throws on <For/> root in arrow expression', () => {
    expect(() => transform('const Foo = (props) => <For each={props.items} />')).toThrow()
  })

  it('throws on <Dynamic/> root in arrow expression', () => {
    expect(() => transform('const Foo = (props) => <Dynamic component={props.comp} />')).toThrow()
  })
})

describe('non-DOM root errors: capitalized tags (arrow block body)', () => {
  it('throws on <Button/> root in arrow block', () => {
    expect(() => transform('const Foo = (props) => { return <Button /> }')).toThrow()
  })

  it('throws on <Tag/> root in arrow block', () => {
    expect(() => transform('const Foo = (props) => { return <Tag /> }')).toThrow()
  })

  it('throws on <Portal/> root in arrow block', () => {
    expect(() => transform('const Foo = (props) => { return <Portal /> }')).toThrow()
  })

  it('throws on <ErrorBoundary/> root in arrow block', () => {
    expect(() => transform('const Foo = (props) => { return <ErrorBoundary /> }')).toThrow()
  })
})

describe('non-DOM root errors: capitalized tags (const function expression)', () => {
  it('throws on <Switch/> root in function expression', () => {
    expect(() => transform('const Foo = function (props) { return <Switch /> }')).toThrow()
  })

  it('throws on <Match/> root in function expression', () => {
    expect(() => transform('const Foo = function (props) { return <Match /> }')).toThrow()
  })

  it('throws on <Suspense/> root in function expression', () => {
    expect(() => transform('const Foo = function (props) { return <Suspense /> }')).toThrow()
  })

  it('throws on <Other/> root in function expression', () => {
    expect(() => transform('const Foo = function (props) { return <Other /> }')).toThrow()
  })
})

describe('non-DOM root errors: member expression tags', () => {
  it('throws on <Ui.Card/> root in arrow expression', () => {
    expect(() => transform('const Foo = (props) => <Ui.Card />')).toThrow()
  })

  it('throws on <Foo.Bar/> root in arrow expression', () => {
    expect(() => transform('const Comp = (props) => <Foo.Bar />')).toThrow()
  })

  it('throws on <Ui.Card/> root in function declaration', () => {
    expect(() => transform('function Foo(props) { return <Ui.Card /> }')).toThrow()
  })

  it('throws on <Foo.Bar/> root in function declaration', () => {
    expect(() => transform('function Foo(props) { return <Foo.Bar /> }')).toThrow()
  })

  it('throws on <Ui.Card/> root in const function expression', () => {
    expect(() => transform('const Foo = function (props) { return <Ui.Card /> }')).toThrow()
  })

  it('throws on <Foo.Bar/> root in const arrow block', () => {
    expect(() => transform('const Comp = (props) => { return <Foo.Bar /> }')).toThrow()
  })
})

describe('non-DOM root errors: fragment roots', () => {
  it('throws on <>...</> root in arrow expression', () => {
    expect(() => transform('const Foo = (props) => <> <span /> <span /> </>')).toThrow()
  })

  it('throws on explicit <Fragment> root in arrow expression', () => {
    expect(() => transform('const Foo = (props) => <Fragment><span /></Fragment>')).toThrow()
  })

  it('throws on <>...</> root in function declaration', () => {
    expect(() => transform('function Foo(props) { return <> <span /> <span /> </> }')).toThrow()
  })

  it('throws on explicit <Fragment> root in function declaration', () => {
    expect(() => transform('function Foo(props) { return <Fragment><span /></Fragment> }')).toThrow()
  })

  it('throws on <>...</> root in const function expression', () => {
    expect(() => transform('const Foo = function (props) { return <> <span /> <span /> </> }')).toThrow()
  })

  it('throws on explicit <Fragment> root in const arrow block', () => {
    expect(() => transform('const Foo = (props) => { return <Fragment><span /></Fragment> }')).toThrow()
  })
})

describe('non-DOM root errors: ternary with non-DOM branches', () => {
  it('throws when both ternary branches are non-DOM (Show / For)', () => {
    expect(() => transform('function Foo(props) { return props.x ? <Show /> : <For /> }')).toThrow()
  })

  it('throws when both ternary branches are non-DOM (Card / Button)', () => {
    expect(() => transform('function Foo(props) { return props.x ? <Card /> : <Button /> }')).toThrow()
  })

  it('throws when both ternary branches are member-expression tags (Ui.Card / Foo.Bar)', () => {
    expect(() => transform('function Foo(props) { return props.x ? <Ui.Card /> : <Foo.Bar /> }')).toThrow()
  })

  it('throws when both ternary branches are non-DOM (Other / Tag)', () => {
    expect(() => transform('function Foo(props) { return props.x ? <Other /> : <Tag /> }')).toThrow()
  })

  it('throws when ternary mixes DOM and non-DOM (div / Show)', () => {
    expect(() => transform('function Foo(props) { return props.x ? <div /> : <Show /> }')).toThrow()
  })

  it('throws when ternary mixes DOM and non-DOM (span / Card)', () => {
    expect(() => transform('function Foo(props) { return props.x ? <span /> : <Card /> }')).toThrow()
  })
})

describe('non-DOM root errors: logical expression with non-DOM', () => {
  it('throws on logical && with non-DOM (Card)', () => {
    expect(() => transform('function Foo(props) { return props.x && <Card /> }')).toThrow()
  })

  it('throws on logical || with non-DOM (ErrorBoundary)', () => {
    expect(() => transform('function Foo(props) { return props.x || <ErrorBoundary /> }')).toThrow()
  })
})

describe('non-DOM root errors: export styles', () => {
  it('throws on export const arrow returning <Show/>', () => {
    expect(() => transform('export const Foo = (props) => <Show />')).toThrow()
  })

  it('throws on export default function returning <For/>', () => {
    expect(() => transform('export default function Foo(props) { return <For /> }')).toThrow()
  })

  it('throws on export default arrow returning <Card/>', () => {
    expect(() => transform('export default (props) => <Card />')).toThrow()
  })

  it('throws on export default function returning <Ui.Card/>', () => {
    expect(() => transform('export default function Foo(props) { return <Ui.Card /> }')).toThrow()
  })
})

describe('non-DOM root errors: props parameter forms', () => {
  it('throws with assignment pattern props = {} returning <Suspense/>', () => {
    expect(() => transform('function Foo(props = {}) { return <Suspense /> }')).toThrow()
  })

  it('throws with single-letter param p returning <Portal/>', () => {
    expect(() => transform('function Foo(p) { return <Portal /> }')).toThrow()
  })

  it('throws with assignment pattern p = {} returning <Button/>', () => {
    expect(() => transform('function Foo(p = {}) { return <Button /> }')).toThrow()
  })

  it('throws with assignment pattern cfg = {} returning <Tag/>', () => {
    expect(() => transform('function Foo(cfg = {}) { return <Tag /> }')).toThrow()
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

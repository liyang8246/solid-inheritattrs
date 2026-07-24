import { describe, expect, it } from 'vitest'
import { transform } from '../blackbox/_helpers'

// f43 — Non-DOM roots that throw compile-time errors.
//
// Only top-level component functions throw when their root JSX is not a DOM
// element. A "non-DOM root" is any of:
//   - a capitalized tag (SolidJS built-in like <Show> or a user component)
//   - a JSXMemberExpression tag (<Foo.Bar>, <ui.Card>, <a.b.c>)
//   - a JSXFragment (<>...</>)
//
// For every case the error must: (a) be thrown, (b) mention "non-DOM" (or
// "Fragment" for an actual fragment root), (c) include the offending tag name,
// and (d) include the component name.

describe('f43 — non-DOM roots throw compile-time errors', () => {
  describe('built-in SolidJS components as root', () => {
    it('throws when <Show> is the root', () => {
      const code = 'function ShowRoot(props) { return <Show when={props.cond}>{props.children}</Show> }'
      expect(() => transform(code)).toThrow(/non-DOM/)
      expect(() => transform(code)).toThrow(/<Show>/)
      expect(() => transform(code)).toThrow(/Component "ShowRoot"/)
    })

    it('throws when <For> is the root', () => {
      const code = 'function ForRoot(props) { return <For each={props.items}>{(item) => item}</For> }'
      expect(() => transform(code)).toThrow(/non-DOM/)
      expect(() => transform(code)).toThrow(/<For>/)
      expect(() => transform(code)).toThrow(/Component "ForRoot"/)
    })

    it('throws when <Switch> is the root', () => {
      const code = 'function SwitchRoot(props) { return <Switch fallback={null}>{props.children}</Switch> }'
      expect(() => transform(code)).toThrow(/non-DOM/)
      expect(() => transform(code)).toThrow(/<Switch>/)
      expect(() => transform(code)).toThrow(/Component "SwitchRoot"/)
    })

    it('throws when <Match> is the root', () => {
      const code = 'function MatchRoot(props) { return <Match when={props.cond}>{props.children}</Match> }'
      expect(() => transform(code)).toThrow(/non-DOM/)
      expect(() => transform(code)).toThrow(/<Match>/)
      expect(() => transform(code)).toThrow(/Component "MatchRoot"/)
    })

    it('throws when <Index> is the root', () => {
      const code = 'function IndexRoot(props) { return <Index each={props.items}>{(item) => item}</Index> }'
      expect(() => transform(code)).toThrow(/non-DOM/)
      expect(() => transform(code)).toThrow(/<Index>/)
      expect(() => transform(code)).toThrow(/Component "IndexRoot"/)
    })

    it('throws when <ErrorBoundary> is the root', () => {
      const code = 'function Boundary(props) { return <ErrorBoundary fallback={null}>{props.children}</ErrorBoundary> }'
      expect(() => transform(code)).toThrow(/non-DOM/)
      expect(() => transform(code)).toThrow(/<ErrorBoundary>/)
      expect(() => transform(code)).toThrow(/Component "Boundary"/)
    })

    it('throws when <Dynamic> is the root', () => {
      const code = 'function DynamicRoot(props) { return <Dynamic component={props.comp} /> }'
      expect(() => transform(code)).toThrow(/non-DOM/)
      expect(() => transform(code)).toThrow(/<Dynamic>/)
      expect(() => transform(code)).toThrow(/Component "DynamicRoot"/)
    })

    it('throws when <Portal> is the root', () => {
      const code = 'function PortalRoot(props) { return <Portal mount={props.mount}>{props.children}</Portal> }'
      expect(() => transform(code)).toThrow(/non-DOM/)
      expect(() => transform(code)).toThrow(/<Portal>/)
      expect(() => transform(code)).toThrow(/Component "PortalRoot"/)
    })

    it('throws when <Suspense> is the root', () => {
      const code = 'function SuspenseRoot(props) { return <Suspense fallback={null}>{props.children}</Suspense> }'
      expect(() => transform(code)).toThrow(/non-DOM/)
      expect(() => transform(code)).toThrow(/<Suspense>/)
      expect(() => transform(code)).toThrow(/Component "SuspenseRoot"/)
    })
  })

  describe('user-defined capitalized components as root', () => {
    it('throws when <Card> is the root', () => {
      const code = 'const CardRoot = (props) => <Card title={props.title}>{props.children}</Card>'
      expect(() => transform(code)).toThrow(/non-DOM/)
      expect(() => transform(code)).toThrow(/<Card>/)
      expect(() => transform(code)).toThrow(/Component "CardRoot"/)
    })

    it('throws when <MyWidget> is the root', () => {
      const code = 'const WidgetRoot = function (props) { return <MyWidget data={props.data} /> }'
      expect(() => transform(code)).toThrow(/non-DOM/)
      expect(() => transform(code)).toThrow(/<MyWidget>/)
      expect(() => transform(code)).toThrow(/Component "WidgetRoot"/)
    })

    it('throws when <Header> is the root', () => {
      const code = 'export function HeaderRoot(props) { return <Header>{props.title}</Header> }'
      expect(() => transform(code)).toThrow(/non-DOM/)
      expect(() => transform(code)).toThrow(/<Header>/)
      expect(() => transform(code)).toThrow(/Component "HeaderRoot"/)
    })
  })

  describe('member expression tags as root', () => {
    it('throws when <Foo.Bar> is the root', () => {
      const code = 'function MemberRoot(props) { return <Foo.Bar class="c">{props.children}</Foo.Bar> }'
      expect(() => transform(code)).toThrow(/non-DOM/)
      expect(() => transform(code)).toThrow(/<Foo\.Bar>/)
      expect(() => transform(code)).toThrow(/Component "MemberRoot"/)
    })

    it('throws when <ui.Card> is the root', () => {
      const code = 'function UICardRoot(props) { return <ui.Card style={{ color: "red" }}>{props.children}</ui.Card> }'
      expect(() => transform(code)).toThrow(/non-DOM/)
      expect(() => transform(code)).toThrow(/<ui\.Card>/)
      expect(() => transform(code)).toThrow(/Component "UICardRoot"/)
    })

    it('throws when <a.b.c> is the root', () => {
      const code = 'function DeepMember(props) { return <a.b.c class="c">{props.children}</a.b.c> }'
      expect(() => transform(code)).toThrow(/non-DOM/)
      expect(() => transform(code)).toThrow(/<a\.b\.c>/)
      expect(() => transform(code)).toThrow(/Component "DeepMember"/)
    })
  })

  describe('fragments as root', () => {
    it('throws for a <>...</> fragment root with the Fragment wording', () => {
      const code = 'function FragRoot(props) { return <>{props.a}{props.b}</> }'
      expect(() => transform(code)).toThrow(/Fragment/)
      expect(() => transform(code)).toThrow(/Component "FragRoot"/)
    })

    it('throws for a <Fragment> element root as a non-DOM component (not a fragment)', () => {
      // <Fragment> (capitalized) is a plain JSXElement, NOT a JSXFragment.
      // It is treated as a non-DOM component tag and reported with <Fragment>.
      const code = 'function FragElementRoot(props) { return <Fragment>{props.children}</Fragment> }'
      expect(() => transform(code)).toThrow(/non-DOM/)
      expect(() => transform(code)).toThrow(/<Fragment>/)
      expect(() => transform(code)).toThrow(/Component "FragElementRoot"/)
    })
  })

  describe('mixed DOM and non-DOM roots in ternary', () => {
    it('throws when the alternate branch of a ternary is a non-DOM <Show>', () => {
      const code = 'function MixedA(props) { return props.cond ? <div class="a" /> : <Show /> }'
      expect(() => transform(code)).toThrow(/non-DOM/)
      expect(() => transform(code)).toThrow(/<Show>/)
      expect(() => transform(code)).toThrow(/Component "MixedA"/)
    })

    it('throws when the consequent branch of a ternary is a non-DOM <Show>', () => {
      const code = 'function MixedB(props) { return props.cond ? <Show /> : <div class="a" /> }'
      expect(() => transform(code)).toThrow(/non-DOM/)
      expect(() => transform(code)).toThrow(/<Show>/)
      expect(() => transform(code)).toThrow(/Component "MixedB"/)
    })

    it('throws with both tag names when both ternary branches are non-DOM', () => {
      const code = 'function BothNonDom(props) { return props.cond ? <Show /> : <For /> }'
      expect(() => transform(code)).toThrow(/non-DOM/)
      expect(() => transform(code)).toThrow(/<Show>/)
      expect(() => transform(code)).toThrow(/<For>/)
      expect(() => transform(code)).toThrow(/Component "BothNonDom"/)
    })
  })
})

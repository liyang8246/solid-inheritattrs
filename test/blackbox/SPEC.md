# solid-attr-forward — Blackbox Test Spec

## What this plugin does

This is a Babel plugin for SolidJS. Its purpose: when a SolidJS component
receives `class` or `style` as props from a parent component, the plugin
automatically ensures those props are merged onto the component's **root DOM
element** (the top-level JSX element returned by the component function).

SolidJS does NOT have Vue's `inheritAttrs` — class/style passed to a child
component are just regular props that do nothing unless the child explicitly
forwards them. This plugin automates that forwarding at compile time.

**Only `class` and `style` are forwarded. No other attributes.**

### Merge behavior

- **class**: incoming `props.class` is **appended after** the original class.
  Example: `class="card"` + `props.class="highlight"` → `"card highlight"`.
- **style**: incoming `props.style` is **merged** with the original. If the
  same property exists in both, the incoming value **overrides** the original.
  Example: `style={{ color: 'red' }}` + `props.style={{ color: 'blue' }}`
  → `{ color: 'blue' }`.

### Root DOM element

The root DOM element is the top-level JSX element returned by the component
function. It must be a **lowercase tag** (DOM element like `<div>`, `<span>`,
`<button>`).

### Non-DOM roots throw errors

If the root element is **NOT** a DOM element, the plugin **throws a
compile-time error**. This includes:

- **SolidJS components** as root: `<Show>`, `<For>`, `<Switch>`, `<Match>`,
  `<Index>`, `<ErrorBoundary>`, `<Dynamic>`, `<Portal>`, `<Suspense>`, etc.
- **User-defined components** as root: `<Card>`, `<Tag>`, `<Box>`, etc.
  (any capitalized tag name)
- **Fragments**: `<>...</>` and `<Fragment>`

The error message includes the component name and the problematic tag name.
The user must restructure the component to return a DOM element, or manually
forward `props.class`/`props.style`.

### What "root DOM element" means

The root DOM element is the top-level JSX element returned by the component
function. This could be:
- A direct return: `return <div .../>`
- An arrow function expression body: `(props) => <div .../>`
- A ternary: `return cond ? <A/> : <B/>` (both branches are root elements)
- A logical expression: `return cond && <Comp/>`

If ANY branch is a non-DOM element (component or Fragment), the plugin throws.

### Test harness

```ts
import { describe, expect, it } from 'vitest'
import { transform } from './_helpers'

// transform() takes source code, returns transformed output string
// transform() THROWS if the plugin encounters a non-DOM root
const output = transform(`function Card(props) { return <div class="card">{props.children}</div> }`)

// For components with non-DOM roots, use expect-to-throw:
expect(() => transform(`function Card(props) { return <Show>...</Show> }`)).toThrow(/non-DOM/)
```

### How to write tests

- Call `transform(code)` with SolidJS component source code
- For DOM roots: assert on the output string using `toContain`, `not.toContain`, `toMatch`, etc.
- For non-DOM roots (components, Fragments): use `expect(() => transform(code)).toThrow()`
- Each test should have a clear `describe` block and descriptive `it` names

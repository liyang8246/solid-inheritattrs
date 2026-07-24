# @liyang8246/solid-inheritattrs

Vite plugin for SolidJS that automatically forwards `class` and `style` from parent components to child components' root DOM element — similar to Vue's `inheritAttrs`.

**Only `class` and `style` are forwarded.** Non-DOM roots (components, Fragments) throw compile-time errors so you know immediately.

## Problem

In SolidJS, when you pass `class` or `style` to a child component, they become regular props — they are **not** automatically applied to the child's root DOM element. Component authors must manually forward them:

```tsx
// Without this plugin — manual forwarding required
function Card(props) {
  return (
    <div class={`card ${props.class ?? ''}`} style={props.style}>
      {props.children}
    </div>
  )
}

// Parent usage
<Card class="highlight" style={{ color: 'red' }} />
```

## Solution

This plugin transforms component definitions at compile time (before Solid's JSX compiler runs), automatically merging `props.class` and `props.style` onto the root DOM element:

```tsx
// After plugin transform — automatic forwarding
function Card(props) {
  return (
    <div class={mergeClass('card', props.class)} style={mergeStyle(undefined, props.style)}>
      {props.children}
    </div>
  )
}

// Parent just works — no child changes needed
<Card class="highlight" style={{ color: 'red' }} />
```

### Merge behavior

- **class**: `props.class` is **appended after** the original class string.
  `class="card"` + `props.class="highlight"` → `"card highlight"`
- **style**: `props.style` is **merged** with the original. Same-named properties are **overridden** by incoming.
  `style={{ color: 'red' }}` + `props.style={{ color: 'blue' }}` → `{ color: 'blue' }`

### Non-DOM roots throw

If a component returns a non-DOM root (a capitalized component like `<Show>`, `<For>`, `<Portal>`, or a `<>...</>` Fragment), the plugin throws a descriptive compile-time error:

```
[solid-inheritattrs] Component "Card" has non-DOM root element(s): <Show>.
class/style can only be forwarded to DOM elements (lowercase tags like <div>, <span>).
Restructure the component to return a DOM element, or manually forward props.class/props.style.
```

## Compatibility with props utilities

This plugin automatically forwards `props.class` and `props.style` to the root DOM element. Since that work is already handled, **do not** use `splitProps` or `mergeProps` to extract `class`/`style` — it's unnecessary and causes double-counting (the same value gets merged twice).

```tsx
// ❌ Don't do this — splitProps on class/style is redundant
function Card(props) {
  const [local, others] = splitProps(props, ['class', 'style'])
  return <div class={local.class} style={local.style}>{others.children}</div>
}
// Output: mergeClass(local.class, props.class)
// local.class IS props.class (via splitProps proxy) → "highlight highlight"

// ✅ Do this — let the plugin handle it
function Card(props) {
  const [local, others] = splitProps(props, ['onClick', 'disabled']) // other props are fine
  return <div class="base">{others.children}</div>
}
// Output: mergeClass("base", props.class) → "base highlight"
```

The same applies to `mergeProps`, [`@solid-primitives/props`](https://www.npmjs.com/package/@solid-primitives/props) `combineProps`, and [`@solid-primitives/destructure`](https://www.npmjs.com/package/@solid-primitives/destructure) — none of these should be used to manage `class`/`style` in components covered by this plugin.

[`solid-undestructure`](https://github.com/microdev1/solid-undestructure) is fully compatible: it rewrites destructured `class`/`style` back to `_props.class`/`_props.style`, which triggers the plugin's skip rule (already forwarded), so no double transform occurs.

## Install

```bash
pnpm add -D @liyang8246/solid-inheritattrs
```

## Usage

```ts
import { solidInheritAttrs } from '@liyang8246/solid-inheritattrs'
// vite.config.ts
import { defineConfig } from 'vite'
import solid from 'vite-plugin-solid'

export default defineConfig({
  plugins: [
    solidInheritAttrs(), // must come before solid()
    solid(),
  ],
})
```

## License

MIT

# @liyang8246/solid-inheritattrs

Vite plugin for SolidJS that automatically forwards `class` and `style` to child components' root DOM element — like Vue's `inheritAttrs`.

## Install

```bash
pnpm add -D @liyang8246/solid-inheritattrs
```

## Usage

```ts
// vite.config.ts
import { solidInheritAttrs } from '@liyang8246/solid-inheritattrs'
import { defineConfig } from 'vite'
import solid from 'vite-plugin-solid'

export default defineConfig({
  plugins: [
    solidInheritAttrs(), // must come before solid()
    solid(),
  ],
})
```

That's it — `class` and `style` now auto-forward to every component's root DOM element.

## How it works

```tsx
// You write
function Card(props) {
  return <div class="card">{props.children}</div>
}
<Card class="highlight" />

// Plugin transforms to
function Card(props) {
  return <div class={mergeClass('card', props.class)}>{props.children}</div>
}
// → "card highlight"
```

- **class**: `props.class` appended after original. `"card"` + `"highlight"` → `"card highlight"`
- **style**: merged, incoming overrides same-named properties. `{ color: 'red' }` + `{ color: 'blue' }` → `{ color: 'blue' }`

Non-DOM roots (components, Fragments) throw compile-time errors.

## Compatibility

Don't use `splitProps`/`mergeProps`/`combineProps`/`destructure` on `class` or `style` — the plugin already handles forwarding, and double-processing causes duplicate values. Using them for other props is fine.

[`solid-undestructure`](https://github.com/microdev1/solid-undestructure) is fully compatible.

## License

MIT

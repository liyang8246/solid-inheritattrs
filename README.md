# @liyang8246/solid-attr-forward

Vite plugin for SolidJS that automatically forwards `class` and `style` attributes from parent components to child components' root elements — similar to Vue's `inheritAttrs`.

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

This plugin transforms component definitions at compile time (before Solid's JSX compiler runs), automatically merging `props.class` and `props.style` onto the root element:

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

## Install

```bash
pnpm add -D @liyang8246/solid-attr-forward
```

## Usage

```ts
import { solidAttrForward } from '@liyang8246/solid-attr-forward'
// vite.config.ts
import { defineConfig } from 'vite'
import solid from 'vite-plugin-solid'

export default defineConfig({
  plugins: [
    solidAttrForward(), // must come before solid()
    solid(),
  ],
})
```

### Options

```ts
solidAttrForward({
  /** Attributes to forward (default: ['class', 'style']) */
  attributes: ['class', 'style'],
})
```

## License

MIT

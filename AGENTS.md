# solid-inheritattrs

Vite plugin for SolidJS that automatically forwards `class` and `style` from parent components to child components' root DOM element — similar to Vue's `inheritAttrs`. Runs a Babel transform **before** Solid's JSX compiler.

**Only `class` and `style` are forwarded. No other attributes. Non-DOM roots throw compile-time errors.**

## Commands

```bash
pnpm install          # install deps (pnpm only)
pnpm build            # tsdown → dist/ (ESM + dts)
pnpm test             # vitest --run (246 tests)
pnpm typecheck        # tsc --noEmit
pnpm lint             # eslint .
pnpm lint:fix         # eslint . --fix
```

**CI verification order**: `typecheck → lint → test → build`

## Architecture

Single-package library, not a monorepo.

- **`src/index.ts`** — Vite plugin entry. Exports `solidInheritAttrs()` with `enforce: 'pre'`. Uses `@babel/core`'s `transformSync` with `babelrc: false` / `configFile: false` to avoid picking up the user's babel config. Re-exports `mergeClass` / `mergeStyle` from runtime.
- **`src/babel-plugin.ts`** — Babel plugin. Visits `FunctionDeclaration | FunctionExpression | ArrowFunctionExpression`, detects props parameter (identifier or `AssignmentPattern`), finds root JSX element(s) in return, injects `mergeClass` / `mergeStyle` calls. Injects runtime import at `Program.exit` via `generateUidIdentifier` (conflict-safe). Throws compile-time errors for non-DOM roots (only top-level component functions).
- **`src/runtime.ts`** — Runtime helper exported at `./runtime` subpath. `mergeClass` appends incoming after base; `mergeStyle` merges with incoming overriding same-named properties.
- **`test/babel-plugin.test.ts`** — 10 original tests.
- **`test/blackbox/`** — 23 blackbox test files (236 tests), written by 32 fixer agents without seeing implementation. Covers: basic forwarding, edge cases (destructuring, non-standard param names, early returns, fragments, non-DOM roots), and mega real-world components (Modal, Form, DataTable, Layout).

## Key Conventions

- **Only class and style**: The plugin hardcodes `ATTRIBUTES = ['class', 'style']`. No options to customize. Never add other attributes.
- **Plugin ordering**: `solidInheritAttrs()` must appear **before** `solid()` in the Vite plugins array. The plugin uses `enforce: 'pre'` and operates on raw JSX before Solid compiles it to DOM expressions.
- **DOM-only forwarding**: Only lowercase tag names (`<div>`, `<span>`, `<button>`) are DOM elements. Capitalized tags (`<Show>`, `<For>`, `<Card>`, `<Tag>`) are components — forwarding to them is meaningless and the plugin throws.
- **Non-DOM root errors**: If a top-level component function returns a non-DOM root (component or Fragment), the plugin throws a descriptive error with the component name and offending tag. Only top-level functions throw — nested functions (map callbacks, render helpers) silently skip non-DOM roots.
- **Runtime import path**: `@liyang8246/solid-inheritattrs/runtime` — hardcoded in `babel-plugin.ts` as `RUNTIME_SPECIFIER`. If the package name changes, update both this constant and `package.json` exports.
- **Unique identifiers**: Helpers use `path.scope.generateUidIdentifier('mergeClass')` to avoid naming collisions with user code. Never hardcode identifier names in the visitor.
- **Skip rules**: Do NOT transform a root element if it has a `JSXSpreadAttribute` (user is manually managing props) or if the existing `class`/`style` value already contains a `props.class` / `props.style` member access (already forwarded).
- **Root element detection**: Handles direct JSXElement returns, ternary (`cond ? <A/> : <B/>`), and logical (`cond && <Comp/>`) patterns. Does NOT traverse into nested functions — only direct return statements of the component function.
- **Merge order**: `mergeClass(base, incoming)` — incoming appended after base. `mergeStyle(base, incoming)` — incoming overrides same-named properties.

## Toolchain Quirks

- **Babel JSX parsing**: `transformSync` needs `parserOpts: { plugins: ['jsx', 'typescript'] }` — no `@babel/preset-react` or `@babel/plugin-syntax-jsx` dependency required. The `typescript` parser plugin is only added for `.tsx` / `.ts` files.
- **Babel type guards**: `t.isArrowFunctionExpression(node)` etc. do NOT narrow `t.Node` to specific node types when imported via `@babel/core`'s `types` export. Use `any` for node parameters in helper functions (see `findRootJSXElements`, `collectJSXFromNode`, `containsMemberAccess`).
- **AST traversal without `@babel/traverse`**: `containsMemberAccess` uses `t.VISITOR_KEYS` to recursively walk child nodes instead of importing `@babel/traverse` directly. Keeps the dependency surface minimal.
- **ESM-only**: `"type": "module"` in package.json. All imports use ESM syntax. `tsdown` outputs `.mjs` only.
- **antfu eslint**: `type: 'lib'`, 2-space indent, single quotes, no semicolons. `jsonc: false`, `yaml: false`.

## Code Style

- Single quotes, no semicolons, 2-space indent (enforced by `@antfu/eslint-config`)
- `import type` for type-only imports
- Functions: camelCase (`mergeClass`, `findRootJSXElements`)
- No `any` in public API; `any` acceptable in internal babel helper functions where type narrowing fails
- Prefer early returns and guard clauses

## Git Workflow

- Branch from `main`
- Commit messages: conventional format (`feat:`, `fix:`, `refactor:`, `docs:`, `test:`, `chore:`)
- Run `pnpm lint` and `pnpm test` before committing

## Boundaries

- **Never** edit `dist/` — generated by `tsdown`, always rebuild
- **Never** change `RUNTIME_SPECIFIER` in `babel-plugin.ts` without updating `package.json` exports and `tsdown.config.ts` entry
- **Never** remove `babelrc: false` / `configFile: false` from the `transformSync` call — without these, Babel picks up the user's project-level babel config (which may include `babel-preset-solid`), causing double compilation
- **Never** run the plugin without `enforce: 'pre'` — it must transform JSX before `vite-plugin-solid` sees it
- **Never** add configurable attributes — only `class` and `style`, hardcoded

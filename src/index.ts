import type {} from 'solid-js'
import type { Plugin } from 'vite'
import { transformSync } from '@babel/core'
import solidInheritAttrsBabelPlugin from './babel-plugin'

export { mergeClass, mergeStyle } from './runtime'

/**
 * Module augmentation: adds `class` and `style` to every SolidJS component's
 * props automatically — no manual declaration needed.
 *
 * Activated when the plugin is imported (vite.config.ts).
 * Works like Vue's `inheritAttrs`: `<MyButton class="extra" />` is type-safe
 * even though `MyButton`'s props type doesn't list `class`.
 */
declare module 'solid-js' {
  // eslint-disable-next-line ts/no-namespace -- JSX is a namespace in solid-js, must augment as namespace
  namespace JSX {
    interface IntrinsicAttributes {
      class?: string
      style?: string | Record<string, string | number>
    }
  }
}

export function solidInheritAttrs(): Plugin {
  return {
    name: 'solid-inheritattrs',
    enforce: 'pre',
    transform(code, id) {
      if (!/\.[jt]sx$/.test(id))
        return null

      if (/[/\\]node_modules[/\\]/.test(id))
        return null

      const isTSX = id.endsWith('.tsx') || id.endsWith('.ts')

      const result = transformSync(code, {
        plugins: [solidInheritAttrsBabelPlugin],
        parserOpts: {
          plugins: ['jsx', ...(isTSX ? (['typescript'] as const) : [])],
        },
        sourceMaps: true,
        filename: id,
        babelrc: false,
        configFile: false,
      })

      if (!result || !result.code)
        return null

      return {
        code: result.code,
        map: result.map ?? undefined,
      }
    },
  }
}

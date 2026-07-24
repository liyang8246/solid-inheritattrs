import type { Plugin } from 'vite'
import { transformSync } from '@babel/core'
import solidInheritAttrsBabelPlugin from './babel-plugin'

export { mergeClass, mergeStyle } from './runtime'

export function solidInheritAttrs(): Plugin {
  return {
    name: 'solid-inheritattrs',
    enforce: 'pre',
    transform(code, id) {
      if (!/\.[jt]sx$/.test(id))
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

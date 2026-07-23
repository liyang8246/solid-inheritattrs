import type { Plugin } from 'vite'
import type { SolidAttrForwardBabelOptions } from './babel-plugin'
import { transformSync } from '@babel/core'
import solidAttrForwardBabelPlugin from './babel-plugin'

export { mergeClass, mergeStyle } from './runtime'

export interface SolidAttrForwardOptions {
  /** Attributes to forward (default: ['class', 'style']) */
  attributes?: Array<'class' | 'style'>
}

export function solidAttrForward(options: SolidAttrForwardOptions = {}): Plugin {
  const { attributes = ['class', 'style'] as Array<'class' | 'style'> } = options

  return {
    name: 'solid-attr-forward',
    enforce: 'pre',
    transform(code, id) {
      if (!/\.[jt]sx$/.test(id))
        return null

      const isTSX = id.endsWith('.tsx') || id.endsWith('.ts')

      const result = transformSync(code, {
        plugins: [
          [solidAttrForwardBabelPlugin, { attributes } satisfies SolidAttrForwardBabelOptions],
        ],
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

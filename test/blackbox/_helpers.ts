import { transformSync } from '@babel/core'
import solidAttrForwardBabelPlugin from '../../src/babel-plugin'

/**
 * Transform source code through the solid-attr-forward babel plugin.
 * Returns the transformed output as a string.
 * Throws if the plugin encounters a non-DOM root element.
 */
export function transform(code: string): string {
  const result = transformSync(code, {
    plugins: [solidAttrForwardBabelPlugin],
    parserOpts: {
      plugins: ['jsx', 'typescript'],
    },
    filename: 'test.tsx',
    babelrc: false,
    configFile: false,
  })
  return result?.code ?? ''
}

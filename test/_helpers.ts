import { transformSync } from '@babel/core'
import solidInheritAttrsBabelPlugin from '../src/babel-plugin'

export const RUNTIME = '@liyang8246/solid-inheritattrs/runtime'

/**
 * Transform source code through the solid-inheritattrs babel plugin.
 * Returns the transformed output as a string.
 */
export function transform(code: string): string {
  const result = transformSync(code, {
    plugins: [solidInheritAttrsBabelPlugin],
    parserOpts: {
      plugins: ['jsx', 'typescript'],
    },
    filename: 'test.tsx',
    babelrc: false,
    configFile: false,
  })
  return result?.code ?? ''
}

export function countMergeClassCalls(output: string): number {
  return (output.match(/_mergeClass\s*\(/g) ?? []).length
}

export function countMergeStyleCalls(output: string): number {
  return (output.match(/_mergeStyle\s*\(/g) ?? []).length
}

export function countRuntimeImports(output: string): number {
  return (output.match(/@liyang8246\/solid-inheritattrs\/runtime/g) ?? []).length
}

export function hasWarnCall(output: string): boolean {
  return /warnNonDomRoot\s*\(/.test(output)
}

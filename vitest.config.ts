import { fileURLToPath, URL } from 'node:url'
import solid from 'vite-plugin-solid'
import { defineConfig } from 'vitest/config'
import { solidInheritAttrs } from './src/index'

export default defineConfig({
  plugins: [
    solidInheritAttrs(),
    solid({ hot: false }),
  ],
  resolve: {
    alias: [
      { find: '@liyang8246/solid-inheritattrs/runtime', replacement: fileURLToPath(new URL('./src/runtime.ts', import.meta.url)) },
      { find: '@liyang8246/solid-inheritattrs', replacement: fileURLToPath(new URL('./src/index.ts', import.meta.url)) },
    ],
  },
  test: {
    environment: 'jsdom',
  },
})

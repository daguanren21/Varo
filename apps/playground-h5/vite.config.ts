import { resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { attachmentDemoPlugin } from './scripts/attachment-demo.ts'

const root = import.meta.dirname

export default defineConfig({
  plugins: [vue(), tailwindcss(), attachmentDemoPlugin()],
  server: {
    host: '127.0.0.1',
    port: 5175,
    strictPort: true,
  },
  resolve: {
    alias: [
      {
        find: '@varo-ui/h5/source/style.css',
        replacement: resolve(root, '../../packages/ui-h5/src/style.css'),
      },
      {
        find: '@varo-ui/ai',
        replacement: resolve(root, '../../packages/agent-core/src/index.ts'),
      },
      {
        find: '@varo/hooks',
        replacement: resolve(root, '../../packages/hooks/src/index.ts'),
      },
      {
        find: '@varo-ui/headless',
        replacement: resolve(root, '../../packages/primitives-core/src/index.ts'),
      },
      {
        find: '@varo/primitives-h5',
        replacement: resolve(root, '../../packages/primitives-h5/src/index.ts'),
      },
      {
        find: '@varo/shared',
        replacement: resolve(root, '../../packages/shared/src/index.ts'),
      },
      {
        find: '@varo-ui/theme',
        replacement: resolve(root, '../../packages/theme/src/index.ts'),
      },
      {
        find: '@varo/utils',
        replacement: resolve(root, '../../packages/utils/src/index.ts'),
      },
      {
        find: '@varo-ui/h5/primitives',
        replacement: resolve(root, '../../packages/ui-h5/src/primitives.ts'),
      },
      {
        find: '@varo-ui/h5',
        replacement: resolve(root, '../../packages/ui-h5/src/index.ts'),
      },
    ],
  },
})

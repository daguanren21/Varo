import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { createVitePlugins, createWebStylePlugins, StylexSession } from 'weapp-stylex/compiler'

const session = new StylexSession({ target: 'web' })
export default defineConfig({
  plugins: [
    ...createVitePlugins(session, { emitStyles: false }),
    vue(),
    tailwindcss(),
    ...createWebStylePlugins(session, { transformCss: css => css }),
  ],
})

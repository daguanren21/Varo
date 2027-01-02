import { resolve } from 'node:path'
import { createStylex } from 'weapp-stylex/weapp-vite'
import { defineConfig } from 'weapp-vite/config'

const react = process.env.VARO_KIT_TARGET === 'weapp-react'
const stylex = createStylex()
export default defineConfig({
  plugins: stylex.vitePlugins,
  define: { window: 'undefined', process: 'undefined', setImmediate: 'undefined' },
  weapp: {
    srcRoot: 'src',
    platform: 'weapp',
    ...(react
      ? { react: { renderMode: 'dynamic', compiler: false } }
      : { vue: { enable: true }, styles: [{ source: 'ui-kit.css', include: 'app.vue' }] }),
    compilerPlugins: [stylex.compilerPlugin],
    tailwindcss: {
      appType: 'weapp-vite',
      cssEntries: [resolve(import.meta.dirname, 'src/ui-kit.css')],
      cssOptions: { cssPreflight: false, rem2rpx: true, cssRemoveActivePseudoClass: true },
      ignoreCallExpressionIdentifiers: ['cn'],
      logLevel: 'warn',
    },
    mcp: { enabled: false, autoStart: false },
  },
})

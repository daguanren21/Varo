import { varoReactHosts } from '@varo-ui/react/weapp-vite'
import { defineConfig } from 'weapp-vite/config'

export default defineConfig({
  // Select React's native error-reporting and timer paths, not DOM or Node bridges.
  define: { window: 'undefined', process: 'undefined', setImmediate: 'undefined' },
  build: {
    cssMinify: true,
    rolldownOptions: {
      output: {
        minify: {
          compress: true,
          mangle: false,
          codegen: { removeWhitespace: false, legalComments: 'inline' },
        },
      },
    },
  },
  weapp: {
    srcRoot: 'src',
    platform: 'weapp',
    react: { renderMode: 'dynamic', compiler: false },
    appPrelude: {
      mode: 'usage',
      webRuntime: { targets: ['performance', 'AbortController'] },
    },
    compilerPlugins: [varoReactHosts({ maxDepth: 8 })],
    mcp: { enabled: false, autoStart: false },
  },
})

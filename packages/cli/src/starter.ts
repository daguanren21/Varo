import type { RegistryInstallPlan } from './index.ts'
import type { KitStyle, KitTarget } from './project.ts'
import { readFileSync } from 'node:fs'

// The Registry determines which packages to install. Pin the toolchains tested by
// the isolated consumers, keeping the public headless package on the CLI release.
const versions: Record<string, string> = {
  '@pandacss/dev': '2.7.0',
  '@pandacss/preset-base': '2.7.0',
  '@pandacss/preset-panda': '2.7.0',
  '@tailwindcss/vite': '4.3.5',
  '@types/react': '19.3.4',
  '@vitejs/plugin-vue': '6.1.2',
  '@weapp-tailwindcss/merge': '2.2.7',
  '@weapp-vite/react': '0.6.2',
  'clsx': '2.1.1',
  'miniprogram-api-typings': '5.3.2',
  'postcss': '8.5.35',
  'react': '19.3.1',
  'react-reconciler': '0.34.0',
  'tailwind-merge': '3.7.3',
  'tailwindcss': '4.3.5',
  'typescript': '6.0.3',
  'vite': '8.4.6',
  'vue': '3.5.48',
  'weapp-pandacss': '2.4.2',
  'weapp-stylex': '0.3.2',
  'weapp-tailwindcss': '5.8.3',
  'weapp-vite': '7.15.0',
  'wevu': '7.15.0',
}

function pinned(names: string[]) {
  return Object.fromEntries(names.map((name) => {
    if (name === '@varo-ui/headless') {
      const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
      return [name, version]
    }
    if (!Object.hasOwn(versions, name)) { throw new Error(`Missing starter dependency version: ${name}`) }
    return [name, versions[name]]
  }))
}

function json(value: unknown) {
  return `${JSON.stringify(value, null, 2)}\n`
}

function pandaFiles(target: KitTarget): Record<string, string> {
  const options = target === 'h5'
    ? '{ target: \'web\' }'
    : '{ units: { rules: [{ from: \'rem\', to: \'rpx\', factor: 32 }] } }'
  return {
    'panda.config.ts': `import { defineConfig } from '@pandacss/dev'
import { weappPanda } from 'weapp-pandacss/panda'

export default defineConfig({
  plugins: [weappPanda()],
  polyfill: false,
  presets: ['@pandacss/preset-base', '@pandacss/preset-panda'],
  preflight: false,
  include: ['./src/**/*.{js,jsx,ts,tsx,vue}'],
  exclude: ['./src/styled-system/**'],
  outdir: 'src/styled-system',
  importMap: '#styled-system',
  outExtension: 'mjs',
  forceImportExtension: true,
})
`,
    'postcss.config.cjs': `module.exports = {
  plugins: {
    'weapp-pandacss/postcss': ${options},
  },
}
`,
  }
}

function compilerConfig(target: KitTarget, tailwind: boolean, stylex: boolean, entry: string) {
  if (target === 'h5') {
    return [
      tailwind && 'import tailwindcss from \'@tailwindcss/vite\'',
      'import vue from \'@vitejs/plugin-vue\'',
      'import { defineConfig } from \'vite\'',
      stylex && 'import { createVitePlugins, createWebStylePlugins, StylexSession } from \'weapp-stylex/compiler\'',
      '',
      stylex && 'const session = new StylexSession({ target: \'web\' })',
      'export default defineConfig({',
      '  plugins: [',
      stylex && '    ...createVitePlugins(session, { emitStyles: false }),',
      '    vue(),',
      tailwind && '    tailwindcss(),',
      stylex && '    ...createWebStylePlugins(session, { transformCss: css => css }),',
      '  ],',
      '})',
      '',
    ].filter(line => line !== false).join('\n')
  }

  const react = target === 'weapp-react'
  return [
    tailwind && 'import { resolve } from \'node:path\'',
    stylex && 'import { createStylex } from \'weapp-stylex/weapp-vite\'',
    'import { defineConfig } from \'weapp-vite/config\'',
    '',
    stylex && 'const stylex = createStylex()',
    'export default defineConfig({',
    stylex && '  plugins: stylex.vitePlugins,',
    react && '  define: { window: \'undefined\', process: \'undefined\', setImmediate: \'undefined\' },',
    '  weapp: {',
    '    srcRoot: \'src\',',
    '    platform: \'weapp\',',
    react ? '    react: { renderMode: \'dynamic\', compiler: false },' : '    vue: { enable: true },',
    !react && `    styles: [{ source: '${entry}', include: 'app.vue' }],`,
    stylex && '    compilerPlugins: [stylex.compilerPlugin],',
    tailwind
      ? `    tailwindcss: {
      appType: 'weapp-vite',
      cssEntries: [resolve(import.meta.dirname, 'src/ui-kit.css')],
      cssOptions: { cssPreflight: false, rem2rpx: true, cssRemoveActivePseudoClass: true },
      ignoreCallExpressionIdentifiers: ['cn'],
      logLevel: 'warn',
    },`
      : '    tailwindcss: false,',
    '    mcp: { enabled: false, autoStart: false },',
    '  },',
    '})',
    '',
  ].filter(line => line !== false).join('\n')
}

function sample(name: string) {
  return readFileSync(new URL(`../starter/${name}`, import.meta.url), 'utf8')
}

const pageStyles = `
.kit-page {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  padding: 16px;
}

.brand-button.save-route {
  padding-left: 24px;
  padding-right: 24px;
}
`

export function starterFiles(target: KitTarget, style: KitStyle, plan: RegistryInstallPlan): Record<string, string> {
  const web = target === 'h5'
  const react = target === 'weapp-react'
  const tailwind = style === 'hybrid' || style === 'tailwind'
  const stylex = style === 'hybrid' || style === 'stylex'
  const panda = style === 'panda'
  const entry = react || !tailwind ? 'app.css' : 'ui-kit.css'
  const page = sample(web ? 'App.vue' : react ? 'view.tsx' : 'index.vue')
  const codegen = panda ? 'panda codegen && ' : ''
  const files: Record<string, string> = {
    'package.json': json({
      name: `varo-kit-${target}-${style}`,
      private: true,
      type: 'module',
      ...(panda && { imports: { '#styled-system/css': './src/styled-system/css/index.mjs' } }),
      scripts: {
        ...(panda && { codegen: 'panda codegen' }),
        dev: codegen + (web ? 'vite' : 'wv dev'),
        build: codegen + (web ? 'vite build' : 'wv build'),
      },
      dependencies: pinned(plan.dependencies),
      devDependencies: pinned([...plan.devDependencies, 'typescript']),
    }),
    'tsconfig.json': json({
      compilerOptions: {
        target: 'ES2022',
        module: 'ESNext',
        moduleResolution: 'Bundler',
        strict: true,
        noEmit: true,
        skipLibCheck: true,
        types: web ? ['vite/client'] : ['miniprogram-api-typings', react ? 'react' : 'weapp-vite/client'],
        ...(react && { jsx: 'react-jsx' }),
        ...(target === 'weapp' && { jsx: 'preserve', jsxImportSource: 'wevu/weapp' }),
      },
      ...(target === 'weapp' && { vueCompilerOptions: { plugins: ['weapp-vite/volar'], lib: 'wevu' } }),
      include: ['src/**/*.ts', react ? 'src/**/*.tsx' : 'src/**/*.vue'],
    }),
    [web ? 'vite.config.mjs' : 'weapp-vite.config.mjs']: compilerConfig(target, tailwind, stylex, entry),
    [web ? 'src/App.vue' : react ? 'src/pages/index/view.tsx' : 'src/pages/index/index.vue']: tailwind
      ? page
      : page.replace('flex flex-wrap items-center gap-3 p-4', 'kit-page').replace('px-6', 'save-route'),
    ...(panda && pandaFiles(target)),
  }

  if (entry === 'app.css') {
    files['src/app.css'] = `@import './ui-kit.css';\n${tailwind ? '' : pageStyles}`
  }
  if (web) {
    files['index.html'] = `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>路线</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
`
    files['src/main.ts'] = `import { createApp } from 'vue'
import App from './App.vue'
import './${entry}'

createApp(App).mount('#app')
`
    return files
  }

  files['project.config.json'] = json({ projectname: `varo-kit-${target}`, compileType: 'miniprogram', miniprogramRoot: 'dist/' })
  if (react) {
    files['src/app.ts'] = 'App({})\n'
    files['src/app.json'] = json({ pages: ['pages/index/index'], darkmode: true })
    files['src/pages/index/index.json'] = json({ navigationBarTitleText: '路线' })
    files['src/pages/index/index.ts'] = `import { createReactPage } from '../../lib/varo-react-page'
import { KitPage } from './view'

Page(createReactPage(KitPage))
`
  }
  else {
    files['src/app.vue'] = sample('WevuApp.vue')
  }
  return files
}

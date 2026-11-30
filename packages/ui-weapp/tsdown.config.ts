import { defineConfig } from 'tsdown'

export default defineConfig(options => ({
  clean: !options.watch,
  deps: {
    dts: { neverBundle: ['@wevu/a2ui'] },
  },
  dts: true,
  entry: {
    'resolver': 'src/resolver.ts',
    'a2ui/entry': 'src/a2ui/entry.ts',
    'a2ui/catalog/runtime': 'src/a2ui/catalog/runtime.ts',
    'a2ui/core/catalog-key': 'src/a2ui/core/catalog-key.ts',
    'a2ui/core/runtime-json': 'src/a2ui/core/runtime-json.ts',
    'a2ui/core/schema-runtime': 'src/a2ui/core/schema-runtime.ts',
  },
  format: 'esm',
  outDir: 'dist',
  root: 'src',
  sourcemap: true,
  unbundle: true,
}))

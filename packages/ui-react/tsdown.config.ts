import { readdirSync } from 'node:fs'
import { defineConfig } from 'tsdown'

function entries(directory: string, prefix: string, extension: string) {
  return Object.fromEntries(readdirSync(directory)
    .filter(name => name.endsWith(extension))
    .map(name => [`${prefix}/${name.slice(0, -extension.length)}`, `${directory}/${name}`]))
}

export default defineConfig({
  entry: {
    'index': 'src/index.ts',
    ...entries('src/components/ui', 'components', '.tsx'),
    ...entries('src/hooks', 'hooks', '.ts'),
    'page': 'src/lib/varo-react-page.ts',
    'primitives': 'src/lib/varo-primitives.ts',
    'weapp-vite': 'src/lib/varo-react-weapp-vite.ts',
  },
  format: 'esm',
  platform: 'neutral',
  fixedExtension: true,
  dts: true,
  sourcemap: true,
})

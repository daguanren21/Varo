import { readdir, readFile } from 'node:fs/promises'
import { basename, dirname, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createThemeCssVariables, renderThemeCssVariables } from '../packages/theme/src/css.ts'
import { createTheme } from '../packages/theme/src/theme.ts'
import { projectFiles } from './registry-artifacts.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
if (args.some(arg => arg !== '--check')) {
  throw new Error('Usage: node scripts/sync-styles.mjs [--check]')
}
const check = args.includes('--check')

// Explicit aggregate order. Each component keeps its original rule order, including
// its font reset and reduced-motion overrides. Identical renderer CSS has one source.
const components = [
  ['button', 'h5.css', 'weapp-vite.css'],
  ['input', 'h5.css', 'weapp-vite.css'],
  ['textarea', null, null],
  ['checkbox', 'h5.css', 'weapp-vite.css'],
  ['radio', 'h5.css', 'weapp-vite.css'],
  ['segmented', null, null],
  ['selector', null, null],
  ['input-number', 'h5.css', 'weapp-vite.css'],
  ['select', 'h5.css', 'weapp-vite.css'],
  ['switch', 'h5.css', 'weapp-vite.css'],
  ['loading', 'style.css', 'style.css'],
  ['toast', 'h5.css', 'weapp-vite.css'],
  ['rate', 'h5.css', 'weapp-vite.css'],
  ['range', 'style.css', 'style.css'],
  ['searchbar', 'h5.css', 'weapp-vite.css'],
  ['highlight', null, null],
  ['search-suggestions', null, null],
  ['form', 'h5.css', 'weapp-vite.css'],
  ['date-field', 'h5.css', 'weapp-vite.css'],
  ['calendar', 'h5.css', 'weapp-vite.css'],
  ['date-picker', 'h5.css', 'weapp-vite.css'],
  ['date-time-picker', null, null],
  ['picker-group', null, null],
  ['tree-select', null, null],
  ['picker', 'h5.css', 'weapp-vite.css'],
  ['time-field', 'h5.css', 'weapp-vite.css'],
  ['time-select', null, null],
  ['file-type', 'style.css', 'style.css'],
  ['cascader', 'h5.css', 'weapp-vite.css'],
  ['number-keyboard', 'h5.css', 'weapp-vite.css'],
  ['short-password', 'style.css', 'style.css'],
  ['uploader', 'h5.css', 'weapp-vite.css'],
  ['indicator', 'h5.css', 'weapp-vite.css'],
  ['swiper', null, null],
  ['elevator', 'h5.css', 'weapp-vite.css'],
  ['menu', 'h5.css', 'weapp-vite.css'],
  ['pagination', 'h5.css', 'weapp-vite.css'],
  ['tabs', 'h5.css', 'weapp-vite.css'],
  ['icon', 'style.css', 'style.css'],
  ['card', 'h5.css', 'weapp-vite.css'],
  ['cell', 'h5.css', 'weapp-vite.css'],
  ['avatar', 'style.css', 'style.css'],
  ['badge', 'style.css', 'style.css'],
  ['tag', 'h5.css', 'weapp-vite.css'],
  ['empty', 'style.css', 'style.css'],
  ['result', null, null],
  ['skeleton', 'h5.css', 'weapp-vite.css'],
  ['price', null, null],
  ['price-breakdown', null, null],
  ['statistic', null, null],
  ['coupon', null, null],
  ['product-card', null, null],
  ['product-gallery', null, null],
  ['cart-item', null, null],
  ['address-card', null, null],
  ['address-list', null, null],
  ['address-edit', null, null],
  ['order-card', null, null],
  ['member-card', null, null],
  ['contact-card', null, null],
  ['review-card', null, null],
  ['favorite', null, null],
  ['compare-bar', null, null],
  ['goods-nav', null, null],
  ['submit-bar', null, null],
  ['countdown', null, null],
  ['progress', 'style.css', 'style.css'],
  ['steps', 'h5.css', 'weapp-vite.css'],
  ['wizard', null, null],
  ['timeline', null, null],
  ['notice-bar', 'h5.css', 'weapp-vite.css'],
  ['network-bar', null, null],
  ['notify', null, null],
  ['text-ellipsis', null, null],
  ['transition', null, null],
  ['drag', null, null],
  ['floating-bubble', null, null],
  ['floating-panel', null, null],
  ['share-sheet', null, null],
  ['virtual-list', null, null],
  ['config-provider', null, null],
  ['safe-area', 'style.css', 'style.css'],
  ['back-top', null, null],
  ['fixed-nav', null, 'weapp-vite.css'],
  ['side-navbar', null, null],
  ['collapse', 'h5.css', 'weapp-vite.css'],
  ['popover', 'h5.css', 'weapp-vite.css'],
  ['action-sheet', 'h5.css', 'weapp-vite.css'],
  ['swipe-cell', 'style.css', 'style.css'],
  ['signature', 'h5.css', 'weapp-vite.css'],
  ['watermark', 'style.css', 'style.css'],
  ['pull-refresh', 'h5.css', 'weapp-vite.css'],
  ['list', 'h5.css', 'weapp-vite.css'],
  ['image', 'h5.css', 'weapp-vite.css'],
  ['image-preview', null, null],
  ['image-picker', null, null],
  ['divider', 'style.css', 'style.css'],
  ['grid', 'style.css', 'style.css'],
  ['table', null, null],
  ['layout', 'style.css', 'style.css'],
  ['space', 'style.css', 'style.css'],
  ['sticky', 'style.css', 'style.css'],
  ['region-picker', 'h5.css', 'weapp-vite.css'],
  ['breadcrumb', 'h5.css', 'weapp-vite.css'],
  ['map', 'style.css', 'style.css'],
  ['navbar', null, 'weapp-vite.css'],
  ['overlay', null, null],
  ['popup', null, 'weapp-vite.css'],
  ['tabbar', null, 'weapp-vite.css'],
  ['theme-provider', null, null],
  ['robot-chat', null, 'weapp-vite.css'],
  ['dialog', null, 'weapp-vite.css'],
  ['input-otp', 'h5.css', 'weapp-vite.css'],
  ['drawer', 'h5.css', 'weapp-vite.css'],
]

const header = '/* Generated by scripts/sync-styles.mjs. Edit the canonical Registry sources, not this file. */\n'
const read = path => readFile(resolve(root, path), 'utf8')

// Keep the aggregate list and the installer mappings in agreement. Otherwise a new
// component can look correct in source installs but silently disappear from npm CSS.
const sourcePaths = new Set()
const reactStyles = new Map()
for (const [name, h5, weapp] of components) {
  const manifest = JSON.parse(await read(`registry/components/${name}/registry.json`))
  if (manifest.variants?.react) {
    const css = manifest.variants.react.files.filter(file => file.to.endsWith('.css'))
    const path = `registry/themes/components/${name}/react.css`
    if (css.length !== 1 || css[0].from !== path || css[0].to !== `src/styles/varo-${name}.css`) {
      throw new Error(`Style owner mismatch: components/${name} (weapp-react)`)
    }
    reactStyles.set(path, weapp && `registry/themes/components/${name}/${weapp}`)
    sourcePaths.add(resolve(root, path))
  }
  for (const [target, filename] of [['h5', h5], ['weapp', weapp]]) {
    const source = filename && `registry/themes/components/${name}/${filename}`
    if (source) { sourcePaths.add(resolve(root, source)) }
    if (!manifest.targets.includes(target)) { continue }
    const styles = manifest.files.filter(file => file.target === target && file.to.endsWith('.css'))
    if (styles.length !== (source ? 1 : 0)
      || (source && (styles[0].from !== source || styles[0].to !== `src/styles/varo-${name}.css`))) {
      throw new Error(`Style owner mismatch: components/${name} (${target})`)
    }
  }
}
const authoredFiles = await readdir(resolve(root, 'registry/themes/components'), { recursive: true, withFileTypes: true })
const reactExtras = new Map()
let previousStyles
for (const file of authoredFiles) {
  if (file.name === 'react-extra.css' && file.isFile()) {
    const path = `registry/themes/components/${basename(file.parentPath)}/react.css`
    if (reactStyles.has(path)) {
      reactExtras.set(path, await read(resolve(file.parentPath, file.name)))
      continue
    }
  }
  if (file.isFile() && file.name.endsWith('.css') && !sourcePaths.has(resolve(file.parentPath, file.name))) {
    const path = resolve(file.parentPath, file.name)
    // Leave retired projections to projectFiles, which verifies their digest before removal.
    if (file.name === 'react.css') {
      previousStyles ??= JSON.parse(await read('scripts/registry-projections.json')).owners.styles
      if (Object.hasOwn(previousStyles, relative(root, path).split(sep).join('/'))) { continue }
    }
    throw new Error(`CSS missing from aggregate order: ${path}`)
  }
}

const [seed, foundation, agentTokens, agentNativeHelpers] = await Promise.all([
  read('registry/themes/base/seed.json').then(JSON.parse),
  read('registry/themes/base/foundation.css'),
  read('registry/themes/agent/tokens.css'),
  read('registry/themes/agent/native-helpers.css'),
])
const variables = createThemeCssVariables(createTheme(seed))
const projections = new Map()
const sourceCache = new Map()

for (const [target, column, selector, filename] of [
  ['h5', 1, ':root', 'h5.css'],
  ['weapp', 2, 'page', 'weapp-vite.css'],
]) {
  const base = `${renderThemeCssVariables(selector, variables)}\n\n${foundation}`
  projections.set(`registry/themes/base/${filename}`, `${header}${base}`)
  const sections = [base]
  for (const component of components) {
    if (!component[column]) { continue }
    const path = `registry/themes/components/${component[0]}/${component[column]}`
    if (!sourceCache.has(path)) { sourceCache.set(path, await read(path)) }
    sections.push(`/* ${path} */\n${sourceCache.get(path)}`)
  }
  projections.set(`packages/ui-${target}/src/style.css`, `${header}${sections.join('\n')}`)
  if (target === 'weapp') {
    // The React dynamic host serializes className but drops arbitrary data attributes.
    const reactSections = [base]
    for (const [path, nativeSource] of reactStyles) {
      const css = nativeSource && sourceCache.get(nativeSource).replace(/\[data-([\w-]+)(?:=['"]([\w-]+)['"])?\]/g, (_, key, value) =>
        value === undefined ? `.varo-has-${key}` : `.varo-${key}-${value}`)
      if (css?.includes('[data-')) { throw new Error(`Unsupported React state selector: ${nativeSource}`) }
      const section = [css, reactExtras.get(path)].filter(Boolean).join('\n')
      if (!section.trim()) { throw new Error(`No component styles for ${path}`) }
      projections.set(path, `${header}${section}`)
      reactSections.push(`/* ${path} */\n${section}`)
    }
    projections.set('packages/ui-react/src/style.css', `${header}${reactSections.join('\n')}`)
  }
  const agent = target === 'h5'
    ? agentTokens
    : `${agentTokens.replace(/^:root\s*\{/, 'page {')}\n${agentNativeHelpers}`
  projections.set(`registry/themes/agent/${filename}`, `${header}${agent}`)
}

const changed = await projectFiles(projections, check, { owner: 'styles' })
console.log(`Styles ${check ? 'checked' : 'synchronized'}: ${projections.size} files, ${changed} changed.`)

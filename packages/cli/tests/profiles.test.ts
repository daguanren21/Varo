// @vitest-environment node
import type { RegistryItem, RegistryRenderer, RegistryTarget } from '../src/index.ts'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { exportRegistryItem, installRegistryItems, resolveRegistryItems } from '../src/index.ts'

const cli = resolve(__dirname, '../src/index.ts')
const roots: string[] = []
const experimentalTargets: RegistryTarget[] = ['alipay', 'tt', 'xhs', 'donut-android', 'donut-ios', 'donut-ohos']

function temporaryRoot() {
  const root = mkdtempSync(join(tmpdir(), 'varo-profiles-'))
  roots.push(root)
  return root
}

function writeItem(root: string, name: string, overrides: Partial<RegistryItem> = {}) {
  const itemRoot = join(root, 'registry/components', name)
  mkdirSync(itemRoot, { recursive: true })
  const renderers: RegistryRenderer[] = ['h5', 'weapp']
  const item: RegistryItem = {
    name,
    title: name,
    description: `${name} profile fixture`,
    docs: `/components/${name}`,
    type: 'component',
    targets: renderers,
    registryDependencies: [],
    files: renderers.map(target => ({
      target,
      from: `registry/components/${name}/${target}.ts`,
      to: `src/components/${name}.ts`,
    })),
    ...overrides,
  }
  writeFileSync(join(itemRoot, 'registry.json'), JSON.stringify(item))
  for (const renderer of renderers) {
    writeFileSync(join(itemRoot, `${renderer}.ts`), `export const renderer = '${renderer}'\n`)
  }
  return join(root, 'registry')
}

afterEach(() => {
  for (const root of roots.splice(0)) { rmSync(root, { recursive: true, force: true }) }
})

describe('deployment profile delivery', () => {
  it.each(experimentalTargets)('delivers admitted renderer sources and round-trips exact %s identity', async (target) => {
    const root = temporaryRoot()
    const registryRoot = writeItem(root, 'entry', {
      platforms: [target],
      targetRegistryDependencies: { h5: ['browser-only'], weapp: ['native-only'] },
      targetDependencies: { h5: ['vue'], weapp: ['wevu'] },
      targetDevDependencies: { h5: ['vite'], weapp: ['weapp-vite'] },
    })
    writeItem(root, 'native-only', { platforms: [target], dependencies: ['clsx'] })
    const projectRoot = temporaryRoot()
    const plan = await installRegistryItems(['entry'], { registryRoot, projectRoot, target })

    expect(plan.target).toBe(target)
    expect(plan.dependencies).toEqual(['clsx', 'wevu'])
    expect(plan.devDependencies).toEqual(['weapp-vite'])
    expect(plan.items.map(item => item.name)).toEqual(['native-only', 'entry'])
    expect(plan.files.map(file => file.target)).toEqual(['weapp', 'weapp'])
    expect(readFileSync(join(projectRoot, 'src/components/entry.ts'), 'utf8')).toBe('export const renderer = \'weapp\'\n')
    expect(readFileSync(join(projectRoot, 'src/components/native-only.ts'), 'utf8')).toBe('export const renderer = \'weapp\'\n')

    const exported = await exportRegistryItem('entry', { registryRoot, target })
    const published = join(root, 'entry.json')
    writeFileSync(published, JSON.stringify(exported))
    const roundTripRoot = temporaryRoot()
    const imported = await installRegistryItems(['entry'], { registryRoot: published, projectRoot: roundTripRoot })
    expect(imported.target).toBe(target)
    expect(imported.items[0]!.targets).toEqual(['weapp'])
    expect(imported.items[0]!.platforms).toEqual([target])
    expect(imported.dependencies).toEqual(plan.dependencies)
    expect(imported.devDependencies).toEqual(plan.devDependencies)
    for (const file of plan.files) {
      expect(readFileSync(join(roundTripRoot, file.to))).toEqual(readFileSync(join(projectRoot, file.to)))
    }
    expect((await exportRegistryItem('entry', { registryRoot: published })).meta.varo.target).toBe(target)

    await expect(installRegistryItems(['entry'], {
      registryRoot: published,
      projectRoot: roundTripRoot,
      target: 'weapp',
      force: true,
    })).rejects.toThrow(/targets .*not weapp/)
    expect(readFileSync(join(roundTripRoot, 'src/components/entry.ts'), 'utf8')).toBe('export const renderer = \'weapp\'\n')
  })

  it.each(['weapp', 'weapp-react', 'h5'] as const)('installs editable %s design-system sources without styled packages', async (target) => {
    const projectRoot = temporaryRoot()
    const entry = 'templates/ui-kit'
    const plan = await installRegistryItems([entry], { target, projectRoot })
    expect(plan.dependencies).toContain('weapp-stylex')
    expect(plan.dependencies).toContain('@varo-ui/headless')
    expect(plan.dependencies).not.toContainEqual(expect.stringMatching(/^@varo-ui\/(?:react|weapp|h5)$/))
    expect(plan.devDependencies).toContain(target === 'h5' ? '@tailwindcss/vite' : 'weapp-tailwindcss')
    expect(plan.dependencies).toContain(target === 'h5' ? 'vue' : target === 'weapp' ? 'wevu' : 'react')
    const ui = join(projectRoot, 'src/components/ui')
    const source = join(ui, target === 'weapp-react' ? 'brand-button.tsx' : 'v-brand-button.vue')
    const styles = join(ui, 'brand.styles.ts')
    expect(existsSync(source)).toBe(true)
    expect(existsSync(join(projectRoot, 'src/ui-kit.css'))).toBe(true)
    expect(existsSync(join(projectRoot, 'src/lib/variants.ts'))).toBe(true)
    expect(existsSync(join(ui, 'brand.variants.ts'))).toBe(true)
    writeFileSync(styles, 'export const brand = { local: true }')
    await expect(installRegistryItems([entry], { target, projectRoot })).rejects.toThrow()
    expect(readFileSync(styles, 'utf8')).toBe('export const brand = { local: true }')
    const exported = await exportRegistryItem(entry, { target })
    expect(exported.meta.varo.target).toBe(target)
    expect(exported.files.find(file => file.path === `src/components/ui/${target === 'weapp-react' ? 'brand-button.tsx' : 'v-brand-button.vue'}`)?.content)
      .toBe(readFileSync(source, 'utf8'))
  })

  it('installs React button and switch sources without the Wevu dependency closure', async () => {
    const projectRoot = temporaryRoot()
    const registryRoot = resolve(__dirname, '../../../registry')
    const plan = await installRegistryItems(['button', 'switch'], {
      registryFormat: 'canonical',
      registryRoot,
      projectRoot,
      target: 'weapp-react',
    })

    expect(plan.target).toBe('weapp-react')
    expect(plan.dependencies).toContainEqual(expect.stringMatching(/^react(?:@|$)/))
    expect(plan.dependencies).toContainEqual(expect.stringMatching(/^@weapp-vite\/react(?:@|$)/))
    expect([...plan.dependencies, ...plan.devDependencies]).not.toContainEqual(expect.stringMatching(/^(?:vue|wevu)(?:@|$)/))
    expect(plan.dependencies).toContain('@varo-ui/headless')
    expect(readFileSync(join(projectRoot, 'src/lib/varo-primitives.ts'))).toEqual(
      readFileSync(join(registryRoot, 'utils/primitives/react.ts')),
    )
    expect(plan.files.every(file => file.target === 'weapp' && !file.to.endsWith('.vue'))).toBe(true)
    for (const name of ['button', 'switch']) {
      expect(readFileSync(join(projectRoot, `src/components/ui/${name}.tsx`))).toEqual(
        readFileSync(join(registryRoot, `components/${name}/react.tsx`)),
      )
    }
    expect(existsSync(join(projectRoot, 'src/lib/cn.ts'))).toBe(true)
    expect(existsSync(join(projectRoot, 'src/styles/varo.css'))).toBe(true)

    const exported = await exportRegistryItem('button', { registryRoot, target: 'weapp-react' })
    expect(exported.meta.varo.target).toBe('weapp-react')
    const published = join(temporaryRoot(), 'button.json')
    writeFileSync(published, JSON.stringify(exported))
    const roundTripRoot = temporaryRoot()
    const imported = await installRegistryItems(['button'], { registryRoot: published, projectRoot: roundTripRoot })
    expect(imported.target).toBe('weapp-react')
    expect(imported.dependencies).toEqual(exported.dependencies)
    expect(imported.devDependencies).toEqual(exported.devDependencies)
    expect(readFileSync(join(roundTripRoot, 'src/components/ui/button.tsx'))).toEqual(
      readFileSync(join(projectRoot, 'src/components/ui/button.tsx')),
    )
    await expect(installRegistryItems(['button'], {
      registryRoot: published,
      projectRoot: roundTripRoot,
      target: 'weapp',
      force: true,
    })).rejects.toThrow(/targets weapp-react, not weapp/)
  })

  it('installs a standalone page adapter without pulling in a renderer bundle or compiler plugin', async () => {
    const name = 'utils/react-page'
    const target = 'weapp-react'
    const exported = await exportRegistryItem(name, { target })
    const registryRoot = join(temporaryRoot(), 'react-page.json')
    writeFileSync(registryRoot, JSON.stringify(exported))
    const projectRoot = temporaryRoot()
    const plan = await installRegistryItems(['react-page'], { registryRoot, projectRoot })
    expect(plan.target).toBe(target)
    expect(plan.files.map(file => file.to)).toEqual(['src/lib/varo-react-page.ts'])
    expect(plan.dependencies).toEqual(['@weapp-vite/react', 'react', 'react-reconciler'])
    expect(plan.devDependencies).toEqual(expect.arrayContaining(['@types/react', 'miniprogram-api-typings', 'weapp-vite']))
    expect(existsSync(join(projectRoot, 'src/lib/varo-react-page.ts'))).toBe(true)
    const plain = await resolveRegistryItems(['button'], { target })
    expect(plain.files.some(file => file.to.endsWith('varo-react-page.ts'))).toBe(false)
    for (const legacy of ['weapp', 'h5', 'alipay'] as const) {
      await expect(resolveRegistryItems([name], { target: legacy })).rejects.toThrow(`utils/react-page does not support target ${legacy}`)
    }
  })

  it.each(['utils/cn', 'utils/primitives', 'utils/variants'])('reports the host and peers for a standalone React %s install', async (name) => {
    const plan = await resolveRegistryItems([name], { target: 'weapp-react' })
    expect(plan.dependencies).toEqual(expect.arrayContaining(['@weapp-vite/react', 'react', 'react-reconciler']))
    expect(plan.devDependencies).toEqual(expect.arrayContaining(['@types/react', 'miniprogram-api-typings']))
  })

  it.each([
    ['checkbox', 'src/lib/varo-primitives.ts', 'src/styles/varo-checkbox.css'],
    ['radio', 'src/lib/varo-selection.ts', 'src/styles/varo-radio.css'],
    ['segmented', 'src/lib/varo-selection.ts', 'src/styles/varo-segmented.css'],
    ['selector', 'src/lib/varo-selection.ts', 'src/styles/varo-selector.css'],
    ['cell', 'src/lib/varo-style.ts', 'src/styles/varo-cell.css'],
    ['searchbar', 'src/components/ui/input.tsx', 'src/styles/varo-input.css'],
    ['highlight', 'src/lib/cn.ts', 'src/styles/varo-highlight.css'],
    ['search-suggestions', 'src/components/ui/highlight.tsx', 'src/styles/varo-search-suggestions.css'],
    ['list', 'src/components/ui/loading.tsx', 'src/styles/varo-loading.css'],
    ['network-bar', 'src/components/ui/notice-bar.tsx', 'src/styles/varo-network-bar.css'],
    ['pagination', 'src/lib/pagination-utils.ts', 'src/styles/varo-pagination.css'],
    ['date-field', 'src/components/ui/picker.tsx', 'src/styles/varo-picker.css'],
    ['time-field', 'src/components/ui/picker.tsx', 'src/styles/varo-picker.css'],
    ['region-picker', 'src/components/ui/region-picker.shared.ts', 'src/styles/varo-region-picker.css'],
    ['short-password', 'src/components/ui/number-keyboard.tsx', 'src/styles/varo-number-keyboard.css'],
    ['calendar', 'src/components/ui/date-utils.ts', 'src/styles/varo-calendar.css'],
    ['grid', 'src/components/ui/layout-utils.ts', 'src/styles/varo-grid.css'],
    ['layout', 'src/components/ui/layout-utils.ts', 'src/styles/varo-layout.css'],
    ['sticky', 'src/components/ui/layout-utils.ts', 'src/styles/varo-sticky.css'],
    ['collapse', 'src/lib/varo-primitives.ts', 'src/styles/varo-collapse.css'],
    ['icon', 'src/components/ui/icon-paths.ts', 'src/styles/varo-icon.css'],
    ['date-picker', 'src/components/ui/calendar.tsx', 'src/styles/varo-calendar.css'],
    ['file-type', 'src/components/ui/icon.tsx', 'src/styles/varo-file-type.css'],
    ['back-top', 'src/components/ui/icon.tsx', 'src/styles/varo-back-top.css'],
    ['config-provider', 'src/components/ui/theme-provider.tsx', 'src/styles/varo-config-provider.css'],
    ['notify', 'src/lib/varo-config.ts', 'src/styles/varo-notify.css'],
    ['text-ellipsis', 'src/lib/varo-config.ts', 'src/styles/varo-text-ellipsis.css'],
    ['transition', 'src/lib/varo-config.ts', 'src/styles/varo-transition.css'],
    ['virtual-list', 'src/lib/varo-react-host.ts', 'src/styles/varo-virtual-list.css'],
    ['tree-select', 'src/lib/varo-config.ts', 'src/styles/varo-tree-select.css'],
    ['picker-group', 'src/components/ui/picker.tsx', 'src/styles/varo-picker-group.css'],
    ['drag', 'src/components/ui/drag-gesture.ts', 'src/styles/varo-drag.css'],
    ['theme-provider', 'src/lib/cn.ts', 'src/styles/varo-theme-provider.css'],
    ['swiper', 'src/lib/varo-react-weapp-vite.ts', 'src/styles/varo-swiper.css'],
    ['price', 'src/components/ui/price-format.ts', 'src/styles/varo-price.css'],
    ['review-card', 'src/components/ui/button.tsx', 'src/styles/varo-review-card.css'],
    ['favorite', 'src/lib/varo-primitives.ts', 'src/styles/varo-favorite.css'],
    ['countdown', 'src/lib/cn.ts', 'src/styles/varo-countdown.css'],
  ])('round-trips the standalone %s React dependency closure without other component families', async (name, dependency, css) => {
    const item = await exportRegistryItem(name, { target: 'weapp-react' })
    const catalog = join(temporaryRoot(), `${name}.json`)
    writeFileSync(catalog, JSON.stringify(item))
    const projectRoot = temporaryRoot()
    const plan = await installRegistryItems([name], { registryRoot: catalog, projectRoot })
    expect(plan.target).toBe('weapp-react')
    expect(existsSync(join(projectRoot, dependency))).toBe(true)
    expect(existsSync(join(projectRoot, css))).toBe(true)
    expect(plan.files.filter(file => file.to.endsWith('.tsx')).map(file => file.to).sort()).toEqual(
      [`src/components/ui/${name}.tsx`, dependency].filter(path => path.endsWith('.tsx')).sort(),
    )
    expect(plan.dependencies).not.toContain('wevu')
  })

  it.each(['number-keyboard', 'short-password', 'calendar', 'cascader', 'uploader', 'date-picker', 'side-navbar'])('installs %s on React and H5 without granting Wevu access', async (name) => {
    const react = await resolveRegistryItems([name], { target: 'weapp-react' })
    expect(react.files.some(file => file.to === `src/components/ui/${name}.tsx`)).toBe(true)
    expect(react.dependencies).not.toContain('vue')
    const h5 = await resolveRegistryItems([name], { target: 'h5' })
    expect(h5.files.some(file => file.to === `src/components/ui/${name}.ts`)).toBe(true)
    expect(h5.dependencies).not.toContain('react')
    const projectRoot = temporaryRoot()
    await expect(installRegistryItems(['button', name], { projectRoot, target: 'weapp' })).rejects.toThrow(
      `components/${name} does not support target weapp`,
    )
    expect(existsSync(join(projectRoot, 'src'))).toBe(false)
  })

  it.each([
    ['fixed-nav', ['drag', 'fixed-nav', 'icon']],
    ['floating-bubble', ['drag', 'floating-bubble']],
    ['floating-panel', ['drag', 'floating-panel']],
    ['share-sheet', ['icon', 'overlay', 'popup', 'share-sheet']],
  ] as const)('installs %s including only its React controls and the typed native extension', async (name, controls) => {
    const projectRoot = temporaryRoot()
    const plan = await installRegistryItems([name], { target: 'weapp-react', projectRoot })
    const paths = plan.files.map(file => file.to)
    expect(paths.filter(path => path.endsWith('.tsx')).sort()).toEqual(controls.map(id => `src/components/ui/${id}.tsx`))
    for (const id of controls) { expect(existsSync(join(projectRoot, `src/styles/varo-${id}.css`))).toBe(true) }
    for (const file of ['varo-react-host.ts', 'varo-react-weapp-vite.ts', 'varo-config.ts']) {
      expect(paths.filter(path => path === `src/lib/${file}`)).toHaveLength(1)
    }
    expect(paths.some(path => path.endsWith('.vue'))).toBe(false)
  })

  it('round-trips combined date and time controls without adding the host extension or another renderer', async () => {
    const target = 'weapp-react'
    const item = await exportRegistryItem('date-time-picker', { target })
    const registryRoot = join(temporaryRoot(), 'date-time-picker.json')
    writeFileSync(registryRoot, JSON.stringify(item))
    const projectRoot = temporaryRoot()
    const plan = await installRegistryItems(['date-time-picker'], { projectRoot, registryRoot })
    const controls = ['calendar', 'date-time-picker', 'picker', 'time-field']
    expect(plan.files.filter(file => file.to.endsWith('.tsx')).map(file => file.to).sort())
      .toEqual(controls.map(id => `src/components/ui/${id}.tsx`))
    for (const name of ['calendar-selection', 'date-utils', 'time-field-utils', 'picker-selection']) {
      expect(existsSync(join(projectRoot, `src/components/ui/${name}.ts`))).toBe(true)
    }
    expect(plan.files.some(file => /varo-react-host|\.vue$/.test(file.to))).toBe(false)
  })

  it.each(['use-request', 'use-pagination', 'use-infinite-scroll', 'use-upload'])('installs %s independently without a component or CSS dependency', async (name) => {
    const entry = `hooks/${name}`
    const projectRoot = temporaryRoot()
    const plan = await installRegistryItems([entry], { target: 'weapp-react', projectRoot })
    expect(plan.files.map(file => file.to)).toContain(`src/hooks/${name}.ts`)
    expect(plan.files.every(file => /^src\/(?:hooks|lib)\/[^/]+\.ts$/.test(file.to))).toBe(true)
    expect(plan.dependencies).not.toContain('wevu')
    if (name === 'use-infinite-scroll') {
      expect(existsSync(join(projectRoot, 'src/hooks/use-request.ts'))).toBe(true)
    }
    for (const target of ['weapp', 'h5'] as const) {
      await expect(resolveRegistryItems([entry], { target })).rejects.toThrow(`does not support target ${target}`)
    }
    const exported = await exportRegistryItem(entry, { target: 'weapp-react' })
    const registryRoot = join(temporaryRoot(), `${name}.json`)
    writeFileSync(registryRoot, JSON.stringify(exported))
    const roundTrip = await installRegistryItems([name], { registryRoot, projectRoot: temporaryRoot() })
    expect(roundTrip.target).toBe('weapp-react')
    expect(roundTrip.files.map(file => file.to).sort()).toEqual(plan.files.map(file => file.to).sort())
  })

  it('installs a standalone WeChat uploader with file classification and shared icon geometry only once', async () => {
    const projectRoot = temporaryRoot()
    const plan = await installRegistryItems(['uploader'], { projectRoot, target: 'weapp-react' })
    expect(plan.files.filter(file => file.to.startsWith('src/components/ui/')).map(file => file.to).sort()).toEqual(
      ['file-type-utils.ts', 'file-type.tsx', 'icon-paths.ts', 'icon.tsx', 'uploader.tsx'].map(name => `src/components/ui/${name}`),
    )
    expect(plan.dependencies).not.toContain('vue')
    expect(plan.dependencies).not.toContain('wevu')
    for (const name of ['file-type', 'icon', 'uploader']) {
      expect(existsSync(join(projectRoot, `src/styles/varo-${name}.css`))).toBe(true)
    }
  })

  it('installs only the React popup, overlay and loading closure for an action sheet', async () => {
    const projectRoot = temporaryRoot()
    const plan = await installRegistryItems(['action-sheet'], { projectRoot, target: 'weapp-react' })
    const components = ['action-sheet', 'loading', 'overlay', 'popup']
    expect(plan.files.filter(file => file.to.endsWith('.tsx')).map(file => file.to).sort())
      .toEqual(components.map(name => `src/components/ui/${name}.tsx`))
    for (const name of components) {
      expect(readFileSync(join(projectRoot, `src/styles/varo-${name}.css`), 'utf8')).toContain(`.varo-${name}`)
    }
    expect(plan.dependencies).not.toContain('wevu')
    expect(plan.files.some(file => file.to.endsWith('.vue'))).toBe(false)
  })

  it('installs network status with its notice styles and page adapter, without a compiler plugin', async () => {
    const target = 'weapp-react'
    const projectRoot = temporaryRoot()
    const plan = await installRegistryItems(['network-bar'], { target, projectRoot })
    for (const path of [
      'src/lib/varo-react-page.ts',
      'src/components/ui/network-bar.tsx',
      'src/components/ui/notice-bar.tsx',
      'src/styles/varo.css',
      'src/styles/varo-notice-bar.css',
      'src/styles/varo-network-bar.css',
    ]) {
      expect(existsSync(join(projectRoot, path)), path).toBe(true)
    }
    expect(plan.files.some(file => file.to.endsWith('varo-react-weapp-vite.ts'))).toBe(false)
    for (const legacy of ['weapp', 'h5', 'alipay'] as const) {
      await expect(resolveRegistryItems(['network-bar'], { target: legacy })).rejects.toThrow(`components/network-bar does not support target ${legacy}`)
    }
  })

  it('shares a single React page adapter between a paginated list and BackTop', async () => {
    const target = 'weapp-react'
    const plan = await resolveRegistryItems(['list'], { target })
    expect(plan.files.map(file => file.to)).toContain('src/lib/varo-react-page.ts')
    const combined = await installRegistryItems(['back-top', 'list'], { target, projectRoot: temporaryRoot() })
    expect(combined.files.filter(file => file.to === 'src/lib/varo-react-page.ts')).toHaveLength(1)
    expect(combined.files.some(file => file.to.endsWith('varo-react-weapp-vite.ts'))).toBe(false)
  })

  it('installs BackTop with one shared page adapter, no DOM renderer or template plugin', async () => {
    const target = 'weapp-react'
    const projectRoot = temporaryRoot()
    const plan = await installRegistryItems(['back-top', 'utils/react-page'], { target, projectRoot })
    const paths = plan.files.map(file => file.to)
    expect(paths.filter(path => path.includes('varo-react-page'))).toEqual(['src/lib/varo-react-page.ts'])
    for (const path of [
      'src/components/ui/back-top.tsx',
      'src/components/ui/icon-paths.ts',
      'src/lib/varo-style.ts',
      'src/styles/varo.css',
      'src/styles/varo-icon.css',
      'src/styles/varo-back-top.css',
    ]) {
      expect(existsSync(join(projectRoot, path)), path).toBe(true)
    }
    expect(paths.some(path => /varo-react-host|varo-react-weapp-vite|\.vue$/.test(path))).toBe(false)
    expect(plan.dependencies.filter(dep => ['vue', 'wevu', 'react-dom', '@varo-ui/react'].includes(dep))).toEqual([])
    for (const legacy of ['weapp', 'h5', 'alipay'] as const) {
      await expect(resolveRegistryItems(['back-top'], { target: legacy })).rejects.toThrow(`components/back-top does not support target ${legacy}`)
    }
  })

  it.each(['highlight', 'search-suggestions'])('keeps %s independent of the input and native host extension', async (name) => {
    const plan = await resolveRegistryItems([name], { target: 'weapp-react' })
    expect(plan.files.some(file => file.to === 'src/styles/varo-highlight.css')).toBe(true)
    expect(plan.files.some(file => /varo-react-host|varo-react-weapp-vite|\.vue$/.test(file.to))).toBe(false)
    expect(plan.dependencies.filter(dep => ['vue', 'wevu', 'react-dom', '@varo-ui/react'].includes(dep))).toEqual([])
    for (const target of ['weapp', 'h5', 'alipay'] as const) {
      await expect(resolveRegistryItems([name], { target })).rejects.toThrow(`components/${name} does not support target ${target}`)
    }
  })

  it('adds the compiler entry only to React source that uses the extended native hosts', async () => {
    const target = 'weapp-react'
    const basic = await resolveRegistryItems(['switch', 'button'], { target })
    expect(basic.files.some(file => file.to.includes('varo-react-host'))).toBe(false)
    expect(basic.devDependencies).not.toContain('@types/node')
    const projectRoot = temporaryRoot()
    const plan = await installRegistryItems(['input', 'textarea', 'signature', 'map'], { projectRoot, target })
    expect(plan.devDependencies).toContain('@types/node')
    expect(plan.dependencies).not.toContain('@types/node')
    const search = await resolveRegistryItems(['searchbar'], { target })
    expect(search.files.map(file => file.to)).toContain('src/lib/varo-react-weapp-vite.ts')
    for (const name of ['varo-react-host', 'varo-react-weapp-vite']) {
      const path = `src/lib/${name}.ts`
      expect(plan.files.filter(file => file.to === path)).toHaveLength(1)
      expect(existsSync(join(projectRoot, path))).toBe(true)
    }
    expect(plan.dependencies).not.toContain('wevu')
    expect(plan.files.some(file => file.to.endsWith('.vue'))).toBe(false)
    for (const target of ['h5', 'weapp', 'alipay'] as const) {
      await expect(resolveRegistryItems(['utils/react-host'], { target })).rejects.toThrow(/does not support target/)
    }
  })

  it('shares the stock-host choice binding without installing the H5 selection renderer', async () => {
    const projectRoot = temporaryRoot()
    const plan = await installRegistryItems(['segmented', 'radio'], { target: 'weapp-react', projectRoot })
    const paths = plan.files.map(file => file.to)
    expect(paths.filter(path => path.includes('selection'))).toEqual(['src/lib/varo-selection.ts'])
    expect(paths.some(path => path.endsWith('.vue') || path.includes('varo-react-host'))).toBe(false)
    expect(plan.dependencies.filter(dep => ['vue', 'wevu', 'react-dom', '@varo-ui/h5'].includes(dep))).toEqual([])
    expect(paths).toContain('src/lib/varo-primitives.ts')
    const h5 = await resolveRegistryItems(['radio'], { target: 'h5' })
    expect(h5.files.map(file => file.to)).toContain('src/components/ui/selection.ts')
    expect(h5.dependencies).not.toContain('react')
    for (const target of ['h5', 'weapp'] as const) {
      await expect(resolveRegistryItems(['segmented'], { target })).rejects.toThrow(`components/segmented does not support target ${target}`)
    }
  })

  it('installs price and countdown on stock React hosts without any compiler extension or legacy renderer', async () => {
    const projectRoot = temporaryRoot()
    const plan = await installRegistryItems(['price', 'countdown'], { target: 'weapp-react', projectRoot })
    expect(plan.files.filter(file => file.to.endsWith('.tsx')).map(file => file.to).sort())
      .toEqual(['src/components/ui/countdown.tsx', 'src/components/ui/price.tsx'])
    expect(plan.files.some(file => /varo-react-host|varo-react-weapp-vite|\.vue$/.test(file.to))).toBe(false)
    expect(plan.dependencies.filter(name => ['vue', 'wevu', 'react-dom'].includes(name))).toEqual([])
    for (const name of ['price', 'countdown']) {
      for (const target of ['weapp', 'h5'] as const) {
        await expect(resolveRegistryItems([name], { target })).rejects.toThrow(`components/${name} does not support target ${target}`)
      }
    }
  })

  it.each([
    ['address-card', ['address-card', 'button', 'icon'], 'icon-paths.ts'],
    ['result', ['button', 'icon', 'result'], 'icon-paths.ts'],
    ['compare-bar', ['button', 'compare-bar', 'icon'], 'icon-paths.ts'],
    ['coupon', ['button', 'coupon', 'price'], 'price-format.ts'],
    ['price-breakdown', ['price-breakdown', 'price'], 'price-format.ts'],
    ['goods-nav', ['badge', 'button', 'goods-nav', 'icon'], 'icon-paths.ts'],
    ['submit-bar', ['button', 'price', 'submit-bar'], 'price-format.ts'],
  ] as const)('installs %s without unrelated controls, host plugin or Vue sources', async (name, controls, helper) => {
    const projectRoot = temporaryRoot()
    const target = 'weapp-react'
    const plan = await installRegistryItems([name], { target, projectRoot })
    const paths = plan.files.map(file => file.to)
    expect(paths.filter(path => path.endsWith('.tsx')).sort()).toEqual(controls.map(control => `src/components/ui/${control}.tsx`))
    expect(existsSync(join(projectRoot, `src/components/ui/${helper}`))).toBe(true)
    for (const control of controls) {
      expect(existsSync(join(projectRoot, `src/styles/varo-${control}.css`))).toBe(true)
    }
    expect(paths.some(path => /varo-react-host|varo-react-weapp-vite|\.vue$/.test(path))).toBe(false)
    expect(plan.dependencies.filter(dep => ['vue', 'wevu', 'react-dom', '@varo-ui/react'].includes(dep))).toEqual([])
    for (const legacy of ['weapp', 'h5'] as const) {
      await expect(resolveRegistryItems([name], { target: legacy })).rejects.toThrow(`components/${name} does not support target ${legacy}`)
    }
  })

  it.each([
    ['address-list', ['address-card', 'address-list', 'button', 'empty', 'icon']],
    ['address-edit', ['address-edit', 'button', 'checkbox', 'input', 'textarea']],
  ] as const)('round-trips %s with only its own controls and the WeChat depth plugin', async (name, controls) => {
    const registryRoot = join(temporaryRoot(), `${name}.json`)
    writeFileSync(registryRoot, JSON.stringify(await exportRegistryItem(name, { target: 'weapp-react' })))
    const projectRoot = temporaryRoot()
    const plan = await installRegistryItems([name], { registryRoot, projectRoot })
    expect(plan.target).toBe('weapp-react')
    const paths = plan.files.map(file => file.to)
    expect(paths.filter(path => path.endsWith('.tsx')).sort()).toEqual(controls.map(id => `src/components/ui/${id}.tsx`))
    expect(paths.includes('src/lib/varo-primitives.ts')).toBe(name === 'address-edit')
    for (const path of [
      'src/lib/varo-react-weapp-vite.ts',
      'src/lib/varo-react-host.ts',
      'src/lib/varo-style.ts',
      'src/lib/cn.ts',
      name === 'address-list' ? 'src/components/ui/icon-paths.ts' : 'src/components/ui/checkbox-bulk-key.ts',
      'src/styles/varo.css',
      ...controls.map(id => `src/styles/varo-${id}.css`),
    ]) {
      expect(existsSync(join(projectRoot, path)), path).toBe(true)
    }
    expect(paths.some(path => path.endsWith('.vue'))).toBe(false)
    expect(plan.dependencies.filter(dep => ['vue', 'wevu', 'react-dom', '@varo-ui/react'].includes(dep))).toEqual([])
    for (const target of ['h5', 'weapp', 'alipay'] as const) {
      await expect(resolveRegistryItems([name], { target })).rejects.toThrow(/does not support/)
    }
  })

  it('round-trips a WeChat React table with its selection, sort and scrolling dependencies', async () => {
    const target = 'weapp-react'
    const exported = await exportRegistryItem('table', { target })
    const registryRoot = join(temporaryRoot(), 'table.json')
    writeFileSync(registryRoot, JSON.stringify(exported))
    const projectRoot = temporaryRoot()
    const plan = await installRegistryItems(['table'], { registryRoot, projectRoot })
    expect(plan.target).toBe(target)
    expect(plan.dependencies).toContain('@varo-ui/headless')
    expect(plan.dependencies.filter(name => ['vue', 'wevu', 'react-dom', '@varo-ui/react'].includes(name))).toEqual([])
    const paths = plan.files.map(file => file.to)
    expect(paths.filter(path => path.endsWith('.tsx')).sort()).toEqual([
      'src/components/ui/checkbox.tsx',
      'src/components/ui/icon.tsx',
      'src/components/ui/table.tsx',
    ])
    for (const path of [
      'src/components/ui/table-order.ts',
      'src/components/ui/checkbox-bulk-key.ts',
      'src/components/ui/icon-paths.ts',
      'src/lib/varo-primitives.ts',
      'src/lib/varo-react-weapp-vite.ts',
      'src/lib/varo-react-host.ts',
      'src/styles/varo-table.css',
      'src/styles/varo-checkbox.css',
      'src/styles/varo-icon.css',
    ]) {
      expect(existsSync(join(projectRoot, path)), path).toBe(true)
    }
    for (const legacy of ['weapp', 'h5', 'alipay'] as const) {
      await expect(resolveRegistryItems(['table'], { target: legacy })).rejects.toThrow(`components/table does not support target ${legacy}`)
    }
  })

  it.each([
    ['status-timeline', ['button', 'timeline']],
    ['summary-dashboard', ['button', 'statistic']],
    ['metrics-chart', ['button']],
    ['schedule-calendar', ['button']],
    ['task-board', ['button']],
    ['data-grid', ['button', 'input']],
    ['mobile-operations', ['button', 'input']],
    ['appointment-booking', ['button', 'time-select']],
    ['settings-panel', ['selector', 'switch']],
    ['onboarding-flow', ['button', 'progress', 'wizard']],
    ['step-form', ['button', 'input', 'progress', 'selector', 'switch', 'wizard']],
    ['people-manager', ['avatar', 'button', 'contact-card', 'selector']],
  ] as const)('round-trips React %s with its action policy and preserves both SFC targets', async (block, controls) => {
    const name = `blocks/${block}`
    const registryRoot = join(temporaryRoot(), `${block}.json`)
    writeFileSync(registryRoot, JSON.stringify(await exportRegistryItem(name, { target: 'weapp-react' })))
    const projectRoot = temporaryRoot()
    const plan = await installRegistryItems([block], { registryRoot, projectRoot })
    expect(plan.target).toBe('weapp-react')
    const paths = plan.files.map(file => file.to)
    expect(paths.filter(path => path.endsWith('.tsx')).sort()).toEqual([
      `src/components/blocks/${block}.tsx`,
      ...controls.map(control => `src/components/ui/${control}.tsx`),
    ])
    for (const path of [
      `src/components/blocks/${block}-actions.ts`,
      'src/styles/varo.css',
      ...controls.map(control => `src/styles/varo-${control}.css`),
      ...(block === 'schedule-calendar' ? ['src/components/ui/date-utils.ts'] : []),
    ]) {
      expect(existsSync(join(projectRoot, path)), path).toBe(true)
    }
    expect(paths.some(path => path.endsWith('.vue'))).toBe(false)
    const names: readonly string[] = controls
    for (const host of ['src/lib/varo-react-host.ts', 'src/lib/varo-react-weapp-vite.ts']) {
      expect(paths.includes(host)).toBe(names.includes('input'))
    }
    expect(plan.dependencies.filter(dep => ['vue', 'wevu', 'react-dom', '@varo-ui/react'].includes(dep))).toEqual([])
    for (const target of ['h5', 'weapp'] as const) {
      const original = await resolveRegistryItems([name], { target })
      expect(original.files.some(file => file.to.endsWith(`/${block}.vue`))).toBe(true)
      expect(original.files.some(file => file.to.endsWith('.tsx'))).toBe(false)
      for (const control of controls) {
        if (!['avatar', 'button', 'switch', 'input', 'progress'].includes(control)) {
          await expect(resolveRegistryItems([control], { target })).rejects.toThrow(/does not support/)
        }
      }
    }
  })

  it.each([
    ['retail-comparison', ['button', 'empty', 'price', 'space']],
    ['retail-coupons', ['button', 'coupon', 'empty', 'price', 'space']],
    ['retail-filters', ['button', 'checkbox', 'drawer', 'input-number', 'radio']],
    ['retail-receipt', ['button', 'empty', 'price-breakdown', 'price', 'space']],
    ['retail-reviews', ['button', 'empty', 'rate', 'review-card', 'space', 'textarea']],
  ] as const)('round-trips %s on React without pulling in the Wevu block', async (block, controls) => {
    const name = `blocks/${block}`
    const exported = await exportRegistryItem(name, { target: 'weapp-react' })
    const registryRoot = join(temporaryRoot(), `${block}.json`)
    writeFileSync(registryRoot, JSON.stringify(exported))
    const projectRoot = temporaryRoot()
    const plan = await installRegistryItems([block], { registryRoot, projectRoot })
    expect(plan.target).toBe('weapp-react')
    const paths = plan.files.map(file => file.to)
    expect(paths.includes('src/lib/retail.ts')).toBe(block === 'retail-receipt' || block === 'retail-comparison')
    expect(paths.filter(path => path.endsWith('.tsx')).sort()).toEqual([
      `src/components/blocks/${block}.tsx`,
      ...controls.map(id => `src/components/ui/${id}.tsx`),
    ])
    for (const path of [
      `src/components/blocks/${block}.types.ts`,
      ...(block === 'retail-reviews' ? ['src/lib/varo-react-host.ts', 'src/lib/varo-react-weapp-vite.ts'] : []),
      ...(block === 'retail-filters' ? ['src/lib/varo-selection.ts', 'src/components/ui/checkbox-bulk-key.ts'] : []),
      ...(block === 'retail-filters' || block === 'retail-reviews' ? ['src/lib/varo-primitives.ts'] : ['src/components/ui/price-format.ts']),
      'src/styles/varo.css',
      ...controls.map(id => `src/styles/varo-${id}.css`),
    ]) {
      expect(existsSync(join(projectRoot, path)), path).toBe(true)
    }
    expect(paths.some(path => path.endsWith('.vue'))).toBe(false)
    expect(paths.some(path => /varo-react-host|varo-react-weapp-vite/.test(path))).toBe(block === 'retail-reviews' || block === 'retail-filters')
    expect(plan.dependencies.filter(dep => ['vue', 'wevu', 'react-dom', '@varo-ui/react'].includes(dep))).toEqual([])
    const native = await resolveRegistryItems([name], { target: 'weapp' })
    expect(native.files.some(file => file.to.endsWith(`/${block}.vue`))).toBe(true)
    expect(native.files.some(file => file.to.endsWith('.tsx'))).toBe(false)
    for (const target of ['h5', 'alipay'] as const) {
      await expect(resolveRegistryItems([name], { target })).rejects.toThrow(/does not support/)
    }
  })

  it.each(['retail-category', 'retail-home'])('round-trips %s with the shared product row and only its required inputs', async (item) => {
    const home = item === 'retail-home'
    const target = 'weapp-react'
    const name = `blocks/${item}`
    const registryRoot = join(temporaryRoot(), `${item}.json`)
    writeFileSync(registryRoot, JSON.stringify(await exportRegistryItem(name, { target })))
    const projectRoot = temporaryRoot()
    const plan = await installRegistryItems([item], { registryRoot, projectRoot })
    expect(plan.target).toBe(target)
    const controls = ['button', 'cell', 'checkbox', 'empty', 'image', 'price', 'product-card', 'space', 'tag']
    if (home) { controls.push('input', 'searchbar') }
    const paths = plan.files.map(file => file.to)
    expect(paths.filter(path => path.endsWith('.tsx')).sort()).toEqual([
      'src/components/blocks/product-list-item.tsx',
      'src/components/blocks/product-list.tsx',
      'src/components/blocks/retail-category.tsx',
      ...(home ? ['src/components/blocks/retail-home.tsx'] : []),
      ...controls.sort().map(id => `src/components/ui/${id}.tsx`),
    ])
    for (const path of [
      'src/lib/retail.ts',
      'src/components/blocks/product-list.types.ts',
      'src/components/ui/checkbox-bulk-key.ts',
      'src/lib/varo-react-weapp-vite.ts',
      'src/lib/varo-react-host.ts',
      'src/lib/varo-primitives.ts',
      'src/styles/varo.css',
      ...controls.map(id => `src/styles/varo-${id}.css`),
    ]) {
      expect(existsSync(join(projectRoot, path)), path).toBe(true)
    }
    expect(paths.some(path => path.endsWith('.vue'))).toBe(false)
    expect(plan.dependencies.filter(dep => ['vue', 'wevu', '@varo-ui/react', 'react-dom'].includes(dep))).toEqual([])
    const wevu = await resolveRegistryItems([name], { target: 'weapp' })
    expect(wevu.files.some(file => file.to.endsWith(`/${item}.vue`))).toBe(true)
    expect(wevu.files.some(file => file.to.endsWith('.tsx'))).toBe(false)
    for (const other of ['h5', 'alipay'] as const) {
      await expect(resolveRegistryItems([name], { target: other })).rejects.toThrow(/does not support/)
    }
  })

  it('installs a React wishlist with one shared product row and no legacy renderer', async () => {
    const target = 'weapp-react'
    const name = 'blocks/retail-wishlist'
    const exported = await exportRegistryItem(name, { target })
    const registryRoot = join(temporaryRoot(), 'wishlist.json')
    writeFileSync(registryRoot, JSON.stringify(exported))
    const projectRoot = temporaryRoot()
    const plan = await installRegistryItems(['retail-wishlist'], { registryRoot, projectRoot })
    expect(plan.target).toBe(target)
    const paths = plan.files.map(file => file.to)
    const controls = ['button', 'cell', 'empty', 'favorite', 'image', 'price', 'product-card', 'space', 'tag']
    expect(paths.filter(path => path.endsWith('.tsx')).sort()).toEqual([
      'src/components/blocks/product-list-item.tsx',
      'src/components/blocks/product-list.tsx',
      'src/components/blocks/retail-wishlist.tsx',
      ...controls.map(id => `src/components/ui/${id}.tsx`),
    ])
    for (const path of [
      'src/components/blocks/retail-wishlist.types.ts',
      'src/components/blocks/product-list.types.ts',
      'src/lib/retail.ts',
      'src/lib/varo-primitives.ts',
      'src/lib/varo-react-weapp-vite.ts',
      'src/styles/varo.css',
      ...controls.map(id => `src/styles/varo-${id}.css`),
    ]) {
      expect(existsSync(join(projectRoot, path)), path).toBe(true)
    }
    expect(paths.some(path => path.endsWith('.vue'))).toBe(false)
    expect(plan.dependencies.filter(dep => ['vue', 'wevu', 'react-dom', '@varo-ui/react'].includes(dep))).toEqual([])
    const native = await resolveRegistryItems([name], { target: 'weapp' })
    expect(native.files.some(file => file.to.endsWith('/retail-wishlist.vue'))).toBe(true)
    expect(native.files.some(file => file.to.endsWith('.tsx'))).toBe(false)
    for (const legacy of ['h5', 'alipay'] as const) {
      await expect(resolveRegistryItems([name], { target: legacy })).rejects.toThrow(/does not support/)
    }
  })

  it('round-trips editable React product rows without replacing H5 or Wevu block sources', async () => {
    const name = 'blocks/product-list'
    const target = 'weapp-react'
    const exported = await exportRegistryItem(name, { target })
    const registryRoot = join(temporaryRoot(), 'product-list.json')
    writeFileSync(registryRoot, JSON.stringify(exported))
    const projectRoot = temporaryRoot()
    const plan = await installRegistryItems(['product-list'], { registryRoot, projectRoot })
    expect(plan.target).toBe(target)
    const entries = plan.files.map(file => file.to)
    expect(entries.filter(path => path.endsWith('.tsx')).sort()).toEqual([
      'src/components/blocks/product-list-item.tsx',
      'src/components/blocks/product-list.tsx',
      ...['button', 'cell', 'empty', 'image', 'price', 'product-card', 'space', 'tag'].map(id => `src/components/ui/${id}.tsx`),
    ])
    for (const path of [
      'src/components/blocks/product-list.types.ts',
      'src/lib/varo-react-weapp-vite.ts',
      'src/styles/varo-price.css',
      'src/styles/varo-product-card.css',
      'src/styles/varo-image.css',
    ]) {
      expect(existsSync(join(projectRoot, path)), path).toBe(true)
    }
    expect(entries.some(path => path.endsWith('.vue'))).toBe(false)
    expect(plan.dependencies.filter(dep => ['wevu', 'vue', 'react-dom', '@varo-ui/react'].includes(dep))).toEqual([])
    for (const legacy of ['h5', 'weapp'] as const) {
      const original = await resolveRegistryItems([name], { target: legacy })
      expect(original.files.some(file => file.to === 'src/components/blocks/product-list.vue')).toBe(true)
      expect(original.files.some(file => file.to.endsWith('.tsx'))).toBe(false)
      await expect(resolveRegistryItems(['product-card'], { target: legacy })).rejects.toThrow(/does not support/)
    }
  })

  it.each([
    ['login-form', ['button', 'input', 'switch']],
    ['profile-card', ['avatar', 'badge', 'button']],
    ['profile-edit', ['button', 'input', 'select', 'textarea']],
    ['order-filter', ['button', 'checkbox', 'input-number', 'range', 'tag']],
  ] as const)('independently installs the React %s and its native input requirements without replacing Vue targets', async (block, controls) => {
    const name = `blocks/${block}`
    const registryRoot = join(temporaryRoot(), `${block}.json`)
    writeFileSync(registryRoot, JSON.stringify(await exportRegistryItem(name, { target: 'weapp-react' })))
    const projectRoot = temporaryRoot()
    const plan = await installRegistryItems([block], { registryRoot, projectRoot })
    expect(plan.target).toBe('weapp-react')
    const paths = plan.files.map(file => file.to)
    expect(paths.filter(path => path.endsWith('.tsx')).sort()).toEqual([
      `src/components/blocks/${block}.tsx`,
      ...controls.map(control => `src/components/ui/${control}.tsx`),
    ])
    for (const id of controls) {
      expect(existsSync(join(projectRoot, `src/styles/varo-${id}.css`)), id).toBe(true)
    }
    for (const host of ['varo-react-host.ts', 'varo-react-weapp-vite.ts']) {
      expect(existsSync(join(projectRoot, 'src/lib', host))).toBe(block !== 'profile-card')
    }
    expect(paths.some(path => path.endsWith('.vue'))).toBe(false)
    expect(plan.dependencies.filter(dep => ['vue', 'wevu', 'react-dom', '@varo-ui/react'].includes(dep))).toEqual([])
    for (const target of ['h5', 'weapp'] as const) {
      const original = await resolveRegistryItems([name], { target })
      expect(original.files.some(file => file.to === `src/components/blocks/${block}.vue`)).toBe(true)
      expect(original.files.some(file => file.to.endsWith('.tsx'))).toBe(false)
    }
  })

  it.each(['contact-card', 'member-card', 'blocks/retail-profile'])('round-trips %s using only built-in WeChat React hosts', async (name) => {
    const profile = name === 'blocks/retail-profile'
    const target = 'weapp-react'
    const registryRoot = join(temporaryRoot(), 'member.json')
    writeFileSync(registryRoot, JSON.stringify(await exportRegistryItem(name, { target })))
    const projectRoot = temporaryRoot()
    const plan = await installRegistryItems([profile ? 'retail-profile' : name], { registryRoot, projectRoot })
    expect(plan.target).toBe(target)
    const paths = plan.files.map(file => file.to)
    const controls = name === 'contact-card' ? ['avatar', 'button', 'contact-card'] : ['avatar', 'button', 'member-card', 'tag']
    expect(paths.filter(path => path.endsWith('.tsx')).sort()).toEqual([
      ...(profile ? ['src/components/blocks/retail-profile.tsx'] : []),
      ...controls.map(id => `src/components/ui/${id}.tsx`),
    ])
    expect(paths.includes('src/lib/retail.ts')).toBe(profile)
    for (const path of ['src/styles/varo.css', ...controls.map(id => `src/styles/varo-${id}.css`)]) {
      expect(existsSync(join(projectRoot, path)), path).toBe(true)
    }
    expect(paths.some(path => /varo-react-host|varo-react-weapp-vite|\.vue$/.test(path))).toBe(false)
    expect(plan.dependencies.filter(dep => ['vue', 'wevu', 'react-dom', '@varo-ui/react'].includes(dep))).toEqual([])
    if (profile) {
      const native = await resolveRegistryItems([name], { target: 'weapp' })
      expect(native.files.some(file => file.to.endsWith('/retail-profile.vue'))).toBe(true)
      expect(native.files.some(file => file.to.endsWith('.tsx'))).toBe(false)
    }
    else {
      await expect(resolveRegistryItems([name], { target: 'weapp' })).rejects.toThrow(/does not support/)
    }
    for (const other of ['h5', 'alipay'] as const) {
      await expect(resolveRegistryItems([name], { target: other })).rejects.toThrow(/does not support/)
    }
  })

  it.each([
    ['cart-item', ['button', 'cart-item', 'checkbox', 'image', 'input-number', 'price']],
    ['blocks/retail-cart', ['button', 'cart-item', 'checkbox', 'empty', 'image', 'input-number', 'price', 'submit-bar']],
    ['order-card', ['button', 'image', 'order-card', 'price', 'tag']],
    ['blocks/retail-order-list', ['button', 'empty', 'image', 'order-card', 'price', 'segmented', 'tag']],
  ] as const)('round-trips %s with only the required React commerce controls', async (name, controls) => {
    const block = name.startsWith('blocks/')
    const item = name.replace(/^blocks\//, '')
    const exported = await exportRegistryItem(name, { target: 'weapp-react' })
    const registryRoot = join(temporaryRoot(), `${item}.json`)
    writeFileSync(registryRoot, JSON.stringify(exported))
    const projectRoot = temporaryRoot()
    const plan = await installRegistryItems([item], { registryRoot, projectRoot })
    const paths = plan.files.map(file => file.to)
    expect(plan.target).toBe('weapp-react')
    expect(paths.filter(path => path.endsWith('.tsx')).sort()).toEqual([
      ...(block ? [`src/components/blocks/${item}.tsx`] : []),
      ...controls.map(id => `src/components/ui/${id}.tsx`),
    ])
    expect(paths.includes('src/lib/retail.ts')).toBe(block)
    for (const path of [
      'src/lib/varo-react-weapp-vite.ts',
      'src/lib/varo-react-host.ts',
      'src/lib/varo-primitives.ts',
      ...(/cart/.test(name) ? ['src/components/ui/checkbox-bulk-key.ts'] : []),
      ...(item === 'retail-order-list' ? ['src/lib/varo-selection.ts'] : []),
      'src/components/ui/price-format.ts',
      'src/styles/varo.css',
      ...controls.map(id => `src/styles/varo-${id}.css`),
    ]) {
      expect(existsSync(join(projectRoot, path)), path).toBe(true)
    }
    expect(paths.some(path => path.endsWith('.vue'))).toBe(false)
    expect(plan.dependencies.filter(dep => ['vue', 'wevu', 'react-dom', '@varo-ui/react'].includes(dep))).toEqual([])
    if (block) {
      const native = await resolveRegistryItems([name], { target: 'weapp' })
      expect(native.files.some(file => file.to.endsWith(`/${item}.vue`))).toBe(true)
      expect(native.files.some(file => file.to.endsWith('.tsx'))).toBe(false)
    }
    else {
      await expect(resolveRegistryItems([name], { target: 'weapp' })).rejects.toThrow(/does not support/)
    }
    for (const target of ['h5', 'alipay'] as const) {
      await expect(resolveRegistryItems([name], { target })).rejects.toThrow(/does not support/)
    }
  })

  it.each([
    ['retail-checkout', ['address-card', 'button', 'icon', 'image', 'price-breakdown', 'price']],
    ['retail-product-detail', ['badge', 'button', 'goods-nav', 'icon', 'image-preview', 'image', 'input-number', 'price', 'product-gallery', 'swiper']],
  ] as const)('installs editable %s with only its controls and no Wevu or npm renderer', async (block, controls) => {
    const name = `blocks/${block}`
    const exported = await exportRegistryItem(name, { target: 'weapp-react' })
    const registryRoot = join(temporaryRoot(), `${block}.json`)
    writeFileSync(registryRoot, JSON.stringify(exported))
    const projectRoot = temporaryRoot()
    const plan = await installRegistryItems([block], { registryRoot, projectRoot })
    expect(plan.target).toBe('weapp-react')
    const paths = plan.files.map(file => file.to)
    expect(paths.filter(path => path.endsWith('.tsx')).sort()).toEqual([
      `src/components/blocks/${block}.tsx`,
      ...controls.map(id => `src/components/ui/${id}.tsx`),
    ])
    for (const path of [
      'src/lib/retail.ts',
      'src/lib/varo-react-weapp-vite.ts',
      'src/lib/varo-react-host.ts',
      'src/components/ui/price-format.ts',
      'src/components/ui/icon-paths.ts',
      'src/styles/varo.css',
      ...controls.map(id => `src/styles/varo-${id}.css`),
    ]) {
      expect(existsSync(join(projectRoot, path)), path).toBe(true)
    }
    expect(paths.some(path => path.endsWith('.vue'))).toBe(false)
    expect(plan.dependencies.filter(dep => ['vue', 'wevu', 'react-dom', '@varo-ui/react'].includes(dep))).toEqual([])
    const wevu = await resolveRegistryItems([name], { target: 'weapp' })
    expect(wevu.files.some(file => file.to.endsWith(`/${block}.vue`))).toBe(true)
    expect(wevu.files.some(file => file.to.endsWith('.tsx'))).toBe(false)
    for (const target of ['h5', 'alipay'] as const) {
      await expect(resolveRegistryItems([name], { target })).rejects.toThrow(/does not support/)
    }
  })

  it.each(['image-preview', 'image-picker', 'product-gallery'])('round-trips a standalone React %s with the native host, image and swipe closure', async (name) => {
    const target = 'weapp-react'
    const exported = await exportRegistryItem(name, { target })
    const registryRoot = join(temporaryRoot(), `${name}.json`)
    writeFileSync(registryRoot, JSON.stringify(exported))
    const projectRoot = temporaryRoot()
    const plan = await installRegistryItems([name], { projectRoot, registryRoot })
    const paths = plan.files.map(file => file.to)
    const components = ['icon', 'image-preview', 'image', 'swiper']
    if (name === 'product-gallery') { components.splice(3, 0, name) }
    if (name === 'image-picker') {
      components.splice(1, 0, name)
      expect(paths).toContain('src/lib/varo-file-selection.ts')
      const combined = await resolveRegistryItems([name, 'uploader'], { target })
      expect(combined.files.filter(file => file.to === 'src/lib/varo-file-selection.ts')).toHaveLength(1)
    }
    else {
      expect(paths).not.toContain('src/lib/varo-file-selection.ts')
    }
    expect(paths.filter(path => path.endsWith('.tsx')).sort()).toEqual(components.map(id => `src/components/ui/${id}.tsx`))
    for (const path of [
      'src/lib/varo-react-host.ts',
      'src/lib/varo-react-weapp-vite.ts',
      'src/lib/varo-primitives.ts',
      'src/lib/varo-style.ts',
      'src/styles/varo.css',
      ...components.map(id => `src/styles/varo-${id}.css`),
    ]) {
      expect(existsSync(join(projectRoot, path)), path).toBe(true)
    }
    expect(plan.dependencies.filter(dep => ['vue', 'wevu', 'react-dom', '@varo-ui/react'].includes(dep))).toEqual([])
    for (const legacy of ['weapp', 'h5', 'alipay'] as const) {
      await expect(resolveRegistryItems([name], { target: legacy })).rejects.toThrow(`components/${name} does not support target ${legacy}`)
    }
  })

  it('installs a React-only carousel without admitting the default or alternate renderers', async () => {
    const plan = await installRegistryItems(['swiper'], { target: 'weapp-react', projectRoot: temporaryRoot() })
    expect(plan.dependencies).toEqual(expect.arrayContaining(['react', '@weapp-vite/react', '@varo-ui/headless']))
    expect(plan.files.map(file => file.to)).toEqual(expect.arrayContaining([
      'src/lib/varo-react-host.ts',
      'src/lib/varo-primitives.ts',
      'src/lib/varo-style.ts',
      'src/components/ui/swiper.tsx',
    ]))
    expect(plan.files.some(file => file.to.endsWith('.vue'))).toBe(false)
    for (const target of ['h5', 'weapp', 'alipay'] as const) {
      const projectRoot = temporaryRoot()
      await expect(installRegistryItems(['button', 'swiper'], { projectRoot, target })).rejects.toThrow(
        `components/swiper does not support target ${target}`,
      )
      expect(existsSync(join(projectRoot, 'src'))).toBe(false)
    }
  })

  it('installs the pure theme and native plugin generic independently of Wevu', async () => {
    const target = 'weapp-react'
    const theme = await resolveRegistryItems(['theme-provider'], { target })
    expect(theme.dependencies).toContain('@varo-ui/theme')
    expect(theme.files.some(file => file.to.includes('varo-react-host'))).toBe(false)
    const registryRoot = join(temporaryRoot(), 'robot-chat.json')
    writeFileSync(registryRoot, JSON.stringify(await exportRegistryItem('robot-chat', { target })))
    const chat = await installRegistryItems(['robot-chat'], { registryRoot, projectRoot: temporaryRoot() })
    expect(chat.target).toBe(target)
    expect(chat.files.map(file => file.to)).toEqual(expect.arrayContaining([
      'src/components/ui/button.tsx',
      'src/components/varo-robot-operate-card/view.tsx',
      'src/components/ui/robot-chat.tsx',
      'src/styles/varo-robot-chat.css',
      'src/lib/varo-react-weapp-vite.ts',
      'src/components/ui/robot-chat.types.ts',
      'src/components/varo-robot-operate-card/index.json',
      'src/components/varo-robot-operate-card/index.ts',
    ]))
    for (const plan of [theme, chat]) {
      expect(plan.dependencies.filter(dep => ['vue', 'wevu', 'react-dom'].includes(dep))).toEqual([])
      expect(plan.files.some(file => file.to.endsWith('.vue'))).toBe(false)
    }
  })

  it('rejects an unsupported Block before installing an admitted sibling for weapp-react', async () => {
    const projectRoot = temporaryRoot()
    await expect(installRegistryItems(['drawer', 'blocks/agent-chat'], { projectRoot, target: 'weapp-react' }))
      .rejects
      .toThrow(/blocks\/agent-chat does not support target weapp-react/)
    expect(existsSync(join(projectRoot, 'src'))).toBe(false)
  })

  it('rejects an admitted manifest with no React plan instead of using its default files', async () => {
    const registryRoot = writeItem(temporaryRoot(), 'entry', { platforms: ['weapp-react'] })
    const projectRoot = temporaryRoot()
    await expect(installRegistryItems(['entry'], { registryRoot, projectRoot, target: 'weapp-react' }))
      .rejects
      .toThrow(/weapp-react requires variants\.react/)
    expect(existsSync(join(projectRoot, 'src'))).toBe(false)
  })

  it('checks React-only transitive admission and paths before writing', async () => {
    const root = temporaryRoot()
    const projectRoot = temporaryRoot()
    const file = { target: 'weapp' as const, from: 'registry/components/entry/react.tsx', to: 'src/entry.tsx' }
    const registryRoot = writeItem(root, 'entry', {
      platforms: ['weapp-react'],
      variants: { react: { files: [file], registryDependencies: ['helper'] } },
    })
    writeFileSync(join(root, file.from), 'export const Entry = () => null\n')
    writeItem(root, 'helper')
    const options = { registryRoot, projectRoot, target: 'weapp-react' as const }
    await expect(installRegistryItems(['entry'], options))
      .rejects
      .toThrow(/components\/helper does not support target weapp-react/)
    writeItem(root, 'helper', {
      platforms: ['weapp-react'],
      variants: { react: { files: [{ ...file, to: 'src/../outside.tsx' }], registryDependencies: [] } },
    })
    await expect(installRegistryItems(['entry'], options)).rejects.toThrow(/file\.to must stay within src\//)
    expect(existsSync(join(projectRoot, 'src'))).toBe(false)
    expect(existsSync(join(projectRoot, 'outside.tsx'))).toBe(false)
  })

  it('preserves legacy renderer installs regardless of optional experimental admission', async () => {
    const root = temporaryRoot()
    const registryRoot = writeItem(root, 'legacy')
    writeItem(root, 'admitted', { platforms: ['alipay'] })
    for (const target of ['h5', 'weapp'] as const) {
      const projectRoot = temporaryRoot()
      const plan = await installRegistryItems(['legacy', 'admitted'], { registryRoot, projectRoot, target })
      expect(plan.target).toBe(target)
      for (const name of ['legacy', 'admitted']) {
        expect(readFileSync(join(projectRoot, `src/components/${name}.ts`), 'utf8')).toBe(`export const renderer = '${target}'\n`)
      }
    }
  })

  it('rejects an unadmitted requested item without falling back to its renderer', async () => {
    const root = temporaryRoot()
    const registryRoot = writeItem(root, 'legacy')
    const projectRoot = temporaryRoot()
    await expect(installRegistryItems(['legacy'], { registryRoot, projectRoot, target: 'alipay' })).rejects.toThrow(/does not support target alipay/)
    expect(existsSync(join(projectRoot, 'src'))).toBe(false)
  })

  it('validates the entire admission closure before replacing any consumer file', async () => {
    const root = temporaryRoot()
    const registryRoot = writeItem(root, 'entry', { platforms: ['alipay'], targetRegistryDependencies: { weapp: ['shared'] } })
    writeItem(root, 'shared')
    const projectRoot = temporaryRoot()
    mkdirSync(join(projectRoot, 'src/components'), { recursive: true })
    const existing = join(projectRoot, 'src/components/entry.ts')
    writeFileSync(existing, 'consumer customization\n')
    await expect(installRegistryItems(['entry'], { registryRoot, projectRoot, target: 'alipay', force: true })).rejects.toThrow(/components\/shared does not support target alipay/)
    expect(readFileSync(existing, 'utf8')).toBe('consumer customization\n')
    expect(existsSync(join(projectRoot, 'src/components/shared.ts'))).toBe(false)
  })

  it.each([
    { platforms: ['unknown'] },
    { platforms: 'alipay' },
    { platforms: ['alipay'], targets: ['h5'], files: [{ target: 'h5', from: 'registry/components/invalid/h5.ts', to: 'src/invalid.ts' }] },
    { platforms: ['alipay'], files: [{ target: 'alipay', from: 'registry/components/invalid/weapp.ts', to: 'src/invalid.ts' }] },
    { platforms: ['alipay'], targetDependencies: { alipay: ['wevu'] } },
  ])('rejects incompatible profile/renderer metadata before writes: %j', async (overrides) => {
    const root = temporaryRoot()
    const registryRoot = writeItem(root, 'invalid', overrides as unknown as Partial<RegistryItem>)
    const projectRoot = temporaryRoot()
    await expect(installRegistryItems(['invalid'], { registryRoot, projectRoot, target: 'alipay' })).rejects.toThrow(/Invalid registry item/)
    expect(existsSync(join(projectRoot, 'src'))).toBe(false)
  })

  it('rejects unknown programmatic IDs before attempting to load any registry', async () => {
    await expect(resolveRegistryItems(['entry'], { registryRoot: '/nonexistent-registry', target: 'constructor' as RegistryTarget })).rejects.toThrow(/Unsupported registry target/)
  })

  it('keeps no-clobber and traversal protections for admitted profiles', async () => {
    const root = temporaryRoot()
    const registryRoot = writeItem(root, 'entry', { platforms: ['donut-ohos'] })
    const projectRoot = temporaryRoot()
    await installRegistryItems(['entry'], { registryRoot, projectRoot, target: 'donut-ohos' })
    const existing = join(projectRoot, 'src/components/entry.ts')
    writeFileSync(existing, 'consumer customization\n')
    await expect(installRegistryItems(['entry'], { registryRoot, projectRoot, target: 'donut-ohos' })).rejects.toThrow(/Refusing to overwrite/)
    expect(readFileSync(existing, 'utf8')).toBe('consumer customization\n')
    writeItem(root, 'entry', {
      platforms: ['donut-ohos'],
      targets: ['weapp'],
      files: [{ target: 'weapp', from: 'registry/components/entry/weapp.ts', to: 'src/../outside.ts' }],
    })
    await expect(installRegistryItems(['entry'], { registryRoot, projectRoot, target: 'donut-ohos', force: true })).rejects.toThrow(/file.to/)
    expect(readFileSync(existing, 'utf8')).toBe('consumer customization\n')
    expect(existsSync(join(projectRoot, 'outside.ts'))).toBe(false)
  })

  it('exposes exact CLI choices, experimental notice, and machine-readable export', () => {
    const root = temporaryRoot()
    const registryRoot = writeItem(root, 'entry', { platforms: ['alipay', 'donut-ohos'] })
    const projectRoot = temporaryRoot()
    const help = execFileSync(process.execPath, [cli, '--help'], { encoding: 'utf8' })
    for (const target of experimentalTargets) { expect(help).toContain(target) }
    expect(help).toContain('h5|weapp')
    expect(help).toContain('weapp-react')
    const installed = execFileSync(process.execPath, [cli, 'add', '--registry', registryRoot, '--target', 'alipay', 'entry'], { cwd: projectRoot, encoding: 'utf8' })
    expect(installed).toContain('for alipay')
    expect(installed).toContain('Experimental profile alipay')
    expect(readFileSync(join(projectRoot, 'src/components/entry.ts'), 'utf8')).toBe('export const renderer = \'weapp\'\n')
    const exported = JSON.parse(execFileSync(process.execPath, [cli, 'export', '--registry', registryRoot, '--target=donut-ohos', 'entry'], { encoding: 'utf8' }))
    expect(exported.meta.varo.target).toBe('donut-ohos')
    expect(exported.files[0].content).toBe('export const renderer = \'weapp\'\n')
  })
})

import type { ShadcnRegistryItem } from '../src/index.ts'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import process from 'node:process'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { exportRegistryItem, installRegistryItems, previewRegistryInstall } from '../src/index.ts'

const cli = resolve(__dirname, '../src/index.ts')
let root: string
beforeEach(() => { root = mkdtempSync(join(tmpdir(), 'varo-init-')) })
afterEach(() => rmSync(root, { recursive: true, force: true }))

function invoke(cwd: string, args: string[], status = 0) {
  const result = spawnSync(process.execPath, [cli, ...args], { cwd, encoding: 'utf8' })
  expect(result.status, result.stderr || result.stdout).toBe(status)
  return status === 0 ? result.stdout : result.stderr
}

function catalog(path: string, name: string, to: string) {
  const item = (id: string, target: string, content: string) => ({
    name: id,
    type: 'registry:file',
    files: [{ type: 'registry:file', path: `${id}.ts`, target, content }],
  })
  writeFileSync(path, JSON.stringify({
    name,
    homepage: 'https://example.org',
    items: [
      { ...item('entry', to, `export { value } from './value'`), registryDependencies: ['value'], dependencies: ['clsx'] },
      item('value', `src/lib/${name}.ts`, `export const value = '${name}'`),
    ],
  }))
}

describe('editable UI kits', () => {
  it.each(['weapp-react', 'weapp', 'h5'])('distributes changed %s kit files, not the demo or original template', (target) => {
    const output = invoke(root, ['init', 'kit', '--target', target, '--style=panda'])
    expect(output).toContain('weapp-pandacss')
    const kit = join(root, 'kit')
    const styles = 'src/components/ui/brand.styles.ts'
    const changed = `${readFileSync(join(kit, styles), 'utf8')}\nexport const localBrand = 'acme'\n`
    writeFileSync(join(kit, styles), changed)
    const item = JSON.parse(invoke(kit, ['export', '@local/brand-button'])) as ShadcnRegistryItem
    expect(item.meta.varo.target).toBe(target)
    expect(item.files.find(file => file.path === styles)?.content).toBe(changed)
    expect(item.files.some(file => /app\.|pages\/|varo-react-page|styled-system\//.test(file.path))).toBe(false)
    expect(item.devDependencies).toContain('weapp-pandacss')
    expect(item.dependencies).not.toContain('weapp-stylex')
    writeFileSync(join(root, 'brand.json'), JSON.stringify(item))
    invoke(root, ['add', '--registry', './brand.json', 'brand-button'])
    expect(readFileSync(join(root, styles), 'utf8')).toBe(changed)
    const button = join('src/components/ui', target === 'weapp-react' ? 'brand-button.tsx' : 'v-brand-button.vue')
    expect(readFileSync(join(root, button), 'utf8')).toBe(readFileSync(join(kit, button), 'utf8'))
    expect(existsSync(join(root, 'package.json'))).toBe(false)
  })

  it('keeps existing project files and never reinitializes over local edits', () => {
    writeFileSync(join(root, 'package.json'), '{"private":true}')
    writeFileSync(join(root, 'vite.config.ts'), 'export default {}')
    invoke(root, ['init', '--target=h5', '--style=tailwind'])
    expect(readFileSync(join(root, 'package.json'), 'utf8')).toBe('{"private":true}')
    expect(readdirSync(root).sort()).toEqual(['package.json', 'src', 'varo.json', 'varo.lock.json', 'varo.registry.json', 'vite.config.ts'])
    const styles = join(root, 'src/components/ui/brand.styles.ts')
    writeFileSync(styles, '// local')
    expect(invoke(root, ['init', '--style', 'stylex'], 1)).toMatch(/Refusing to overwrite/)
    expect(readFileSync(styles, 'utf8')).toBe('// local')
    const kit = JSON.parse(invoke(root, ['export', 'templates/ui-kit'])) as ShadcnRegistryItem
    expect(kit.meta.varo.target).toBe('h5')
    expect(kit.devDependencies).toContain('@tailwindcss/vite')
    expect(kit.dependencies).not.toContain('weapp-stylex')
    expect(JSON.parse(invoke(root, ['export', '--target', 'weapp-react', 'button'])).meta.varo.target).toBe('weapp-react')
  })

  it.each([
    ['--target', 'tt'],
    ['--style', 'constructor'],
    ['--force'],
    ['--registry', '@local=/tmp'],
    ['--registry', '@a=https://user:pass@example.org'],
    ['--registry', '@a=https://example.org?key=secret'],
    ['--registry', '@a=file:///tmp'],
    ['--registry', 'missing-scope'],
  ])('rejects invalid initialization before creating any files: %s %s', (...args) => {
    expect(invoke(root, ['init', 'kit', ...args], 1)).not.toMatch(/user:pass|key=secret/)
    expect(readdirSync(root)).toEqual([])
  })

  it('lets a new kit add components without forcing over shared helpers or modifying user edits', () => {
    invoke(root, ['init', 'nested/kit', '--target', 'h5'])
    const kit = join(root, 'nested/kit')
    const helper = join(kit, 'src/lib/cn.ts')
    const before = statSync(helper, { bigint: true })
    invoke(kit, ['add', 'button'])
    expect(statSync(helper, { bigint: true }).mtimeNs).toBe(before.mtimeNs)
    expect(existsSync(join(kit, 'src/components/ui/button.ts'))).toBe(true)
    writeFileSync(helper, '// customized')
    expect(invoke(kit, ['add', 'input', 'button'], 1)).toContain('Refusing to overwrite existing file: src/lib/cn.ts')
    expect(existsSync(join(kit, 'src/components/ui/input.ts'))).toBe(false)
    expect(readFileSync(helper, 'utf8')).toBe('// customized')
  })

  it('does not follow an ancestor symlink when creating a new project', () => {
    mkdirSync(join(root, 'outside'))
    symlinkSync('./outside', join(root, 'linked'), 'dir')
    expect(invoke(root, ['init', 'linked/nested/kit'], 1)).toContain('symbolic link')
    expect(readdirSync(join(root, 'outside'))).toEqual([])
  })

  it('preflights project-root files and symlinks before the first template write', () => {
    writeFileSync(join(root, 'varo.registry.json'), 'existing')
    expect(invoke(root, ['init'], 1)).toContain('Refusing to overwrite')
    expect(readdirSync(root)).toEqual(['varo.registry.json'])
    rmSync(join(root, 'varo.registry.json'))
    symlinkSync('./elsewhere', join(root, 'varo.json'))
    expect(invoke(root, ['init'], 1)).toMatch(/symbolic link/)
    expect(invoke(root, ['add', '--force', 'button'], 1)).toMatch(/symbolic link/)
    expect(readdirSync(root)).toEqual(['varo.json'])
  })
})

describe('named project registries', () => {
  it('reads native sources under the selected directory and never echoes malformed input', async () => {
    const directory = join(root, 'design-system/components/notice')
    mkdirSync(directory, { recursive: true })
    const manifest = join(directory, 'registry.json')
    writeFileSync(manifest, JSON.stringify({
      name: 'notice',
      type: 'component',
      title: 'Notice',
      docs: '/notice',
      description: 'Team notice',
      targets: ['h5'],
      registryDependencies: [],
      files: [{ target: 'h5', from: 'registry/components/notice/message.ts', to: 'src/message.ts' }],
    }))
    writeFileSync(join(directory, 'message.ts'), 'export const message = "News"')
    const options = { target: 'h5', projectRoot: root, registries: { '@team': './design-system' } } as const
    await installRegistryItems(['@team/notice'], options)
    expect(readFileSync(join(root, 'src/message.ts'), 'utf8')).toContain('News')
    writeFileSync(manifest, 'private-content not valid JSON')
    await expect(exportRegistryItem('@team/notice', options)).rejects.toThrow(/failed to parse JSON/)
    await expect(exportRegistryItem('@team/notice', options)).rejects.not.toThrow('private-content')
    expect(invoke(root, ['export', '--registry', manifest, 'notice'], 1)).not.toContain('private-content')
  })

  it('resolves project-relative sources, shares dependencies and isolates imports in one add', () => {
    invoke(root, ['init', 'web', '--target', 'h5', '--registry', '@red=../red.json', '--registry=@blue=../blue.json'])
    catalog(join(root, 'red.json'), 'red', 'src/ui/red.ts')
    catalog(join(root, 'blue.json'), 'blue', 'src/ui/blue.ts')
    const project = join(root, 'web')
    const result = invoke(project, ['add', '@red/entry', '@blue/entry', '@red/value'])
    expect(result.match(/\bclsx\b/g)).toEqual(['clsx'])
    for (const name of ['red', 'blue']) {
      expect(readFileSync(join(project, `src/ui/${name}.ts`), 'utf8')).toContain(`from '../lib/${name}'`)
      expect(readFileSync(join(project, `src/lib/${name}.ts`), 'utf8')).toContain(`'${name}'`)
    }
    expect(invoke(project, ['add', '--force', '@missing/button'], 1)).toMatch(/Unknown registry/)
    expect(invoke(project, ['add', '--force', '@blue/button'], 1)).toMatch(/Unknown standard registry item/)
    expect(existsSync(join(project, 'src/components/ui/button.ts'))).toBe(false)
  })

  it('keeps local edits on cross-source collision or missing dependency, even with force', async () => {
    catalog(join(root, 'first.json'), 'first', 'src/ui/entry.ts')
    catalog(join(root, 'other.json'), 'other', 'src/ui/Entry.ts')
    const options = { projectRoot: root, registries: { '@first': 'first.json', '@other': 'other.json' }, force: true }
    mkdirSync(join(root, 'src/ui'), { recursive: true })
    const path = join(root, 'src/ui/entry.ts')
    writeFileSync(path, 'mine')
    const names = ['@first/entry', '@other/entry']
    await expect(previewRegistryInstall(names, options)).rejects.toThrow(/same file/)
    await expect(installRegistryItems(names, options)).rejects.toThrow(/same file/)
    const other = JSON.parse(readFileSync(join(root, 'other.json'), 'utf8'))
    other.items.pop()
    writeFileSync(join(root, 'other.json'), JSON.stringify(other))
    await expect(installRegistryItems(names, options)).rejects.toThrow(/Unknown standard registry dependency/)
    expect(readFileSync(path, 'utf8')).toBe('mine')
    expect(existsSync(join(root, 'src/lib'))).toBe(false)
    await expect(exportRegistryItem('@other/entry', { ...options, target: 'weapp' })).rejects.toThrow(/targets h5/)
  })

  it('rejects implicit credentials and malformed project settings before writes', () => {
    writeFileSync(join(root, 'varo.json'), '{"registries":{"@private":{"tokenEnv":"PATH"}}}')
    expect(invoke(root, ['add', '@private/card'], 1)).toContain('Invalid registry')
    expect(invoke(root, ['add', '--token-env', 'PATH', '@private/card'], 1)).toContain('explicit HTTPS')
    expect(invoke(root, ['add', '--registry', 'https://example.org', '--token-env', 'VARO_TEST_MISSING_CREDENTIAL', 'card'], 1)).toMatch(/token is missing/)
    expect(readdirSync(root)).toEqual(['varo.json'])
  })
})

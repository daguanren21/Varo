// @vitest-environment node
import { Buffer } from 'node:buffer'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import process from 'node:process'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

const cli = resolve(import.meta.dirname, '../src/index.ts')
let root: string
let project: string
let source: string

function save(path: string, content: string | Buffer) {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, content)
}
function json(path: string, content: unknown) { save(path, JSON.stringify(content)) }
function local(path: string) { return join(project, path) }
function read(path: string) { return readFileSync(local(path), 'utf8') }
function run(args: string[], exit = 0) {
  const result = spawnSync(process.execPath, [cli, ...args], { cwd: project, encoding: 'utf8' })
  expect(result.status, result.stderr || result.stdout).toBe(exit)
  return result.stdout || result.stderr
}
function report(args: string[], exit = 0) {
  return JSON.parse(run([...args, '--json'], exit))
}
function snapshot() {
  return readdirSync(project, { recursive: true, encoding: 'utf8' }).sort().map((entry) => {
    const stats = statSync(local(entry), { bigint: true })
    return [entry, stats.mtimeNs, stats.isFile() ? readFileSync(local(entry)) : null]
  })
}
function publish(name: string, files: Record<string, string | Buffer>, dependencies: string[] = []) {
  const base = `components/${name}`
  const rows = Object.entries(files).map(([path, content]) => {
    save(join(source, base, path), content)
    return { target: 'h5', from: `registry/${base}/${path}`, to: `src/${path}` }
  })
  json(join(source, base, 'registry.json'), {
    name,
    type: 'component',
    title: name,
    description: name,
    docs: `/components/${name}`,
    targets: ['h5'],
    registryDependencies: dependencies,
    files: rows,
    dependencies: ['vue'],
  })
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'varo-updates-'))
  project = join(root, 'consumer')
  source = join(root, 'design')
  json(local('varo.json'), { target: 'h5', registries: { '@team': '../design' } })
})
afterEach(() => rmSync(root, { recursive: true, force: true }))

describe('CLI diff and protected updates', () => {
  it('previews actual dependency bytes without writes, then applies only upstream changes and new files', () => {
    publish('base', { 'shared.ts': 'v1\n' })
    publish('card', { 'card.ts': 'card\n', 'retired.css': 'old' }, ['base'])
    run(['add', '@team/card'])
    const original = read('varo.lock.json')
    expect(original).not.toContain(root)
    expect(original).not.toContain('v1')
    save(local('src/card.ts'), 'local design\n')
    publish('base', { 'shared.ts': 'v2\n' })
    publish('card', { 'card.ts': 'card\n', 'new.css': 'new\n' }, ['base'])
    const before = snapshot()
    const diff = report(['diff'])
    expect(report(['update', '--all', '--dry-run'])).toEqual(diff)
    expect(diff).toMatchObject({ target: 'h5', applied: false, blocked: false, dependencies: ['vue'] })
    expect(diff.files).toEqual(expect.arrayContaining([
      expect.objectContaining({ path: 'src/shared.ts', status: 'update', patch: expect.stringContaining('-v1\n+v2') }),
      expect.objectContaining({ path: 'src/card.ts', status: 'local' }),
      expect.objectContaining({ path: 'src/new.css', status: 'add', patch: expect.stringContaining('--- /dev/null') }),
      expect.objectContaining({ path: 'src/retired.css', status: 'retired' }),
    ]))
    expect(snapshot()).toEqual(before)
    expect(run(['update', '@team/card'])).toContain('update src/shared.ts')
    expect(read('src/shared.ts')).toBe('v2\n')
    expect(read('src/card.ts')).toBe('local design\n')
    expect(read('src/retired.css')).toBe('old')
    expect(read('src/new.css')).toBe('new\n')
    const after = snapshot()
    expect(report(['update', '--all']).files).toContainEqual({ path: 'src/card.ts', status: 'local' })
    expect(snapshot()).toEqual(after)
    publish('card', { 'card.ts': 'another design\n', 'new.css': 'new\n' }, ['base'])
    expect(report(['update', '@team/card'], 1).files).toContainEqual({ path: 'src/card.ts', status: 'conflict' })
    expect(snapshot()).toEqual(after)
  })

  it('reports dependencies dropped from the complete selection but does not retire another component’s shared files', () => {
    publish('shared', { 'shared.ts': 'shared' })
    publish('first', { 'first.ts': 'first' }, ['shared'])
    publish('second', { 'second.ts': 'second' }, ['shared'])
    run(['add', '@team/first', '@team/second'])
    publish('first', { 'first.ts': 'v2' })
    expect(run(['diff', '@team/first'])).not.toContain('retired src/shared.ts')
    publish('second', { 'second.ts': 'v2' })
    expect(run(['update', '--all'])).toContain('retired src/shared.ts')
    expect(read('src/shared.ts')).toBe('shared')
    expect(read('src/first.ts')).toBe('v2')
  })

  it('blocks an entire mixed batch on a local deletion or divergent change, and accepts manual convergence', () => {
    publish('a', { 'a.ts': 'a' })
    publish('b', { 'b.ts': 'b', 'keep.ts': 'keep' })
    run(['add', '@team/a', '@team/b'])
    rmSync(local('src/b.ts'))
    save(local('src/keep.ts'), 'mine')
    publish('a', { 'a.ts': 'new a' })
    expect(report(['diff', '@team/b']).files).toContainEqual(expect.objectContaining({ path: 'src/b.ts', status: 'deleted' }))
    publish('b', { 'b.ts': 'new b', 'keep.ts': 'new keep' })
    const before = snapshot()
    const failure = report(['update', '--all'], 1)
    expect(failure.blocked).toBe(true)
    expect(failure.applied).toBe(false)
    expect(failure.files.filter((f: { status: string }) => f.status === 'conflict')).toHaveLength(2)
    expect(run(['update', '--force', '@team/b'], 1)).toContain('--force')
    expect(snapshot()).toEqual(before)
    save(local('src/b.ts'), 'new b')
    save(local('src/keep.ts'), 'new keep')
    const adopted = statSync(local('src/b.ts'), { bigint: true })
    expect(report(['update', '--all']).applied).toBe(true)
    expect(read('src/a.ts')).toBe('new a')
    expect(statSync(local('src/b.ts'), { bigint: true }).ino).toBe(adopted.ino)
    expect(run(['diff'])).toContain('Already up to date')
  })

  it('never replaces an untracked legacy file, adopts identical bytes and rejects later collisions', () => {
    publish('a', { 'a.ts': 'first' })
    save(local('src/a.ts'), 'older, edited')
    const before = snapshot()
    expect(run(['diff', '@team/a'])).toContain('-older, edited')
    expect(run(['update', '@team/a'], 1)).toContain('untracked src/a.ts')
    expect(snapshot()).toEqual(before)
    save(local('src/a.ts'), 'first')
    expect(run(['update', '@team/a'])).toContain('adopt src/a.ts')
    publish('a', { 'a.ts': 'second', 'new.ts': 'proposed' })
    save(local('src/new.ts'), 'consumer')
    const saved = snapshot()
    expect(run(['update', '@team/a'], 1)).toContain('untracked src/new.ts')
    expect(snapshot()).toEqual(saved)
  })

  it('uses post-relocation bytes for standard items, including the first clean comparison', () => {
    const path = join(source, 'kit.json')
    const args = ['--registry', path, 'kit']
    const publishKit = (text: string) => json(path, {
      name: 'kit',
      type: 'registry:file',
      files: [
        { path: 'app.ts', target: 'src/ui/app.ts', type: 'registry:file', content: `import { label } from './labels'\n${text}` },
        { path: 'labels.ts', target: 'src/lib/words.ts', type: 'registry:file', content: 'export const label = "A"' },
      ],
    })
    publishKit('export { label }')
    run(['add', ...args])
    expect(read('src/ui/app.ts')).toContain('from \'../lib/words\'')
    expect(run(['diff', ...args])).toContain('Already up to date')
    publishKit('export const name = label')
    const patch = run(['diff', ...args])
    expect(patch).toContain('from \'../lib/words\'')
    expect(patch).not.toContain('from \'./labels\'')
    expect(run(['update', '--all'], 1)).toContain('--registry')
    run(['update', '--all', '--registry', path])
    expect(read('src/ui/app.ts')).toContain('export const name = label')
  })

  it('refuses destination names that cannot be represented by a valid lock before creating files', () => {
    const registry = join(source, 'items.json')
    json(registry, {
      name: 'entry',
      type: 'registry:file',
      files: [
        { type: 'registry:file', path: 'safe.txt', content: 'safe', target: 'src/safe.txt' },
        { type: 'registry:file', path: 'bad.txt', content: 'bad', target: 'src/bad\u009Bname.txt' },
      ],
    })
    const before = snapshot()
    expect(run(['add', '--registry', registry, 'entry'], 1)).not.toContain('\u009B')
    expect(snapshot()).toEqual(before)
  })

  it('keeps binary data byte-exact but out of previews', () => {
    publish('logo', { 'logo.bin': Buffer.from([0, 255, 1]) })
    run(['add', '@team/logo'])
    const incoming = Buffer.from([0, 14, 255])
    publish('logo', { 'logo.bin': incoming })
    const preview = report(['diff', '@team/logo']).files[0]
    expect(preview.summary).toMatch(/binary/i)
    expect(preview.patch).toBeUndefined()
    run(['update', '@team/logo'])
    expect(readFileSync(local('src/logo.bin'))).toEqual(incoming)
  })

  it('rejects tampered metadata, changed sources, alternate owners, profile switches and symlink destinations', () => {
    publish('one', { 'same.ts': 'first' })
    publish('other', { 'same.ts': 'next' })
    run(['add', '@team/one'])
    expect(run(['update', '@team/other'], 1)).toContain('foreign src/same.ts')
    expect(run(['update', '--target=weapp', '@team/one'], 1)).toContain('target')
    json(local('varo.json'), { target: 'h5', registries: { '@team': '..' } })
    expect(run(['update', '--all'], 1)).toContain('source changed')
    json(local('varo.json'), { target: 'h5', registries: { '@team': '../design' } })
    const original = read('varo.lock.json')
    save(local('varo.lock.json'), '{broken secret-value')
    expect(run(['diff'], 1)).not.toContain('secret-value')
    const lock = JSON.parse(original)
    lock.files['../outside'] = lock.files['src/same.ts']
    json(local('varo.lock.json'), lock)
    expect(run(['update', '--all'], 1)).toContain('Invalid varo.lock.json')
    expect(read('src/same.ts')).toBe('first')
    rmSync(local('varo.lock.json'))
    symlinkSync('../not-there', local('varo.lock.json'))
    expect(run(['update', '@team/one'], 1)).toContain('symbolic link')
    rmSync(local('varo.lock.json'))
    save(local('varo.lock.json'), original)
    rmSync(local('src/same.ts'))
    symlinkSync('../varo.json', local('src/same.ts'))
    expect(run(['diff'], 1)).toContain('symbolic link')
    expect(existsSync(join(root, 'outside'))).toBe(false)
  })

  it('infers an installed target outside a configured project; init tracks only the editable closure', () => {
    rmSync(local('varo.json'))
    run(['add', '--target', 'h5', 'button'])
    expect(report(['diff', 'button']).target).toBe('h5')
    run(['init', 'kit', '--target', 'weapp-react', '--style', 'panda'])
    project = local('kit')
    const files = report(['diff']).files.map((row: { path: string }) => row.path)
    expect(files).toContain('src/components/ui/brand-button.tsx')
    expect(files).toContain('src/lib/varo-react-page.ts')
    expect(files).not.toContain('src/app.ts')
    expect(files).not.toContain('package.json')
    expect(run(['update', '--all', 'button'], 1)).toContain('not both')
  })
})

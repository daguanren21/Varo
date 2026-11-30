// @vitest-environment node
import { execFileSync } from 'node:child_process'
import { mkdtemp, readFile, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const playground = resolve(import.meta.dirname, '..')
const authoritative = resolve(playground, '../../registry/components/agent-a2ui/build')
const core = dirname(await realpath(resolve(playground, 'node_modules/@a2ui/web_core/package.json')))
const basic = resolve(core, 'src/v1_0/schemas/catalogs/basic')

describe('precompiled A2UI validation', () => {
  it('matches the installed Core on the complete Basic Catalog and four wire messages', () => {
    execFileSync(process.execPath, [
      resolve(authoritative, 'catalog/test.mjs'),
      core,
      resolve(basic, 'catalog.json'),
      resolve(basic, 'examples'),
    ], { timeout: 15_000 })
    execFileSync(process.execPath, [resolve(authoritative, 'wire/entry.test.mjs')], {
      env: { ...process.env, A2UI_CORE_ROOT: core },
      timeout: 15_000,
    })
  }, 35_000)

  it('prepares the complete Basic Catalog without introducing component imports', async () => {
    const directory = await mkdtemp(resolve(tmpdir(), 'varo-basic-a2ui-'))
    try {
      const options = {
        catalogs: [resolve(basic, 'catalog.json')],
        subpackageRoot: 'pages/agent-a2ui',
        configFile: resolve(playground, 'vite.config.ts'),
        artifactsDir: directory,
      }
      const prepared = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', `
        import { defineVaroA2ui } from ${JSON.stringify(new URL('../src/lib/varo-a2ui/entry.mjs', import.meta.url).href)}
        const result = await defineVaroA2ui(JSON.parse(process.argv[1]))
        console.log(JSON.stringify({ artifactsDir: result.artifactsDir, chunkGroup: result.chunkGroup }))
      `, JSON.stringify(options)], { encoding: 'utf8', cwd: playground }))
      const catalogs = await readFile(resolve(prepared.artifactsDir, 'catalogs.mjs'), 'utf8')
      expect(catalogs).toContain('DateTimeInput')
      expect(catalogs).toContain('formatString')
      expect(catalogs).not.toMatch(/\.vue['"]/)
      expect(prepared.chunkGroup.name).toBe('pages/agent-a2ui/a2ui-runtime')
    }
    finally {
      await rm(directory, { recursive: true, force: true })
    }
  })
})

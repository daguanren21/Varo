import assert from 'node:assert/strict'
import { readFile, realpath } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const A2UI_VERSION = '0.0.0-alpha.0'
export const CORE_VERSION = '0.16.1'

function configPath(value) {
  if (value instanceof URL) { return fileURLToPath(value) }
  assert.equal(typeof value, 'string', 'configFile must be an absolute path or file URL')
  return value.startsWith('file:') ? fileURLToPath(value) : value
}

async function findInstalledPackage(start, expectedName) {
  let directory = dirname(start)
  while (true) {
    try {
      const packageDirectory = resolve(directory, 'node_modules', ...expectedName.split('/'))
      const manifest = JSON.parse(await readFile(resolve(packageDirectory, 'package.json'), 'utf8'))
      assert.equal(manifest.name, expectedName, `Unexpected package at ${packageDirectory}`)
      return { root: await realpath(packageDirectory), manifest }
    }
    catch (error) {
      if (error?.code !== 'ENOENT') { throw error }
    }
    const parent = dirname(directory)
    if (parent === directory) { throw new Error(`Cannot locate ${expectedName} from ${start}`) }
    directory = parent
  }
}

export async function resolveA2uiPackages(configFile) {
  const a2ui = await findInstalledPackage(configPath(configFile), '@wevu/a2ui')
  assert.equal(a2ui.manifest.version, A2UI_VERSION, `@wevu/a2ui must be ${A2UI_VERSION}`)
  const core = await findInstalledPackage(resolve(a2ui.root, 'package.json'), '@a2ui/web_core')
  assert.equal(core.manifest.version, CORE_VERSION, `@a2ui/web_core must be ${CORE_VERSION}`)
  assert.equal(a2ui.manifest.dependencies?.['@a2ui/web_core'], CORE_VERSION, '@wevu/a2ui must resolve its pinned Core')
  return {
    a2uiRoot: a2ui.root,
    a2uiManifest: a2ui.manifest,
    coreRoot: core.root,
    coreManifest: core.manifest,
  }
}

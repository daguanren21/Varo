import assert from 'node:assert/strict'
import { readFile, realpath } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const A2UI_VERSION = '0.0.0-alpha.0'
export const CORE_VERSION = '0.16.1'

interface PackageManifest {
  readonly name: string
  readonly version: string
  readonly dependencies?: Readonly<Record<string, unknown>>
}

interface InstalledPackage {
  readonly root: string
  readonly manifest: PackageManifest
}

export interface A2uiPackages {
  readonly a2uiRoot: string
  readonly a2uiManifest: PackageManifest
  readonly coreRoot: string
  readonly coreManifest: PackageManifest
}

function configPath(value: string | URL): string {
  if (value instanceof URL) { return fileURLToPath(value) }
  assert.equal(typeof value, 'string', 'configFile must be an absolute path or file URL')
  return value.startsWith('file:') ? fileURLToPath(value) : value
}

function readPackageManifest(value: unknown, packageDirectory: string, expectedName: string): PackageManifest {
  assert(value && typeof value === 'object', `Invalid package at ${packageDirectory}`)
  assert('name' in value && value.name === expectedName, `Unexpected package at ${packageDirectory}`)
  assert('version' in value && typeof value.version === 'string', `Missing version at ${packageDirectory}`)
  const dependencies = 'dependencies' in value ? value.dependencies : undefined
  assert(dependencies === undefined || (dependencies && typeof dependencies === 'object' && !Array.isArray(dependencies)), `Invalid dependencies at ${packageDirectory}`)
  return { name: expectedName, version: value.version, dependencies: dependencies as Record<string, unknown> | undefined }
}

async function findInstalledPackage(start: string, expectedName: string): Promise<InstalledPackage> {
  let directory = dirname(start)
  while (true) {
    try {
      const packageDirectory = resolve(directory, 'node_modules', ...expectedName.split('/'))
      const manifest = readPackageManifest(JSON.parse(await readFile(resolve(packageDirectory, 'package.json'), 'utf8')), packageDirectory, expectedName)
      return { root: await realpath(packageDirectory), manifest }
    }
    catch (error) {
      if (!(error instanceof Error) || !('code' in error) || error.code !== 'ENOENT') { throw error }
    }
    const parent = dirname(directory)
    if (parent === directory) { throw new Error(`Cannot locate ${expectedName} from ${start}`) }
    directory = parent
  }
}

export async function resolveA2uiPackages(configFile: string | URL): Promise<A2uiPackages> {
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

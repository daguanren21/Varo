import assert from 'node:assert/strict'
import { createHash, randomUUID } from 'node:crypto'
import { access, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { compileCatalog } from './catalog/entry.mjs'
import { catalogKey } from './core/catalog-key.mjs'
import { compileStandardSchemas } from './core/compile-standards.mjs'
import { a2uiChunkGroup, createVaroA2uiPlugin } from './core/plugin.mjs'
import { resolveA2uiPackages } from './core/resolve.mjs'
import { compileWire } from './wire/entry.mjs'

const buildRoot = dirname(fileURLToPath(import.meta.url))
const buildCoreRoot = resolve(buildRoot, 'core')
const catalogRuntime = resolve(buildRoot, 'catalog/runtime.mjs')
const buildContract = 'varo-a2ui-precompiled-1'

function configPath(value) {
  if (value instanceof URL) { return fileURLToPath(value) }
  assert.equal(typeof value, 'string', 'configFile is required')
  const path = value.startsWith('file:') ? fileURLToPath(value) : value
  assert(isAbsolute(path), 'configFile must be absolute')
  return path
}

function assertOutsideSource(configDirectory, directory) {
  const source = resolve(configDirectory, 'src')
  const path = relative(source, directory)
  assert(path === '..' || path.startsWith(`..${sep}`), 'A2UI build artifacts must stay outside src')
}

function normalizeSubpackageRoot(value) {
  assert.equal(typeof value, 'string', 'subpackageRoot is required')
  assert(/^[\w-]+(?:\/[\w-]+)*$/.test(value), 'subpackageRoot must be an ordinary relative mini-program package root')
  return value.replace(/\/$/, '')
}

async function readCatalogs(paths) {
  assert(Array.isArray(paths) && paths.length > 0, 'catalogs must contain at least one absolute JSON path')
  return Promise.all(paths.map(async (path) => {
    assert(isAbsolute(path), `Catalog path must be absolute: ${path}`)
    const json = JSON.parse(await readFile(path, 'utf8'))
    assert.equal(json.protocolVersion?.replace(/^v/, ''), '1.0', `Catalog must target A2UI 1.0: ${path}`)
    return { path, json }
  }))
}

function catalogsModule(entries) {
  return `import { createCompiledCatalog } from '@varo/a2ui-precompiled/catalog-runtime'
import { catalogKey } from '@varo/a2ui-precompiled/catalog-key'
import { catalogStandards } from '@varo/a2ui-precompiled/standards'

const entries = new Map(JSON.parse(${JSON.stringify(JSON.stringify(entries))}))
const version = value => String(value).trim().replace(/^v(?=\\d)/i, '')

export function loadCatalog(json, protocolVersion, catalogId) {
  const compiled = entries.get(catalogKey(json))
  if (!compiled || (protocolVersion !== undefined && version(protocolVersion) !== version(compiled.catalog.protocolVersion)) ||
      (catalogId !== undefined && catalogId !== compiled.catalog.id)) {
    throw new TypeError('Catalog was not registered at build time or has changed. Recompile the catalog.')
  }
  const catalog = createCompiledCatalog(compiled, catalogStandards)
  for (const component of catalog.components.values()) {
    component.schema.compiledMixinLayout = component.compiledMixinLayout
  }
  return catalog
}
`
}

export async function defineVaroA2ui(options) {
  const configFile = configPath(options?.configFile)
  const configDirectory = dirname(configFile)
  const subpackageRoot = normalizeSubpackageRoot(options?.subpackageRoot)
  const artifactsBase = resolve(options?.artifactsDir ?? resolve(configDirectory, '.varo/a2ui'))
  assertOutsideSource(configDirectory, artifactsBase)
  const packages = await resolveA2uiPackages(configFile)
  const catalogs = await readCatalogs(options.catalogs)
  const compiledEntries = []
  const commonNames = new Set()
  for (const { json } of catalogs) {
    const compiled = await compileCatalog(json, { coreRoot: packages.coreRoot })
    for (const key of Object.keys(compiled.definitions ?? {})) {
      const name = /^common:\$defs\/([A-Za-z][A-Za-z0-9]*)$/.exec(key)?.[1]
      if (name) {
        commonNames.add(name)
        compiled.definitions[key] = { kind: 'standard', name }
      }
    }
    compiledEntries.push([catalogKey(json), compiled])
  }
  const artifactSources = {
    'wire.mjs': await compileWire({ coreRoot: packages.coreRoot }),
    'standards.mjs': await compileStandardSchemas(packages.coreRoot, commonNames),
    'catalogs.mjs': catalogsModule(compiledEntries),
    'manifest.json': `${JSON.stringify({
      protocolVersion: '1.0',
      buildContract,
      a2uiVersion: packages.a2uiManifest.version,
      coreVersion: packages.coreManifest.version,
      subpackageRoot,
      catalogs: catalogs.map(({ path, json }) => ({
        path,
        catalogId: json.catalogId,
        sha256: createHash('sha256').update(JSON.stringify(json)).digest('hex'),
      })),
    }, null, 2)}\n`,
  }
  const fingerprint = createHash('sha256').update(JSON.stringify(artifactSources)).digest('hex').slice(0, 16)
  const artifactsDir = resolve(artifactsBase, fingerprint)
  const temporaryDir = resolve(artifactsBase, `${fingerprint}.tmp-${process.pid}-${randomUUID()}`)
  await mkdir(temporaryDir, { recursive: true })
  try {
    await Promise.all(Object.entries(artifactSources).map(([name, source]) => writeFile(resolve(temporaryDir, name), source)))
    try {
      await rename(temporaryDir, artifactsDir)
    }
    catch (error) {
      if (error?.code !== 'EEXIST' && error?.code !== 'ENOTEMPTY') { throw error }
      await access(resolve(artifactsDir, 'manifest.json'))
      await rm(temporaryDir, { recursive: true, force: true })
    }
  }
  catch (error) {
    await rm(temporaryDir, { recursive: true, force: true })
    throw error
  }
  const prepared = {
    ...packages,
    artifactsDir,
    buildCoreRoot,
    catalogRuntime,
    subpackageRoot,
  }
  const plugin = createVaroA2uiPlugin(prepared)
  return {
    plugin,
    plugins: [plugin],
    chunkGroup: a2uiChunkGroup(prepared),
    artifactsDir,
    manifest: resolve(artifactsDir, 'manifest.json'),
    isRuntimeModule: id => id.split('?')[0].startsWith(`${packages.coreRoot}/`)
      || id.split('?')[0].startsWith(`${packages.a2uiRoot}/`)
      || id.split('?')[0].startsWith(`${artifactsDir}/`),
  }
}

export const varoA2ui = defineVaroA2ui

import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { transformA2uiSource, transformCoreSource } from './source-transform.mjs'

const aliases = {
  '@varo/a2ui-precompiled/schema-runtime': 'schema-runtime.mjs',
  '@varo/a2ui-precompiled/runtime-json': 'runtime-json.mjs',
}

const coreEntries = {
  '@a2ui/web_core': 'src/index.js',
  '@a2ui/web_core/catalog': 'src/catalog/index.js',
  '@a2ui/web_core/state': 'src/state/index.js',
  '@a2ui/web_core/processing': 'src/processing/index.js',
  '@a2ui/web_core/resolution': 'src/resolution/index.js',
  '@a2ui/web_core/rendering': 'src/resolution/index.js',
  '@a2ui/web_core/validation': 'src/validation/index.js',
  '@a2ui/web_core/validating': 'src/validation/integrity-checker.js',
  '@a2ui/web_core/reactivity': 'src/reactivity/index.js',
  '@a2ui/web_core/expressions': 'src/expressions/index.js',
  '@a2ui/web_core/adapters': 'src/processing/adapters/index.js',
  '@a2ui/web_core/errors': 'src/errors.js',
  '@a2ui/web_core/events': 'src/common/events.js',
  '@a2ui/web_core/semver': 'src/common/semver.js',
  '@a2ui/web_core/v1_0': 'src/v1_0/index.js',
}

export function isA2uiRuntimeModule(id, prepared) {
  const clean = id.split('?')[0]
  return clean.startsWith(`${prepared.coreRoot}/`)
    || clean.startsWith(`${prepared.a2uiRoot}/`)
    || clean.startsWith(`${prepared.artifactsDir}/`)
    || clean.startsWith(`${prepared.buildCoreRoot}/`)
    || clean === prepared.catalogRuntime
}

function coreEntry(source, coreRoot) {
  const entry = coreEntries[source]
  if (entry) { return resolve(coreRoot, entry) }
  if (source.startsWith('@a2ui/web_core/')) {
    throw new Error(`The Varo A2UI state runtime does not expose '${source}'.`)
  }
  return undefined
}

function internalAlias(source, prepared) {
  if (source === '@a2ui/web_core-precompiled/uax31') { return resolve(prepared.coreRoot, 'src/common/uax31.js') }
  if (source === '@varo/a2ui-precompiled/catalogs') { return resolve(prepared.artifactsDir, 'catalogs.mjs') }
  if (source === '@varo/a2ui-precompiled/standards') { return resolve(prepared.artifactsDir, 'standards.mjs') }
  if (source === '@varo/a2ui-precompiled/wire') { return resolve(prepared.artifactsDir, 'wire.mjs') }
  if (source === '@varo/a2ui-precompiled/catalog-runtime') { return prepared.catalogRuntime }
  if (source === '@varo/a2ui-precompiled/catalog-key') { return resolve(prepared.buildCoreRoot, 'catalog-key.mjs') }
  const coreFile = aliases[source]
  return coreFile ? resolve(prepared.buildCoreRoot, coreFile) : undefined
}

export function createVaroA2uiPlugin(prepared) {
  return {
    name: 'varo-a2ui-precompiled-runtime',
    enforce: 'pre',
    resolveId(source, importer) {
      const internal = internalAlias(source, prepared)
      if (internal) { return internal }
      const core = coreEntry(source, prepared.coreRoot)
      if (core) { return core }
      if (source === 'zod' || source.startsWith('zod/')) {
        assert(!isA2uiRuntimeModule(importer ?? '', prepared), `Zod reached the Varo A2UI runtime through ${importer}`)
      }
      return null
    },
    async load(id) {
      const path = id.split('?')[0]
      if (!path.startsWith(`${prepared.a2uiRoot}/`) || !/\/dist\/(?:session|projection)\.mjs$/.test(path)) { return null }
      const code = await readFile(path, 'utf8')
      return { code: transformA2uiSource(code, path, prepared), map: null }
    },
    transform(code, id) {
      if (id.split('?')[0].startsWith(`${prepared.coreRoot}/`)) {
        const transformed = transformCoreSource(code, id, prepared)
        const runtimeCode = transformed ?? code
        assert(!/(?:from|import\s*\()\s*['"](?:zod[/'"]|zod-to-json-schema)/.test(runtimeCode), `Schema compiler reached A2UI runtime through ${id}`)
        assert(!/from\s*['"][^'"]*\/rpc[/'"]/.test(runtimeCode), `RPC reached A2UI runtime through ${id}`)
        return transformed === null ? null : { code: transformed, map: null }
      }
      return null
    },
    generateBundle(_options, bundle) {
      const modules = Object.values(bundle)
        .filter(item => item.type === 'chunk')
        .flatMap(chunk => Object.keys(chunk.modules))
      const forbidden = modules.filter(id => isA2uiRuntimeModule(id, prepared)
        && /node_modules[/\\]zod[/\\]|zod-to-json-schema|[/\\]src[/\\]rpc[/\\]|schema_generator|schema_serializer|spec_shape/.test(id))
      assert.deepEqual(forbidden, [], `Unexpected validation/export dependency in A2UI runtime: ${forbidden.join(', ')}`)
    },
  }
}

export function a2uiChunkGroup(prepared) {
  return {
    name: `${prepared.subpackageRoot}/a2ui-runtime`,
    test: id => isA2uiRuntimeModule(id, prepared),
    priority: 2,
    minShareCount: 1,
    includeDependenciesRecursively: false,
  }
}

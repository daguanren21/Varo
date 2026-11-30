import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const toolingCache = new Map()

async function loadTooling(coreRoot) {
  const absolute = resolve(coreRoot)
  if (!toolingCache.has(absolute)) {
    toolingCache.set(absolute, Promise.all([
      import(/* @vite-ignore */ pathToFileURL(resolve(absolute, 'src/catalog/index.js')).href),
      import(/* @vite-ignore */ pathToFileURL(resolve(absolute, 'src/catalog/component_envelope.js')).href),
      readFile(resolve(absolute, 'src/v1_0/schemas/common_types.json'), 'utf8').then(JSON.parse),
    ]).then(([catalog, envelope, common]) => ({
      Catalog: catalog.Catalog,
      componentMixinLayout: envelope.componentMixinLayout,
      common,
    })))
  }
  return toolingCache.get(absolute)
}

const schemaKeys = new Set([
  '$ref',
  'type',
  'const',
  'enum',
  'default',
  'description',
  'title',
  'properties',
  'required',
  'additionalProperties',
  'unevaluatedProperties',
  'items',
  'oneOf',
  'anyOf',
  'allOf',
  'not',
  'minimum',
  'maximum',
  'minLength',
  'maxLength',
  'pattern',
  'propertyNames',
  'minItems',
  'maxItems',
  'patternProperties',
  'allowedParents',
  'allowedChildren',
  'returnType',
  'allowedCallers',
  'requiresUserActivation',
  'metadata',
  'discriminator',
  'if',
  'then',
  'else',
  'format',
])

function resolvePointer(root, fragment) {
  if (!fragment.startsWith('#/')) { throw new Error(`Unsupported reference fragment '${fragment}'`) }
  let value = root
  for (const token of fragment.slice(2).split('/')) {
    const key = token.replace(/~1/g, '/').replace(/~0/g, '~')
    if (!value || typeof value !== 'object' || !Object.hasOwn(value, key)) { throw new Error(`Unresolved reference '${fragment}'`) }
    value = value[key]
  }
  return value
}

function compileReference(ref, context) {
  const [file, fragment = ''] = ref.split('#')
  const pointer = fragment.startsWith('/') ? fragment.slice(1) : fragment
  if (file === 'common_types.json') {
    resolvePointer(context.common, `#${fragment}`)
    const target = `common:${pointer}`
    context.referenced?.add(target)
    return target
  }
  if (file === '' || file === 'catalog.json') {
    const name = fragment.split('/').at(-1)
    if (name === 'anyFunction') {
      context.referenced?.add('catalog:anyFunction')
      return 'catalog:anyFunction'
    }
    const source = file === '' ? context.document : context.catalog
    resolvePointer(source, `#${fragment}`)
    const target = `${file === '' ? context.documentKind : 'catalog'}:${pointer}`
    context.referenced?.add(target)
    return target
  }
  throw new Error(`Unsupported reference document '${file}'`)
}

export function compileValidatorSchema(schema, context, path = '#') {
  if (schema === true) { return { kind: 'any' } }
  if (schema === false) { return { kind: 'never' } }
  if (!schema || typeof schema !== 'object' || Array.isArray(schema)) { throw new Error(`Expected schema object at ${path}`) }
  for (const key of Object.keys(schema)) {
    if (!schemaKeys.has(key)) { throw new Error(`Unsupported JSON Schema keyword '${key}' at ${path}`) }
  }
  if (schema.$ref) { return { kind: 'ref', target: compileReference(schema.$ref, context), description: schema.description } }
  const node = { kind: 'schema' }
  for (const key of ['type', 'const', 'enum', 'default', 'description', 'minimum', 'maximum', 'minLength', 'maxLength', 'pattern', 'minItems', 'maxItems', 'format']) {
    if (schema[key] !== undefined) { node[key === 'default' ? 'defaultValue' : key] = schema[key] }
  }
  if (schema.properties) { node.properties = Object.fromEntries(Object.entries(schema.properties).map(([key, child]) => [key, compileValidatorSchema(child, context, `${path}/properties/${key}`)])) }
  if (schema.patternProperties) {
    node.patternProperties = Object.entries(schema.patternProperties).map(([pattern, child]) => ({
      pattern,
      schema: compileValidatorSchema(child, context, `${path}/patternProperties/${pattern}`),
    }))
  }
  if (schema.required) { node.required = [...schema.required] }
  if (schema.additionalProperties !== undefined) {
    node.additional = typeof schema.additionalProperties === 'object'
      ? compileValidatorSchema(schema.additionalProperties, context, `${path}/additionalProperties`)
      : schema.additionalProperties
  }
  if (schema.unevaluatedProperties !== undefined) {
    node.unevaluated = typeof schema.unevaluatedProperties === 'object'
      ? compileValidatorSchema(schema.unevaluatedProperties, context, `${path}/unevaluatedProperties`)
      : schema.unevaluatedProperties
  }
  if (schema.items) { node.items = compileValidatorSchema(schema.items, context, `${path}/items`) }
  if (schema.propertyNames) { node.propertyNames = compileValidatorSchema(schema.propertyNames, context, `${path}/propertyNames`) }
  for (const key of ['oneOf', 'anyOf', 'allOf']) {
    if (!schema[key]) { continue }
    const requiredGroups = key === 'anyOf' && schema[key].every(branch =>
      branch && typeof branch === 'object' && !Array.isArray(branch)
      && Object.keys(branch).every(name => name === 'required')
      && Array.isArray(branch.required) && branch.required.length > 0)
    if (requiredGroups) {
      node.requiredAny = schema[key].map(branch => [...branch.required])
    }
    else { node[key] = schema[key].map((branch, index) => compileValidatorSchema(branch, context, `${path}/${key}/${index}`)) }
  }
  if (schema.not) { node.not = compileValidatorSchema(schema.not, context, `${path}/not`) }
  return node
}

export function compileSchemaMetadata(schema, seen = new Map()) {
  if (!schema || typeof schema !== 'object' || !schema._def) { throw new Error('Expected a build-time Zod schema') }
  if (seen.has(schema)) { throw new Error(`Cyclic Zod metadata graph is unsupported at ${schema._def.typeName}`) }
  const nextSeen = new Map(seen).set(schema, true)
  const def = schema._def
  const node = { typeName: def.typeName, description: def.description, a2uiChildRef: def.a2uiChildRef }
  if (def.typeName === 'ZodObject') {
    const shape = typeof def.shape === 'function' ? def.shape() : schema.shape
    node.shape = Object.fromEntries(Object.entries(shape).map(([key, child]) => [key, compileSchemaMetadata(child, nextSeen)]))
    node.unknownKeys = def.unknownKeys
  }
  for (const key of ['innerType', 'schema', 'type', 'valueType', 'keyType', 'left', 'right', 'in', 'out', 'catchall']) {
    if (def[key]?._def) { node[key] = compileSchemaMetadata(def[key], nextSeen) }
  }
  if (def.options) {
    const options = def.options instanceof Map ? [...def.options.values()] : [...def.options]
    node.options = options.map(option => compileSchemaMetadata(option, nextSeen))
  }
  if (def.value !== undefined) { node.value = def.value }
  if (def.values !== undefined) { node.values = def.values }
  if (def.defaultValue) { node.defaultValue = def.defaultValue() }
  if (def.effect) { node.effectType = def.effect.type }
  if (def.checks) { node.checks = def.checks.map(check => ({ ...check, regex: check.regex?.source })) }
  const supported = new Set([
    'ZodObject',
    'ZodUnion',
    'ZodArray',
    'ZodString',
    'ZodDefault',
    'ZodOptional',
    'ZodNumber',
    'ZodEffects',
    'ZodRecord',
    'ZodUnknown',
    'ZodLiteral',
    'ZodEnum',
    'ZodBoolean',
    'ZodAny',
    'ZodIntersection',
    'ZodPipeline',
    'ZodLazy',
    'ZodNullable',
    'ZodNever',
  ])
  if (!supported.has(def.typeName)) { throw new Error(`Unsupported Zod metadata node '${def.typeName}'`) }
  return node
}

function compactMetadata(roots) {
  const definitions = []
  const keys = new Map()
  const childKeys = new Set([
    'innerType',
    'schema',
    'type',
    'valueType',
    'keyType',
    'left',
    'right',
    'in',
    'out',
    'catchall',
  ])
  function intern(node) {
    const compact = {}
    for (const [key, value] of Object.entries(node)) {
      if (key === 'shape') {
        compact.shape = Object.fromEntries(Object.entries(value).map(([name, child]) => [name, intern(child)]))
      }
      else if (key === 'options') {
        compact.options = value.map(intern)
      }
      else if (childKeys.has(key)) {
        compact[key] = intern(value)
      }
      else {
        compact[key] = value
      }
    }
    const signature = JSON.stringify(compact)
    const existing = keys.get(signature)
    if (existing !== undefined) { return existing }
    const id = definitions.length
    keys.set(signature, id)
    definitions.push(compact)
    return id
  }
  return { definitions, roots: roots.map(intern) }
}

function componentValidatorSchema(authored) {
  function strip(schema) {
    if (!schema || typeof schema !== 'object' || Array.isArray(schema)) { return schema }
    const result = structuredClone(schema)
    if (result.properties) {
      delete result.properties.id
      delete result.properties.component
      delete result.properties['@catalogId']
    }
    if (result.required) { result.required = result.required.filter(key => !['id', 'component', '@catalogId'].includes(key)) }
    for (const key of ['allOf', 'anyOf', 'oneOf']) {
      if (result[key]) { result[key] = result[key].map(strip) }
    }
    if (result.not) { result.not = strip(result.not) }
    return result
  }
  const schema = strip(authored)
  if (schema.allOf && schema.type === undefined) { schema.type = 'object' }
  if (schema.additionalProperties === undefined && schema.unevaluatedProperties === undefined) {
    if (schema.allOf) {
      schema.unevaluatedProperties = false
    }
    else { schema.additionalProperties = false }
  }
  return schema
}

function functionArgumentsSchema(authored) {
  if (authored?.properties?.args) { return authored.properties.args }
  if (authored?.parameters) { return authored.parameters }
  throw new Error('Catalog function must declare properties.args or parameters')
}

function compileDefinitions(catalog, common, referenced) {
  const definitions = Object.create(null)
  const pending = [...referenced]
  for (let index = 0; index < pending.length; index++) {
    const target = pending[index]
    if (Object.hasOwn(definitions, target)) { continue }
    const nextReferences = new Set()
    const contextBase = { catalog, common, referenced: nextReferences }
    if (target === 'catalog:anyFunction') {
      const refs = Object.keys(catalog.functions ?? {}).map((name) => {
        const functionTarget = `catalogFunction:${name}`
        nextReferences.add(functionTarget)
        return { kind: 'ref', target: functionTarget }
      })
      definitions[target] = refs.length === 0 ? { kind: 'never' } : { kind: 'schema', oneOf: refs }
    }
    else {
      const separator = target.indexOf(':')
      const kind = target.slice(0, separator)
      const pointer = target.slice(separator + 1)
      if (kind === 'common') {
        const schema = resolvePointer(common, `#/${pointer}`)
        definitions[target] = compileValidatorSchema(schema, { ...contextBase, document: common, documentKind: 'common' }, `common#/${pointer}`)
      }
      else if (kind === 'catalog') {
        const schema = resolvePointer(catalog, `#/${pointer}`)
        definitions[target] = compileValidatorSchema(schema, { ...contextBase, document: catalog, documentKind: 'catalog' }, `catalog#/${pointer}`)
      }
      else if (kind === 'catalogFunction') {
        const schema = catalog.functions?.[pointer]
        if (!schema) { throw new Error(`Missing catalog function '${pointer}'`) }
        definitions[target] = compileValidatorSchema(schema, { ...contextBase, document: catalog, documentKind: 'catalog' }, `catalog#/functions/${pointer}`)
      }
      else {
        throw new Error(`Unknown compiled definition target '${target}'`)
      }
    }
    for (const next of nextReferences) {
      if (!referenced.has(next)) {
        referenced.add(next)
        pending.push(next)
      }
    }
  }
  return definitions
}

export async function compileCatalog(catalog, { coreRoot } = {}) {
  if (!coreRoot) { throw new Error('compileCatalog requires options.coreRoot') }
  if (!catalog || typeof catalog !== 'object' || Array.isArray(catalog)) { throw new TypeError('compileCatalog requires a catalog object') }
  const { Catalog, componentMixinLayout, common } = await loadTooling(coreRoot)
  assert.equal(String(catalog.protocolVersion).replace(/^v/, ''), '1.0', 'Precompiled runtime only accepts A2UI 1.0 catalogs')
  const runtimeCatalog = Catalog.fromJson(catalog)
  const referenced = new Set()
  const context = { catalog, common, document: catalog, documentKind: 'catalog', referenced }
  const componentSchemas = [...runtimeCatalog.components]
  const functionSchemas = [...runtimeCatalog.functions]
  const metadata = compactMetadata([
    ...componentSchemas.map(([, api]) => compileSchemaMetadata(api.schema)),
    ...functionSchemas.map(([, api]) => compileSchemaMetadata(api.schema)),
  ])
  const components = componentSchemas.map(([name, api], index) => ({
    name,
    validator: compileValidatorSchema(componentValidatorSchema(catalog.components[name]), context, `catalog#/components/${name}`),
    metadata: metadata.roots[index],
    compiledMixinLayout: {
      customKeys: [...componentMixinLayout(api.schema).customKeys],
      schemaKeys: [...componentMixinLayout(api.schema).schemaKeys],
    },
    allowedParents: api.allowedParents,
    allowedChildren: api.allowedChildren,
    entryMetadata: api.metadata,
  }))
  const functions = functionSchemas.map(([name, api], index) => ({
    name,
    validator: compileValidatorSchema(functionArgumentsSchema(catalog.functions[name]), context, `catalog#/functions/${name}/args`),
    metadata: metadata.roots[componentSchemas.length + index],
    returnType: api.returnType,
    description: api.description,
    allowedCallers: api.allowedCallers,
    requiresUserActivation: api.requiresUserActivation,
  }))
  const definitions = compileDefinitions(catalog, common, referenced)
  return {
    catalog: {
      id: runtimeCatalog.id,
      protocolVersion: '1.0',
      schemaId: runtimeCatalog.schemaId,
      title: runtimeCatalog.title,
      description: runtimeCatalog.description,
      instructions: runtimeCatalog.instructions,
      defs: catalog.$defs,
    },
    definitions,
    metadataDefinitions: metadata.definitions,
    components,
    functions,
  }
}

export async function compileCatalogFile(catalogPath, options) {
  return compileCatalog(JSON.parse(await readFile(resolve(catalogPath), 'utf8')), options)
}

export async function writeCompiledCatalog(catalog, outputPath, options) {
  const data = await compileCatalog(catalog, options)
  const serialized = JSON.stringify(data)
  const source = `import { createCompiledCatalog } from './runtime.mjs'\n\nexport const compiledCatalogData = JSON.parse(${JSON.stringify(serialized)})\nexport const compiledCatalog = createCompiledCatalog(compiledCatalogData)\n`
  await writeFile(resolve(outputPath), source)
  return data
}

async function runCli() {
  const [catalogPath, outputPath, coreRoot] = process.argv.slice(2)
  if (!catalogPath || !outputPath || !coreRoot) { throw new Error('Usage: node compiler.mjs <catalog.json> <compiled-catalog.mjs> <core-root>') }
  await writeCompiledCatalog(JSON.parse(await readFile(resolve(catalogPath), 'utf8')), outputPath, { coreRoot })
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  runCli().catch((error) => {
    process.stderr.write(`${error instanceof Error ? error.stack : String(error)}\n`)
    process.exitCode = 1
  })
}

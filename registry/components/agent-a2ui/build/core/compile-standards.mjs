import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

export async function compileStandardSchemas(coreRoot, commonNames = new Set()) {
  const load = path => import(/* @vite-ignore */ pathToFileURL(resolve(coreRoot, 'src', path)).href)
  const [common, v1, system] = await Promise.all([
    load('types/common-types.js'),
    load('v1_0/schema/common-types.js'),
    load('v1_0/functions/system_functions.js'),
  ])
  const definitions = []
  const ids = new Map()

  function visit(schema) {
    if (ids.has(schema)) { return ids.get(schema) }
    const id = definitions.length
    ids.set(schema, id)
    const source = schema._def
    const { typeName, description, a2uiChildRef } = source
    const def = { typeName, description, a2uiChildRef }
    definitions.push(def)
    switch (typeName) {
      case 'ZodAny':
      case 'ZodUnknown':
      case 'ZodNever':
      case 'ZodBoolean':
        break
      case 'ZodString':
      case 'ZodNumber':
        assert.equal(source.checks.length, 0, 'Unexpected standard scalar check')
        if (source.coerce) { def.coerce = true }
        break
      case 'ZodLiteral': def.value = source.value; break
      case 'ZodEnum': def.values = source.values; break
      case 'ZodDefault':
        def.default = source.defaultValue()
      // fall through
      case 'ZodOptional':
      case 'ZodNullable': def.innerType = visit(source.innerType); break
      case 'ZodLazy': def.target = visit(source.getter()); break
      case 'ZodUnion': def.options = source.options.map(visit); break
      case 'ZodIntersection':
        def.left = visit(source.left)
        def.right = visit(source.right)
        break
      case 'ZodArray':
        assert(!source.minLength && !source.maxLength && !source.exactLength, 'Unexpected standard array constraint')
        def.type = visit(source.type)
        break
      case 'ZodRecord':
        def.keyType = visit(source.keyType)
        def.valueType = visit(source.valueType)
        break
      case 'ZodObject':
        def.shape = Object.fromEntries(Object.entries(source.shape()).map(([key, value]) => [key, visit(value)]))
        def.unknownKeys = source.unknownKeys
        def.catchall = visit(source.catchall)
        break
      case 'ZodEffects':
        assert.equal(source.effect.type, 'refinement')
        def.schema = visit(source.schema)
        def.refinement = classifyRefinement(schema, description)
        break
      default: throw new Error(`Unsupported standard schema type ${typeName}`)
    }
    return id
  }

  function classifyRefinement(schema, description) {
    const reference = description?.split('|')[0].split('/').at(-1)
    if (reference === 'DataBinding') { return 'binding' }
    if (reference === 'FunctionCall' || reference === 'FunctionCommon') { return 'call' }
    if (reference === 'IndexSystemFunction') { return 'index' }
    if (reference === 'Extensions') { return 'extensions' }
    if (schema._def.schema._def.typeName === 'ZodRecord' && !description) { return 'literalRecord' }
    throw new Error(`Unsupported standard refinement ${description}`)
  }

  const table = {
    ...Object.fromEntries(['AccessibilityAttributesSchema', 'ComponentCommonSchema', 'CheckableSchema', 'CheckRuleSchema'].map(name => [name, visit(common[name])])),
    ...Object.fromEntries(['ComponentCommonSchema', 'CheckableSchema', 'CheckRuleSchema', 'AccessibilityAttributesSchema'].map(name => [`v1${name}`, visit(v1[name])])),
    IndexArgsSchema: visit(system.IndexApi.schema),
  }
  const commonTable = Object.fromEntries([...commonNames].sort().map((name) => {
    assert(Object.hasOwn(common.CommonSchemas, name), `Unknown standard schema ${name}`)
    return [name, visit(common.CommonSchemas[name])]
  }))
  return `import { prepareStandardSchemas } from '@varo/a2ui-precompiled/schema-runtime'
import { isValidUax31Identifier } from '@a2ui/web_core-precompiled/uax31'
const refinement = {
  binding(value, add) {
    if (value['@path'] === undefined && value.path === undefined) add({ message: "Either '@path' or 'path' must be provided." })
  },
  call(value, add) {
    if (value['@call'] === undefined && value.call === undefined) add({ message: "Either '@call' or 'call' must be provided." })
  },
  index(value, add) {
    if (value['@call'] === undefined && value.call === undefined) add({ message: "Either '@call' or 'call' must be '@index'." })
  },
  extensions(value, add) {
    for (const key in value) {
      if (!isValidUax31Identifier(key)) add({ path: [key], message: 'Invalid extension key "' + key + '": Keys MUST be Unicode identifiers (UAX #31).' })
    }
  },
  literalRecord(value, add) {
    if (['@path', 'path', '@call', 'call'].some(key => key in value)) add({})
  },
}
const schemas = prepareStandardSchemas(${JSON.stringify(definitions)}, refinement)
${Object.entries(table).map(([name, id]) => `export const ${name} = schemas[${id}]`).join('\n')}
export const catalogStandards = { ${Object.entries(commonTable).map(([name, id]) => `${JSON.stringify(name)}: schemas[${id}]`).join(', ')} }
`
}

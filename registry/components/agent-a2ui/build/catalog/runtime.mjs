function isObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function clone(value) {
  return value === undefined || value === null || typeof value !== 'object'
    ? value
    : JSON.parse(JSON.stringify(value))
}

function issue(path, code, message) {
  return { code, path, message }
}

function zodError(issues) {
  const error = new Error(issues.map(item => item.message).join(', '))
  error.name = 'ZodError'
  error.issues = issues
  error.errors = issues
  return error
}

function parser(safeParse) {
  return {
    safeParse,
    parse(value) {
      const result = safeParse(value)
      if (!result.success) { throw result.error }
      return result.data
    },
  }
}

function setOwn(target, key, value) {
  Object.defineProperty(target, key, { value, enumerable: true, configurable: true, writable: true })
}

function matchesType(type, value) {
  if (Array.isArray(type)) { return type.some(item => matchesType(item, value)) }
  switch (type) {
    case 'null': return value === null
    case 'array': return Array.isArray(value)
    case 'object': return isObject(value)
    case 'integer': return Number.isInteger(value)
    case 'number': return typeof value === 'number' && Number.isFinite(value)
    case 'string': return typeof value === 'string'
    case 'boolean': return typeof value === 'boolean'
    default: return false
  }
}

function receivedType(value) {
  if (value === null) { return 'null' }
  if (Array.isArray(value)) { return 'array' }
  return typeof value
}

function same(left, right) {
  return JSON.stringify(left) === JSON.stringify(right)
}

function declaredProperties(node, definitions, visited = new Set()) {
  if (!node || visited.has(node)) { return new Set() }
  visited.add(node)
  if (node.kind === 'ref') { return declaredProperties(definitions[node.target], definitions, visited) }
  const names = new Set(Object.keys(node.properties ?? {}))
  for (const keyword of ['allOf', 'anyOf', 'oneOf']) {
    for (const branch of node[keyword] ?? []) {
      for (const name of declaredProperties(branch, definitions, visited)) { names.add(name) }
    }
  }
  return names
}

function prefixIssue(item, path) {
  const { unionErrors, dirty, ...fields } = item
  const prefixed = { ...fields, path: [...path, ...item.path] }
  if (unionErrors) { prefixed.unionErrors = unionErrors.map(error => zodError(error.issues.map(issue => prefixIssue(issue, path)))) }
  return prefixed
}

function validateNode(node, value, definitions, path, issues, options = {}) {
  if (value === undefined && Object.hasOwn(node, 'defaultValue')) { value = clone(node.defaultValue) }
  if (node.kind === 'standard') {
    const result = node.schema.safeParse(value)
    if (result.success) { return result.data }
    issues.push(...result.error.issues.map(item => prefixIssue(item, path)))
    return value
  }
  if (node.kind === 'any') { return clone(value) }
  if (node.kind === 'never') {
    issues.push(issue(path, 'invalid_value', 'Value is prohibited by the compiled schema'))
    return value
  }
  if (node.kind === 'ref') {
    if (!Object.hasOwn(definitions, node.target)) {
      issues.push(issue(path, 'invalid_reference', `Unknown compiled schema reference '${node.target}'`))
      return value
    }
    const target = definitions[node.target]
    return validateNode(target, value, definitions, path, issues, options)
  }
  if (node.not) {
    const notIssues = []
    validateNode(node.not, value, definitions, path, notIssues, options)
    if (notIssues.length === 0) {
      issues.push(issue(path, 'custom', 'Value matched prohibited "not" schema'))
      return value
    }
  }
  if (node.const !== undefined && !same(value, node.const)) {
    issues.push(issue(path, 'invalid_literal', `Expected literal ${JSON.stringify(node.const)}`))
  }
  if (node.enum && !node.enum.some(item => same(item, value))) {
    issues.push({
      code: 'invalid_enum_value',
      options: node.enum,
      received: value,
      path,
      message: `Invalid enum value. Expected ${node.enum.map(String).join(' | ')}, received '${String(value)}'`,
    })
  }
  if (node.type !== undefined && !matchesType(node.type, value)) {
    const expected = Array.isArray(node.type) ? node.type.join(' or ') : node.type
    const received = receivedType(value)
    issues.push({ code: 'invalid_type', expected, received, path, message: `Expected ${expected}, received ${received}` })
    return value
  }

  let parsed = clone(value)
  if (node.allOf) {
    for (const branch of node.allOf) {
      const branchIssues = []
      const branchValue = validateNode(branch, parsed, definitions, path, branchIssues, { ...options, deferUnevaluated: true })
      issues.push(...branchIssues)
      if (branchIssues.length === 0 && isObject(parsed) && isObject(branchValue)) { parsed = { ...parsed, ...branchValue } }
    }
  }
  for (const keyword of ['anyOf', 'oneOf']) {
    if (!node[keyword]) { continue }
    const matches = []
    const failures = []
    let dirty
    for (const branch of node[keyword]) {
      const branchIssues = []
      const branchValue = validateNode(branch, value, definitions, path, branchIssues, options)
      if (branchIssues.length === 0) {
        matches.push(branchValue)
      }
      else {
        if (!dirty && branchIssues.every(item => item.dirty)) { dirty = branchIssues }
        failures.push({ issues: branchIssues, errors: branchIssues })
      }
    }
    const valid = keyword === 'anyOf' ? matches.length > 0 : matches.length === 1
    if (!valid && dirty) {
      issues.push(...dirty)
    }
    else if (!valid) {
      const unionIssue = issue(path, 'invalid_union', 'Invalid input')
      unionIssue.unionErrors = failures
      issues.push(unionIssue)
    }
    else {
      parsed = matches[0]
    }
  }
  if (node.type === 'object' && isObject(value)) {
    const objectInput = node.allOf && isObject(parsed) ? parsed : value
    parsed = {}
    const properties = node.properties ?? {}
    for (const [name, schema] of Object.entries(properties)) {
      if (Object.hasOwn(objectInput, name)) {
        const optionalUndefined = objectInput[name] === undefined && !node.required?.includes(name) && !Object.hasOwn(schema, 'defaultValue')
        setOwn(parsed, name, optionalUndefined ? undefined : validateNode(schema, objectInput[name], definitions, [...path, name], issues))
      }
      else if (schema.defaultValue !== undefined) {
        setOwn(parsed, name, clone(schema.defaultValue))
      }
      else if (node.required?.includes(name)) {
        const before = issues.length
        validateNode(schema, undefined, definitions, [...path, name], issues)
        if (issues.length === before) {
          issues.push({ code: 'custom', path: [...path, name], message: 'Required' })
        }
      }
    }
    const unrecognizedKeys = []
    for (const [name, item] of Object.entries(objectInput)) {
      if (Object.hasOwn(properties, name)) { continue }
      const patterns = (node.patternProperties ?? []).filter(entry => new RegExp(entry.pattern, 'u').test(name))
      if (patterns.length > 0) {
        let next = clone(item)
        for (const entry of patterns) { next = validateNode(entry.schema, next, definitions, [...path, name], issues) }
        setOwn(parsed, name, next)
      }
      else if (node.additional === false) {
        unrecognizedKeys.push(name)
      }
      else if (node.additional && node.additional !== true) {
        setOwn(parsed, name, validateNode(node.additional, item, definitions, [...path, name], issues))
      }
      else if (node.unevaluated === false && !options.deferUnevaluated && !declaredProperties(node, definitions).has(name)) {
        unrecognizedKeys.push(name)
      }
      else if (node.unevaluated && node.unevaluated !== true && !declaredProperties(node, definitions).has(name)) {
        setOwn(parsed, name, validateNode(node.unevaluated, item, definitions, [...path, name], issues))
      }
      else {
        setOwn(parsed, name, clone(item))
      }
    }
    if (unrecognizedKeys.length > 0) {
      issues.push({
        code: 'unrecognized_keys',
        keys: unrecognizedKeys,
        path,
        message: `Unrecognized key(s) in object: ${unrecognizedKeys.map(key => `'${key}'`).join(', ')}`,
      })
    }
    if (node.propertyNames) {
      for (const name of Object.keys(objectInput)) { validateNode(node.propertyNames, name, definitions, [...path, name], issues) }
    }
  }
  if (node.requiredAny && isObject(value) && !node.requiredAny.some(group => group.every(key => value[key] !== undefined))) {
    const label = node.requiredAny.map(group => group.map(key => `'${key}'`).join('+')).join(', ')
    issues.push(issue(path, 'custom', `At least one of ${label} must be provided.`))
  }
  if (node.type === 'array' && Array.isArray(value)) {
    if (node.minItems !== undefined && value.length < node.minItems) { issues.push(issue(path, 'too_small', `Expected at least ${node.minItems} items`)) }
    if (node.maxItems !== undefined && value.length > node.maxItems) { issues.push(issue(path, 'too_big', `Expected at most ${node.maxItems} items`)) }
    parsed = node.items ? value.map((item, index) => validateNode(node.items, item, definitions, [...path, index], issues)) : clone(value)
  }
  if (typeof value === 'string') {
    if (node.minLength !== undefined && value.length < node.minLength) { issues.push(issue(path, 'too_small', `Expected at least ${node.minLength} characters`)) }
    if (node.maxLength !== undefined && value.length > node.maxLength) { issues.push(issue(path, 'too_big', `Expected at most ${node.maxLength} characters`)) }
    if (node.pattern !== undefined && !new RegExp(node.pattern).test(value)) { issues.push(issue(path, 'invalid_string', `Value does not match ${node.pattern}`)) }
    if (node.format === 'uri' && (value.trim().length === 0 || /\s/.test(value.trim()))) {
      issues.push({ ...issue(path, 'custom', 'Invalid URI'), dirty: true })
    }
  }
  if (typeof value === 'number') {
    if (node.minimum !== undefined && value < node.minimum) { issues.push(issue(path, 'too_small', `Expected number >= ${node.minimum}`)) }
    if (node.maximum !== undefined && value > node.maximum) { issues.push(issue(path, 'too_big', `Expected number <= ${node.maximum}`)) }
  }
  return parsed
}

export function createCompiledValidator(root, definitions) {
  return parser((value) => {
    const issues = []
    const data = validateNode(root, value, definitions, [], issues)
    return issues.length === 0 ? { success: true, data } : { success: false, error: zodError(issues) }
  })
}

function metadataSafeParse(node, value) {
  const issues = []
  const visit = (current, item, path) => {
    switch (current.typeName) {
      case 'ZodOptional':
        return item === undefined ? undefined : visit(current.innerType, item, path)
      case 'ZodNullable':
        return item === null ? null : visit(current.innerType, item, path)
      case 'ZodDefault':
        return item === undefined ? clone(current.defaultValue) : visit(current.innerType, item, path)
      case 'ZodEffects':
        return visit(current.schema, item, path)
      case 'ZodPipeline':
        return visit(current.out, visit(current.in, item, path), path)
      case 'ZodUnion': {
        const matches = []
        const failures = []
        for (const option of current.options ?? []) {
          const checkpoint = issues.length
          const parsed = visit(option, item, path)
          if (issues.length === checkpoint) {
            matches.push(parsed)
          }
          else { failures.push(issues.splice(checkpoint)) }
        }
        if (matches.length === 0) { issues.push({ code: 'invalid_union', unionErrors: failures.map(zodError), path, message: 'Invalid input' }) }
        return matches[0]
      }
      case 'ZodIntersection': {
        const left = visit(current.left, item, path)
        const right = visit(current.right, item, path)
        return isObject(left) && isObject(right) ? { ...left, ...right } : right
      }
      case 'ZodObject': {
        if (!isObject(item)) {
          issues.push({ code: 'invalid_type', expected: 'object', received: Array.isArray(item) ? 'array' : typeof item, path, message: `Expected object, received ${typeof item}` })
          return item
        }
        const result = {}
        for (const [name, child] of Object.entries(current.shape ?? {})) {
          const parsed = visit(child, item[name], [...path, name])
          if (parsed !== undefined) { setOwn(result, name, parsed) }
        }
        const extra = Object.keys(item).filter(name => !Object.hasOwn(current.shape ?? {}, name))
        if (current.unknownKeys === 'strict' && extra.length > 0) { issues.push({ code: 'unrecognized_keys', keys: extra, path, message: `Unrecognized key(s) in object: ${extra.map(key => `'${key}'`).join(', ')}` }) }
        if (current.unknownKeys !== 'strip') {
          for (const name of extra) { setOwn(result, name, clone(item[name])) }
        }
        return result
      }
      case 'ZodArray':
        if (!Array.isArray(item)) {
          issues.push({ code: 'invalid_type', expected: 'array', received: typeof item, path, message: 'Expected array' })
          return item
        }
        return item.map((value, index) => visit(current.type, value, [...path, index]))
      case 'ZodRecord': {
        if (!isObject(item)) {
          issues.push({ code: 'invalid_type', expected: 'object', received: typeof item, path, message: 'Expected object' })
          return item
        }
        const result = {}
        for (const [name, value] of Object.entries(item)) { setOwn(result, name, visit(current.valueType, value, [...path, name])) }
        return result
      }
      case 'ZodString':
        if (typeof item !== 'string') { issues.push({ code: 'invalid_type', expected: 'string', received: typeof item, path, message: 'Expected string' }) }
        return item
      case 'ZodNumber':
        if (typeof item !== 'number' || !Number.isFinite(item)) { issues.push({ code: 'invalid_type', expected: 'number', received: typeof item, path, message: 'Expected number' }) }
        return item
      case 'ZodBoolean':
        if (typeof item !== 'boolean') { issues.push({ code: 'invalid_type', expected: 'boolean', received: typeof item, path, message: 'Expected boolean' }) }
        return item
      case 'ZodLiteral':
        if (!same(item, current.value)) { issues.push({ code: 'invalid_literal', expected: current.value, path, message: 'Invalid literal value' }) }
        return item
      case 'ZodEnum':
        if (!(current.values ?? []).includes(item)) { issues.push({ code: 'invalid_enum_value', options: current.values, path, message: 'Invalid enum value' }) }
        return item
      case 'ZodAny':
      case 'ZodUnknown':
        return clone(item)
      case 'ZodNever':
        issues.push({ code: 'invalid_type', expected: 'never', received: receivedType(item), path, message: 'Expected never' })
        return item
      default:
        issues.push({ code: 'custom', path, message: `Unsupported compiled metadata node '${current.typeName}'` })
        return item
    }
  }
  const data = visit(node, value, [])
  return issues.length === 0 ? { success: true, data } : { success: false, error: zodError(issues) }
}

function hydrateNode(node, cache) {
  if (cache.has(node)) { return cache.get(node) }
  const schema = {}
  cache.set(node, schema)
  const def = { typeName: node.typeName, description: node.description, a2uiChildRef: node.a2uiChildRef }
  schema._def = def
  schema.description = node.description
  if (node.shape) {
    const shape = Object.fromEntries(Object.entries(node.shape).map(([key, child]) => [key, hydrateNode(child, cache)]))
    def.shape = () => shape
    schema.shape = shape
  }
  if (node.innerType) { def.innerType = hydrateNode(node.innerType, cache) }
  if (node.schema) { def.schema = hydrateNode(node.schema, cache) }
  if (node.type) {
    def.type = hydrateNode(node.type, cache)
    schema.element = def.type
  }
  if (node.valueType) {
    def.valueType = hydrateNode(node.valueType, cache)
    schema.valueSchema = def.valueType
  }
  if (node.keyType) { def.keyType = hydrateNode(node.keyType, cache) }
  if (node.catchall) { def.catchall = hydrateNode(node.catchall, cache) }
  if (node.left) { def.left = hydrateNode(node.left, cache) }
  if (node.right) { def.right = hydrateNode(node.right, cache) }
  if (node.in) { def.in = hydrateNode(node.in, cache) }
  if (node.out) { def.out = hydrateNode(node.out, cache) }
  if (node.options) {
    def.options = node.options.map(item => hydrateNode(item, cache))
    schema.options = def.options
  }
  if (node.value !== undefined) { def.value = clone(node.value) }
  if (node.values !== undefined) { def.values = clone(node.values) }
  if (node.defaultValue !== undefined) { def.defaultValue = () => clone(node.defaultValue) }
  if (node.effectType) { def.effect = { type: node.effectType } }
  if (node.unknownKeys) { def.unknownKeys = node.unknownKeys }
  if (node.checks) { def.checks = clone(node.checks) }
  schema.unwrap = () => def.innerType ?? def.schema ?? schema
  Object.assign(schema, parser(value => metadataSafeParse(node, value)))
  return schema
}

export function hydrateSchemaMetadata(metadata, validatorRoot, definitions, metadataDefinitions) {
  const root = typeof metadata === 'number' ? metadataDefinitions?.[metadata] : metadata
  if (!root) { throw new Error('Missing compiled schema metadata') }
  const expandedCache = new Map()
  function expand(nodeOrId) {
    const node = typeof nodeOrId === 'number' ? metadataDefinitions[nodeOrId] : nodeOrId
    if (expandedCache.has(node)) { return expandedCache.get(node) }
    const expanded = { ...node }
    expandedCache.set(node, expanded)
    if (node.shape) { expanded.shape = Object.fromEntries(Object.entries(node.shape).map(([key, child]) => [key, expand(child)])) }
    for (const key of ['innerType', 'schema', 'type', 'valueType', 'keyType', 'left', 'right', 'in', 'out', 'catchall']) {
      if (node[key] !== undefined) { expanded[key] = expand(node[key]) }
    }
    if (node.options) { expanded.options = node.options.map(expand) }
    return expanded
  }
  const schema = hydrateNode(expand(root), new Map())
  Object.assign(schema, createCompiledValidator(validatorRoot, definitions))
  return schema
}

export function createCompiledCatalog(data, standards = {}) {
  const definitions = Object.fromEntries(Object.entries(data.definitions).map(([key, node]) => {
    if (node.kind !== 'standard') { return [key, node] }
    if (!Object.hasOwn(standards, node.name)) { throw new Error(`Missing precompiled standard ${node.name}`) }
    return [key, { ...node, schema: standards[node.name] }]
  }))
  const components = new Map(data.components.map(component => [component.name, {
    name: component.name,
    schema: hydrateSchemaMetadata(component.metadata, component.validator, definitions, data.metadataDefinitions),
    allowedParents: component.allowedParents,
    allowedChildren: component.allowedChildren,
    metadata: component.entryMetadata,
    compiledMixinLayout: {
      customKeys: new Set(component.compiledMixinLayout.customKeys),
      schemaKeys: new Map(component.compiledMixinLayout.schemaKeys),
    },
  }]))
  const functions = new Map(data.functions.map(fn => [fn.name, {
    name: fn.name,
    schema: hydrateSchemaMetadata(fn.metadata, fn.validator, definitions, data.metadataDefinitions),
    returnType: fn.returnType,
    description: fn.description,
    allowedCallers: fn.allowedCallers,
    requiresUserActivation: fn.requiresUserActivation,
  }]))
  return { ...data.catalog, components, functions }
}

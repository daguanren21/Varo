import type { RegistryTarget } from '@varo/registry/source'
import type { RegistryInstallPlan, ResolveRegistryOptions } from './index.ts'
import { lstatSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { isRegistryTarget } from '@varo/registry/source'
import { getRemoteRegistryRoot } from './remote-registry.ts'

export const kitTargets = ['weapp', 'weapp-react', 'h5'] as const
export type KitTarget = typeof kitTargets[number]
export const kitTemplates = {
  hybrid: 'templates/ui-kit',
  tailwind: 'templates/ui-kit-tailwind',
  stylex: 'templates/ui-kit-stylex',
  panda: 'templates/ui-kit-panda',
} as const
export type KitStyle = keyof typeof kitTemplates

interface ProjectConfig {
  target?: RegistryTarget
  style?: KitStyle
  registries?: Record<string, string>
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function parseConfig(value: unknown): ProjectConfig {
  if (!record(value) || Object.keys(value).some(key => !['target', 'style', 'registries'].includes(key))) {
    throw new Error('Invalid varo.json: expected target, style or registries')
  }
  const { target, style, registries } = value
  if (target !== undefined && !isRegistryTarget(target)) { throw new Error('Unsupported varo.json target') }
  if (style !== undefined && (typeof style !== 'string' || !Object.hasOwn(kitTemplates, style))) {
    throw new Error(`Unsupported style. Choose ${Object.keys(kitTemplates).join(', ')}`)
  }
  if (registries !== undefined) {
    if (!record(registries)) { throw new Error('Invalid varo.json registries: expected a map of @scope to source') }
    for (const [scope, root] of Object.entries(registries)) {
      if (!/^@[a-z0-9]+(?:-[a-z0-9]+)*$/.test(scope) || typeof root !== 'string' || !root || root.trim() !== root || /^[\\/]{2}|\p{Cc}/u.test(root)) {
        throw new Error('Invalid registry: expected @scope=directory|json|url')
      }
      // Validate now, but do not connect to (or require the existence of) unused sources.
      if (getRemoteRegistryRoot(root) && !/^https?:\/\/[^/\\\s]/i.test(root)) {
        throw new Error('Use a complete HTTP(S) registry URL')
      }
    }
  }
  return value as ProjectConfig
}

export function readProjectConfig(projectRoot: string): ProjectConfig {
  const path = resolve(projectRoot, 'varo.json')
  const stat = lstatSync(path, { throwIfNoEntry: false })
  if (!stat) { return {} }
  if (!stat.isFile()) { throw new Error('varo.json must be a regular file, not a symbolic link or directory') }
  let config: unknown
  try { config = JSON.parse(readFileSync(path, 'utf8')) }
  catch { throw new Error('Cannot read varo.json: expected valid JSON') }
  return parseConfig(config)
}

export function initConfig(target: RegistryTarget = 'weapp', style = 'hybrid', sources: string[] = []) {
  const kitTarget = kitTargets.find(id => id === target)
  if (!kitTarget) { throw new Error(`Cannot initialize ${target}. Choose ${kitTargets.join(', ')}`) }
  const registries: Record<string, string> = { '@local': './varo.registry.json' }
  for (const source of sources) {
    const separator = source.indexOf('=')
    if (separator <= 0 || !source.startsWith('@')) { throw new Error('Use --registry @scope=directory|json|url with init') }
    const scope = source.slice(0, separator)
    if (Object.hasOwn(registries, scope)) { throw new Error('Duplicate registry name; @local is reserved') }
    registries[scope] = source.slice(separator + 1)
  }
  parseConfig({ target, style, registries })
  return { target: kitTarget, style: style as KitStyle, registries }
}

// This manifest points at the developer's files, not a snapshot of the bundled kit.
export function localKitManifest(plan: RegistryInstallPlan) {
  return {
    $schema: 'https://shadcn-vue.com/schema/registry-item.json',
    name: 'brand-button',
    type: 'registry:file',
    dependencies: plan.dependencies,
    devDependencies: plan.devDependencies,
    meta: { varo: { target: plan.target } },
    files: plan.files.filter(file => file.item !== 'react-page')
      .map(({ to }) => ({ type: 'registry:file', path: to, target: `~/${to}` })),
  }
}

/** Each selected root owns a separate dependency graph and import namespace. */
export function groupRequests(names: string[], options: ResolveRegistryOptions) {
  const { registries, projectRoot, registryRoot, registryFormat, registryToken } = options
  if (registryToken !== undefined && (!registryRoot || registryFormat === 'canonical')) {
    throw new Error('Private access requires an explicit HTTPS registry root')
  }
  if (!registries || !names.length || registryRoot !== undefined || registryFormat === 'canonical') {
    return [{ names, selectors: names, registryRoot }]
  }
  const groups = new Map<string | undefined, { names: string[], selectors: string[] }>()
  for (const request of names) {
    let name = request
    let root: string | undefined
    if (name.startsWith('@')) {
      const separator = name.indexOf('/')
      const scope = name.slice(0, separator)
      if (separator < 2 || separator === name.length - 1 || !Object.hasOwn(registries, scope)) {
        throw new Error(`Unknown registry or missing item: ${name}`)
      }
      const source = registries[scope]
      root = getRemoteRegistryRoot(source) ? source : resolve(projectRoot ?? '.', source)
      name = name.slice(separator + 1)
    }
    const group = groups.get(root)
    if (group) {
      group.names.push(name)
      group.selectors.push(request)
    }
    else { groups.set(root, { names: [name], selectors: [request] }) }
  }
  return Array.from(groups, ([registryRoot, group]) => ({ ...group, registryRoot }))
}

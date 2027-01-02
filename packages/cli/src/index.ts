#!/usr/bin/env node
import type { RegistryFile, RegistryItem, RegistryTarget } from '@varo/registry/source'
import type { StandardFileOrigin } from './standard-types.ts'
import { Buffer, isUtf8 } from 'node:buffer'
import { randomUUID } from 'node:crypto'
import { existsSync, lstatSync, readFileSync, realpathSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { getRegistryProfile, getRegistrySourcePlan, isRegistryTarget, registryProfiles, validateRegistryItem } from '@varo/registry/source'
import { mkdir, open, readFile, rename, rm, rmdir } from './file-system.ts'
import { groupRequests, initConfig, kitTargets, kitTemplates, localKitManifest, readProjectConfig } from './project.ts'
import { getRemoteRegistryRoot, registryFetch, registryUrl } from './remote-registry.ts'
import { rewriteStandardFileImports } from './standard-files.ts'
import { resolveStandardRegistryItems } from './standard-registry.ts'
import { starterFiles } from './starter.ts'

export type { RegistryFile, RegistryItem, RegistryRenderer, RegistryTarget } from '@varo/registry/source'

export interface PlannedRegistryFile extends RegistryFile {
  item: string
  sourcePath: string
  targetPath: string
  content?: string
  standard?: StandardFileOrigin
}

export interface RegistryInstallPlan {
  dependencies: string[]
  devDependencies: string[]
  files: PlannedRegistryFile[]
  items: RegistryItem[]
  target: RegistryTarget
  warnings?: string[]
}

export interface RegistryInstallPreview extends RegistryInstallPlan {
  conflicts: string[]
}

export interface ResolveRegistryOptions {
  registryRoot?: string
  /** Named sources for @scope/item. Local paths are relative to projectRoot. */
  registries?: Record<string, string>
  /** Opt-in bearer token for an explicitly selected HTTPS registryRoot only. */
  registryToken?: string
  /** Canonical resolves only the local authored Registry, ignoring standard catalogs. */
  registryFormat?: 'auto' | 'canonical'
  target?: RegistryTarget
  projectRoot?: string
}

export interface InstallRegistryOptions extends ResolveRegistryOptions {
  force?: boolean
  /** Reuse byte-identical files without writing; differing files still require force. */
  reuseUnchanged?: boolean
  projectRoot: string
}

const packageDir = dirname(fileURLToPath(import.meta.url))
const packagedRegistryRoot = resolve(packageDir, '../registry')
const sourceRegistryRoot = resolve(packageDir, '../../../registry')
const defaultRegistryCandidates = packageDir.endsWith(`${sep}src`)
  ? [sourceRegistryRoot, packagedRegistryRoot]
  : [packagedRegistryRoot]
const defaultRegistryRoot
  = defaultRegistryCandidates.find(candidate => existsSync(resolve(candidate, 'components/button/registry.json')))
    ?? defaultRegistryCandidates[0]

const registryGroups = ['blocks', 'components', 'hooks', 'templates', 'themes', 'utils'] as const

function normalizeRegistryName(name: string): string {
  const hasGroup = registryGroups.some(group => name.startsWith(`${group}/`))
  const normalized = hasGroup ? name : `components/${name}`

  if (!/^(?:blocks|components|hooks|templates|themes|utils)\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(normalized)) {
    throw new Error(`Invalid registry item name: ${name}`)
  }

  return normalized
}

type RegistryFetch = ReturnType<typeof registryFetch>

async function resolveRegistryItem(name: string, registryRoot: string, fetchFile: RegistryFetch, remoteRoot?: URL): Promise<RegistryItem> {
  const normalizedName = normalizeRegistryName(name)
  const unresolvedPath = remoteRoot
    ? registryUrl(remoteRoot, `${normalizedName}/registry.json`)
    : resolve(registryRoot, normalizedName, 'registry.json')
  if (!remoteRoot && !existsSync(unresolvedPath)) {
    throw new Error(`Unknown registry item: ${name}`)
  }

  let path = unresolvedPath
  if (!remoteRoot) {
    const canonicalRegistryRoot = realpathSync(registryRoot)
    path = realpathSync(unresolvedPath)
    if (!isWithinRoot(canonicalRegistryRoot, path)) {
      throw new Error(
        `Invalid registry item ${normalizedName} at ${unresolvedPath}: manifest is outside the registry root`,
      )
    }
    if (!lstatSync(path).isFile()) {
      throw new Error(
        `Invalid registry item ${normalizedName} at ${unresolvedPath}: manifest must be a regular file`,
      )
    }
  }

  const bytes = remoteRoot ? await fetchFile(path) : readFileSync(path)
  let input: unknown
  try {
    input = JSON.parse(bytes.toString('utf8')) as unknown
  }
  catch {
    throw new Error(`Invalid registry item ${normalizedName} at ${path}: failed to parse JSON`)
  }

  const validationErrors = validateRegistryItem(input)
  if (validationErrors.length > 0) {
    throw new Error(`Invalid registry item ${normalizedName} at ${path}: ${validationErrors.join('; ')}`)
  }

  return input as RegistryItem
}

function isWithinRoot(root: string, candidate: string): boolean {
  const relativePath = relative(root, candidate)
  return relativePath !== '' && relativePath !== '..' && !relativePath.startsWith(`..${sep}`) && !isAbsolute(relativePath)
}

function assertRelativePath(path: string, label: string, rootName: string) {
  if (isAbsolute(path) || path.split(/[\\/]/).includes('..')) {
    throw new Error(`${label} is outside the ${rootName}: ${path}`)
  }
}

function resolveRegistrySource(registryRoot: string, from: string): string {
  assertRelativePath(from, 'Registry source', 'registry root')
  const canonicalRoot = realpathSync(registryRoot)
  const sourcePath = realpathSync(resolve(canonicalRoot, from.slice('registry/'.length)))

  if (!isWithinRoot(canonicalRoot, sourcePath)) {
    throw new Error(`Registry source is outside the registry root: ${from}`)
  }

  if (!lstatSync(sourcePath).isFile()) {
    throw new Error(`Registry source must be a regular file: ${from}`)
  }
  return sourcePath
}

// A download can outlive the destination check. Revalidate at every destructive
// boundary, including recovery, rather than following a redirected parent.
function checkDirectory(directory: string) {
  if (realpathSync(directory) !== directory) {
    throw new Error(`Project directory changed or contains a symbolic link: ${directory}`)
  }
}

function resolveProjectTarget(canonicalRoot: string, to: string, trustedStarter = false): string {
  assertRelativePath(to, 'Registry target', 'project root')
  const boundary = trustedStarter ? canonicalRoot : resolve(canonicalRoot, 'src')
  const targetPath = resolve(canonicalRoot, to)

  if (!isWithinRoot(boundary, targetPath)) {
    throw new Error(`Registry target is outside the project src directory: ${to}`)
  }

  const targetParent = dirname(targetPath)
  const ancestorSegments = relative(canonicalRoot, targetParent).split(sep)
  let ancestorPath = canonicalRoot
  for (const segment of ancestorSegments) {
    if (segment === '') { continue }
    ancestorPath = resolve(ancestorPath, segment)
    const ancestorStats = lstatSync(ancestorPath, { throwIfNoEntry: false })
    if (ancestorStats === undefined) { break }
    if (ancestorStats.isSymbolicLink()) {
      throw new Error(`Registry target path must not contain a symbolic link: ${to}`)
    }
  }

  const targetStats = lstatSync(targetPath, { throwIfNoEntry: false })
  if (targetStats !== undefined) {
    if (targetStats.isSymbolicLink()) {
      throw new Error(`Registry target must not be a symbolic link: ${to}`)
    }
    if (!targetStats.isFile()) {
      throw new Error(`Registry target must be a regular file: ${to}`)
    }
  }

  return targetPath
}

async function resolveSource(names: string[], options: ResolveRegistryOptions, fetchFile: RegistryFetch): Promise<RegistryInstallPlan> {
  const selectedProfile = options.target === undefined ? undefined : getRegistryProfile(options.target)
  const registryRoot = options.registryRoot ?? defaultRegistryRoot
  const canonical = options.registryFormat === 'canonical'
  if (canonical && ((/^[a-z][a-z\d+.-]*:/i.test(registryRoot) && !/^[a-z]:[\\/]/i.test(registryRoot))
    || /^[\\/]{2}/.test(registryRoot))) {
    throw new Error('Canonical registry resolution requires a local filesystem root')
  }
  if (!canonical && options.registryRoot !== undefined) {
    const standardPlan = await resolveStandardRegistryItems(names, options, fetchFile)
    if (standardPlan !== undefined) {
      return standardPlan
    }
  }

  const remoteRoot = canonical ? undefined : getRemoteRegistryRoot(registryRoot)
  const profile = selectedProfile ?? getRegistryProfile('weapp')
  const { id: target, renderer } = profile
  const items: RegistryItem[] = []
  const files: PlannedRegistryFile[] = []
  const dependencies = new Set<string>()
  const devDependencies = new Set<string>()
  const seen = new Set<string>()
  const visiting = new Set<string>()
  const dependencyStack: string[] = []

  async function visit(requestName: string) {
    const itemPathName = normalizeRegistryName(requestName)
    if (seen.has(itemPathName)) { return }
    if (visiting.has(itemPathName)) {
      const cycleStart = dependencyStack.indexOf(itemPathName)
      const cycle = [...dependencyStack.slice(cycleStart), itemPathName]
      throw new Error(`Cyclic registry dependency: ${cycle.join(' -> ')}`)
    }

    const item = await resolveRegistryItem(requestName, registryRoot, fetchFile, remoteRoot)
    const source = getRegistrySourcePlan(item, target)
    if (!source) {
      throw new Error(`Registry item ${itemPathName} does not support target ${target}`)
    }

    visiting.add(itemPathName)
    dependencyStack.push(itemPathName)
    try {
      for (const dependency of source.registryDependencies) {
        await visit(dependency)
      }
      if (!('variant' in profile)) {
        for (const dependency of item.targetRegistryDependencies?.[renderer] ?? []) {
          await visit(dependency)
        }
        item.targetDependencies?.[renderer]?.forEach(dependency => dependencies.add(dependency))
        item.targetDevDependencies?.[renderer]?.forEach(dependency => devDependencies.add(dependency))
      }
    }
    finally {
      dependencyStack.pop()
      visiting.delete(itemPathName)
    }

    seen.add(itemPathName)
    items.push(item)
    source.dependencies?.forEach(dependency => dependencies.add(dependency))
    source.devDependencies?.forEach(dependency => devDependencies.add(dependency))
    for (const file of source.files) {
      if (file.target !== renderer) { continue }
      files.push({
        target: file.target,
        from: file.from,
        to: file.to,
        item: item.name,
        sourcePath: remoteRoot
          ? registryUrl(remoteRoot, file.from.slice('registry/'.length))
          : resolveRegistrySource(registryRoot, file.from),
        targetPath: file.to,
      })
    }
  }

  for (const name of names) {
    await visit(name)
  }

  return {
    dependencies: [...dependencies].sort(),
    devDependencies: [...devDependencies].sort(),
    files,
    items,
    target,
  }
}

async function resolveSources(names: string[], options: ResolveRegistryOptions) {
  const requests = groupRequests(names, options)
  const sources = await Promise.all(requests.map(async ({ names, registryRoot }) => {
    const fetchFile = registryFetch(registryRoot ?? defaultRegistryRoot, options.registryToken)
    const plan = await resolveSource(names, { ...options, registryRoot }, fetchFile)
    return { plan, fetchFile }
  }))
  const first = sources[0].plan
  if (sources.length === 1) { return { plan: first, sources } }
  if (sources.some(({ plan }) => plan.target !== first.target)) {
    throw new Error('Selected registries target different runtimes; specify a common --target')
  }
  const plan: RegistryInstallPlan = {
    target: first.target,
    items: sources.flatMap(source => source.plan.items),
    files: sources.flatMap(source => source.plan.files),
    dependencies: [...new Set(sources.flatMap(source => source.plan.dependencies))].sort(),
    devDependencies: [...new Set(sources.flatMap(source => source.plan.devDependencies))].sort(),
  }
  return { plan, sources }
}

export async function resolveRegistryItems(names: string[], options: ResolveRegistryOptions = {}): Promise<RegistryInstallPlan> {
  return (await resolveSources(names, options)).plan
}

type Resolution = Awaited<ReturnType<typeof resolveSources>>

async function readSources({ sources }: Resolution): Promise<Buffer[]> {
  const contents = await Promise.all(sources.map(async ({ plan, fetchFile }) => {
    const bytes = await Promise.all(plan.files.map((file) => {
      if (file.content !== undefined) { return Buffer.from(file.content) }
      return /^https?:\/\//.test(file.sourcePath) ? fetchFile(file.sourcePath) : readFile(file.sourcePath)
    }))
    return rewriteStandardFileImports(plan.files, bytes)
  }))
  return contents.length === 1 ? contents[0] : contents.flat()
}

function assertUniqueTargets(targets: { file: { to: string }, targetIdentity: string }[]) {
  const filesByIdentity = new Map<string, string>()
  for (const { file, targetIdentity } of targets) {
    if (filesByIdentity.has(targetIdentity)) {
      throw new Error(`Registry items target the same file: ${file.to}`)
    }
    filesByIdentity.set(targetIdentity, file.to)
  }
  for (const { file, targetIdentity } of targets) {
    let ancestor = targetIdentity
    while (true) {
      const parent = dirname(ancestor)
      if (parent === ancestor) { break }
      const parentFile = filesByIdentity.get(parent)
      if (parentFile) {
        throw new Error(`Registry items target a file and its descendant: ${parentFile}, ${file.to}`)
      }
      ancestor = parent
    }
  }
}

export interface ShadcnRegistryItem {
  $schema: string
  name: string
  type: 'registry:file'
  title: string
  description: string
  dependencies: string[]
  devDependencies: string[]
  registryDependencies: string[]
  files: { path: string, type: 'registry:file', target: string, content: string }[]
  meta: { varo: { target: RegistryTarget } }
}

export async function exportRegistryItem(name: string, options: ResolveRegistryOptions = {}): Promise<ShadcnRegistryItem> {
  const resolution = await resolveSources([name], options)
  const { plan } = resolution
  const item = plan.items[plan.items.length - 1]!
  assertUniqueTargets(plan.files.map(file => ({
    file,
    targetIdentity: file.to.normalize('NFC').toLowerCase().normalize('NFC'),
  })))
  const rewrittenBytes = await readSources(resolution)
  const files = plan.files.map((file, index) => {
    const bytes = rewrittenBytes[index]!
    if (!isUtf8(bytes)) {
      throw new Error(`Cannot export non-UTF-8 registry file: ${file.to}`)
    }
    return {
      path: file.to,
      type: 'registry:file' as const,
      target: `~/${file.to}`,
      content: bytes.toString('utf8'),
    }
  })

  return {
    $schema: 'https://shadcn-vue.com/schema/registry-item.json',
    name: item.name,
    // Universal files preserve Varo's destinations without a shadcn style or framework preset.
    type: 'registry:file',
    title: item.title,
    description: item.description,
    dependencies: plan.dependencies,
    devDependencies: plan.devDependencies,
    registryDependencies: [],
    files,
    meta: { varo: { target: plan.target } },
  }
}

function preflightRegistryTargets(plan: RegistryInstallPlan, projectRoot: string, starter: Record<string, string> = {}) {
  const canonicalProjectRoot = realpathSync(projectRoot)
  function check(file: { to: string }, trustedStarter: boolean) {
    const targetPath = resolveProjectTarget(canonicalProjectRoot, file.to, trustedStarter)
    const hadOriginal = existsSync(targetPath)
    const identityPath = hadOriginal ? realpathSync(targetPath) : targetPath
    return {
      file,
      hadOriginal,
      targetIdentity: identityPath.normalize('NFC').toLowerCase().normalize('NFC'),
      targetPath,
    }
  }
  // The project-root exception belongs only to CLI-authored starter files, never to a manifest.
  const plannedTargets = plan.files.map(file => check(file, false))
  for (const to of Object.keys(starter)) { plannedTargets.push(check({ to }, true)) }
  assertUniqueTargets(plannedTargets)
  return { canonicalProjectRoot, plannedTargets }
}

/** Resolve and check destinations without creating directories or writing files. */
export async function previewRegistryInstall(
  names: string[],
  options: ResolveRegistryOptions & { projectRoot: string },
): Promise<RegistryInstallPreview> {
  const plan = await resolveRegistryItems(names, options)
  const { plannedTargets } = preflightRegistryTargets(plan, options.projectRoot)
  return {
    ...plan,
    conflicts: plannedTargets.filter(target => target.hadOriginal).map(target => target.file.to),
  }
}

export async function installRegistryItems(names: string[], options: InstallRegistryOptions): Promise<RegistryInstallPlan> {
  const projectRoot = realpathSync(options.projectRoot)
  const sources = await resolveSources(names, options)
  if (realpathSync(options.projectRoot) !== projectRoot) { throw new Error('Project root changed during registry resolution') }
  return installSources(sources, { ...options, projectRoot })
}

async function installSources(resolution: Resolution, options: InstallRegistryOptions, starter: Record<string, string> = {}): Promise<RegistryInstallPlan> {
  const { plan } = resolution
  const { canonicalProjectRoot, plannedTargets } = preflightRegistryTargets(plan, options.projectRoot, starter)
  for (const { file, hadOriginal } of plannedTargets) {
    if (hadOriginal && !options.force && !options.reuseUnchanged) {
      throw new Error(`Refusing to overwrite existing file: ${file.to}`)
    }
  }

  const sourceBytes = await readSources(resolution)
  for (const value of Object.values(starter)) { sourceBytes.push(Buffer.from(value)) }
  const commitStates = []
  for (const [index, planned] of plannedTargets.entries()) {
    if (planned.hadOriginal && !options.force) {
      checkDirectory(dirname(planned.targetPath))
      if (!lstatSync(planned.targetPath).isFile() || !readFileSync(planned.targetPath).equals(sourceBytes[index])) {
        throw new Error(`Refusing to overwrite existing file: ${planned.file.to}`)
      }
      continue
    }
    commitStates.push({
      ...planned,
      backupPath: planned.hadOriginal ? resolve(dirname(planned.targetPath), `.varo-backup-${randomUUID()}`) : undefined,
      originalMoved: false,
      sourceBytes: sourceBytes[index],
      targetCreated: false,
    })
  }
  const createdDirectories: string[] = []

  try {
    for (const state of commitStates) {
      const missingDirectories: string[] = []
      let targetDirectory = dirname(state.targetPath)
      while (targetDirectory !== canonicalProjectRoot && !existsSync(targetDirectory)) {
        missingDirectories.push(targetDirectory)
        targetDirectory = dirname(targetDirectory)
      }
      for (let index = missingDirectories.length - 1; index >= 0; index -= 1) {
        checkDirectory(dirname(missingDirectories[index]))
        await mkdir(missingDirectories[index])
        createdDirectories.push(missingDirectories[index])
      }

      checkDirectory(dirname(state.targetPath))
      if (state.backupPath !== undefined) {
        if (!lstatSync(state.targetPath).isFile()) { throw new Error(`Registry target must be a regular file: ${state.file.to}`) }
        await rename(state.targetPath, state.backupPath)
        state.originalMoved = true
        checkDirectory(dirname(state.targetPath))
      }

      const targetHandle = await open(state.targetPath, 'wx')
      state.targetCreated = true
      try {
        await targetHandle.writeFile(state.sourceBytes)
      }
      finally {
        await targetHandle.close()
      }
    }
  }
  catch (installError) {
    const rollbackErrors: unknown[] = []

    for (let index = commitStates.length - 1; index >= 0; index -= 1) {
      const state = commitStates[index]
      let targetRemoved = true

      if (state.targetCreated) {
        try {
          checkDirectory(dirname(state.targetPath))
          await rm(state.targetPath, { force: true })
          state.targetCreated = false
        }
        catch (rollbackError) {
          rollbackErrors.push(rollbackError)
          targetRemoved = false
        }
      }

      if (!state.originalMoved || state.backupPath === undefined) { continue }
      if (!targetRemoved) { continue }
      if (existsSync(state.targetPath)) {
        rollbackErrors.push(new Error(`Cannot restore registry backup because target exists: ${state.targetPath}`))
        continue
      }

      try {
        checkDirectory(dirname(state.targetPath))
        await rename(state.backupPath, state.targetPath)
        state.originalMoved = false
      }
      catch (rollbackError) {
        rollbackErrors.push(rollbackError)
      }
    }

    for (let index = createdDirectories.length - 1; index >= 0; index -= 1) {
      try {
        checkDirectory(dirname(createdDirectories[index]))
        await rmdir(createdDirectories[index])
      }
      catch (rollbackError) {
        const code = rollbackError !== null && typeof rollbackError === 'object' && 'code' in rollbackError
          ? rollbackError.code
          : undefined
        if (code !== 'ENOENT' && code !== 'ENOTEMPTY') {
          rollbackErrors.push(rollbackError)
        }
      }
    }

    if (rollbackErrors.length > 0) {
      const recoveryPaths = commitStates.flatMap((state) => {
        const paths: string[] = []
        if (state.targetCreated) { paths.push(state.targetPath) }
        if (state.originalMoved && state.backupPath !== undefined) { paths.push(state.backupPath) }
        return paths
      })
      const recoveryMessage = recoveryPaths.length > 0
        ? `; recovery data preserved at ${recoveryPaths.join(', ')}`
        : ''
      throw new AggregateError(
        [installError, ...rollbackErrors],
        `Registry installation failed and rollback was incomplete${recoveryMessage}`,
        { cause: installError },
      )
    }
    throw installError
  }

  const warnings: string[] = []
  for (const state of commitStates) {
    if (!state.originalMoved || state.backupPath === undefined) { continue }

    try {
      checkDirectory(dirname(state.backupPath))
      await rm(state.backupPath, { force: true })
      state.originalMoved = false
    }
    catch (cleanupError) {
      const reason = cleanupError instanceof Error ? cleanupError.message : String(cleanupError)
      warnings.push(`Registry files were installed, but backup cleanup failed at ${state.backupPath}: ${reason}`)
    }
  }

  return warnings.length > 0 ? { ...plan, warnings } : plan
}

function initDirectory(path: string) {
  // The OS may expose its temporary directory under an alias (e.g. /var on macOS).
  const directory = isWithinRoot(tmpdir(), path) ? resolve(realpathSync(tmpdir()), relative(tmpdir(), path)) : path
  let parent = dirname(directory)
  while (!lstatSync(parent, { throwIfNoEntry: false })) { parent = dirname(parent) }
  checkDirectory(parent)
  return directory
}

async function initProject(path: string, config: ReturnType<typeof initConfig>) {
  const { target, style } = config
  const projectRoot = initDirectory(path)
  const root = lstatSync(projectRoot, { throwIfNoEntry: false })
  if (root && !root.isDirectory()) { throw new Error('Project root must be a directory, not a file or symbolic link') }
  const existing = !!lstatSync(resolve(projectRoot, 'package.json'), { throwIfNoEntry: false })
  const names: string[] = [kitTemplates[style]]
  if (target === 'weapp-react') { names.push('utils/react-page') }
  const kit = await resolveSources(names, { target })
  const starter: Record<string, string> = existing ? {} : starterFiles(target, style, kit.plan)
  starter['varo.json'] = `${JSON.stringify(config, null, 2)}\n`
  starter['varo.registry.json'] = `${JSON.stringify(localKitManifest(kit.plan), null, 2)}\n`
  const createdRoot = root ? undefined : await mkdir(projectRoot, { recursive: true })
  try {
    if (realpathSync(projectRoot) !== projectRoot) { throw new Error('Project root changed during initialization') }
    await installSources(kit, { projectRoot }, starter)
  }
  catch (error) {
    if (createdRoot) {
      let directory = projectRoot
      while (true) {
        try {
          checkDirectory(dirname(directory))
          await rmdir(directory)
        }
        catch (cleanupError) {
          throw new AggregateError([error, cleanupError], `Initialization failed; check remaining files in ${directory}`, { cause: error })
        }
        if (directory === createdRoot) { break }
        directory = dirname(directory)
      }
    }
    throw error
  }
  printPlan(kit.plan, `Initialized ${style} UI kit for ${target} in ${projectRoot}`)
  process.stdout.write(existing
    ? 'Kept existing app configuration. Wire src/ui-kit.css and the selected compiler plugins: https://varo.weapp.dev/en/guide/shadcn-mode#ui-kit\n'
    : 'Next: run pnpm install and pnpm build in the new project.\n')
}

async function runCli(argv: string[]) {
  const [command, ...args] = argv
  const targets = Object.keys(registryProfiles).join('|')
  const usage = `Usage: varo init [directory] [--target ${kitTargets.join('|')}] [--style ${Object.keys(kitTemplates).join('|')}] [--registry @scope=source]...\n`
    + `       varo add [--registry directory|json|url] [--target ${targets}] [--force] <item|@scope/item> [...items]\n`
    + `       varo export [--registry directory|json|url] [--target ${targets}] <item|@scope/item>\n`
    + 'Init defaults to weapp and hybrid. A package.json keeps existing app and compiler settings intact.\n'
    + 'Use --token-env NAME with an explicit HTTPS --registry for private add/export. No implicit credentials.\n'
    + 'Without varo.json, native registries default to weapp; standard registries use meta.varo.target or h5.\n'
    + 'Profiles other than h5 and weapp are experimental; explicit admission is required for every dependency.\n'
  if (argv.includes('--help') || argv.includes('-h')) {
    process.stdout.write(usage)
    return
  }
  const { values, positionals: items } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      'target': { type: 'string' },
      'style': { type: 'string' },
      'registry': { type: 'string', multiple: true },
      'token-env': { type: 'string' },
      'force': { type: 'boolean' },
    },
  })
  const { target, registry, force, style, 'token-env': envName } = values
  if (target !== undefined && !isRegistryTarget(target)) { throw new Error(`Unsupported registry target: ${target}`) }
  if (command === 'init') {
    if (items.length > 1 || force || envName !== undefined) {
      throw new Error('Init accepts at most one directory and never accepts --force or credentials')
    }
    return initProject(resolve(items[0] ?? '.'), initConfig(target, style, registry))
  }
  if ((command !== 'add' && command !== 'export') || !items.length) {
    process.stderr.write(usage)
    process.exitCode = 1
    return
  }
  if (style !== undefined) { throw new Error('--style is only available with init') }
  if (registry && (registry.length !== 1 || !registry[0])) { throw new Error('Select one --registry or use @scope/item') }
  if (registry && items.some(item => item.startsWith('@'))) {
    throw new Error('Use either an explicit --registry or @scope/item, not both')
  }
  const registryRoot = registry?.[0]
  let registryToken: string | undefined
  if (envName !== undefined) {
    if (!registryRoot || !/^[A-Z_]\w*$/i.test(envName)) {
      throw new Error('--token-env needs an environment variable name and an explicit HTTPS --registry')
    }
    registryToken = process.env[envName]
    if (!registryToken) { throw new Error('Private registry token is missing or empty') }
  }
  const projectRoot = process.cwd()
  const config = readProjectConfig(projectRoot)
  const options = { projectRoot, registryRoot, registryToken, target: target ?? config.target, registries: config.registries }
  const names = items.map(name => !registryRoot && name === kitTemplates.hybrid && config.style ? kitTemplates[config.style] : name)
  if (command === 'export') {
    if (names.length !== 1 || force) {
      throw new Error('Export requires exactly one registry item and does not accept --force')
    }
    const item = await exportRegistryItem(names[0], options)
    process.stdout.write(`${JSON.stringify(item, null, 2)}\n`)
    return
  }
  const plan = await installRegistryItems(names, { ...options, force, reuseUnchanged: config.style !== undefined })
  printPlan(plan, `Installed ${plan.items.map(item => item.name).join(', ')} for ${plan.target}`)
}

function printPlan(plan: RegistryInstallPlan, headline: string) {
  const output = [headline]
  if (getRegistryProfile(plan.target).maturity === 'experimental') {
    output.push(`Experimental profile ${plan.target}: source admission does not certify native device or Donut host behavior.`)
  }

  if (plan.dependencies.length > 0) {
    output.push(`Dependencies: ${plan.dependencies.join(' ')}`)
  }
  if (plan.devDependencies.length > 0) {
    output.push(`Dev dependencies: ${plan.devDependencies.join(' ')}`)
  }

  process.stdout.write(`${output.join('\n')}\n`)
  if (plan.warnings) {
    process.stderr.write(`${plan.warnings.join('\n')}\n`)
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  runCli(process.argv.slice(2)).catch((error: unknown) => {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
    process.exitCode = 1
  })
}

import type { RegistryTarget } from '@varo/registry/source'
import type { Buffer } from 'node:buffer'
import type { RegistryInstallPlan, ResolveRegistryOptions } from './index.ts'
import { createHash } from 'node:crypto'
import { realpathSync } from 'node:fs'
import { relative, sep } from 'node:path'
import { isRegistryTarget } from '@varo/registry/source'
import { previewPatch, terminalText } from './patch.ts'
import { groupRequests } from './project.ts'
import { getRemoteRegistryRoot } from './remote-registry.ts'

export const lockName = 'varo.lock.json'

interface Entry {
  name: string
  target: RegistryTarget
  source: string
}
interface Baseline {
  group: string
  owner: string
  sha256: string
}
export interface InstallLock {
  version: 1
  entries: Entry[]
  files: Record<string, Baseline>
}

export function digest(bytes: Buffer | string) {
  return createHash('sha256').update(bytes).digest('hex')
}

function sourceId(projectRoot: string, source?: string): string {
  if (source === undefined) { return 'bundled' }
  // Project-relative paths survive a checkout move. Never store URLs or local paths.
  const url = getRemoteRegistryRoot(source)
  if (url) {
    const selected = new URL(source)
    return digest(selected.pathname.endsWith('.json') ? selected.href : url.href)
  }
  return digest(relative(projectRoot, realpathSync(source)).split(sep).join('/'))
}

function validRecord(input: unknown): input is Record<string, unknown> {
  return typeof input === 'object' && input !== null && !Array.isArray(input)
}

function fingerprint(value: unknown): value is string {
  return typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)
}

function validEntry(entry: unknown): entry is Entry {
  return validRecord(entry) && Object.keys(entry).length === 3 && isRegistryTarget(entry.target)
    && typeof entry.name === 'string' && !!entry.name.trim() && !/\p{Cc}/u.test(entry.name)
    && (entry.source === 'bundled' || fingerprint(entry.source))
}

export function fileIdentity(path: string) {
  return path.normalize('NFC').toLowerCase().normalize('NFC')
}

function trackablePath(path: string) {
  return path.startsWith('src/') && !/[\\\p{Cc}]/u.test(path)
    && path.split('/').every(part => part !== '' && part !== '.' && part !== '..')
}

export function readLock(bytes: Buffer | undefined): InstallLock {
  if (bytes === undefined) { return { version: 1, entries: [], files: {} } }
  const invalid = new Error(`Invalid ${lockName}; restore the tracked file before continuing`)
  let input: unknown
  try { input = JSON.parse(bytes.toString('utf8')) }
  catch { throw invalid }
  if (!validRecord(input) || input.version !== 1 || Object.keys(input).length !== 3
    || !Array.isArray(input.entries) || !input.entries.every(validEntry) || !validRecord(input.files)) { throw invalid }
  const identities = new Set<string>()
  for (const [path, info] of Object.entries(input.files)) {
    const identity = fileIdentity(path)
    if (!trackablePath(path)
      || identities.has(identity) || !validRecord(info) || Object.keys(info).length !== 3
      || !fingerprint(info.group) || !fingerprint(info.owner) || !fingerprint(info.sha256)) { throw invalid }
    identities.add(identity)
  }
  return input as unknown as InstallLock
}

export function serializeLock(lock: InstallLock) {
  const entries = [...lock.entries].sort((a, b) => {
    for (const key of ['target', 'source', 'name'] as const) {
      if (a[key] !== b[key]) { return a[key] < b[key] ? -1 : 1 }
    }
    return 0
  })
  const files = Object.fromEntries(Object.keys(lock.files).sort().map(path => [path, lock.files[path]]))
  return `${JSON.stringify({ version: 1, entries, files }, null, 2)}\n`
}

interface Request {
  selectors: string[]
  registryRoot?: string
}

function groupId(source: string, target: RegistryTarget) {
  return digest(`${target}:${source}`)
}

function indexEntries(entries: Entry[], key: (entry: Entry) => string) {
  const groups = new Map<string, Entry[]>()
  for (const entry of entries) {
    const id = key(entry)
    const group = groups.get(id)
    if (group) { group.push(entry) }
    else { groups.set(id, [entry]) }
  }
  return groups
}

// A lock supplies names, never network addresses, credentials or write destinations.
export function selectUpdates(names: string[], lock: InstallLock, options: ResolveRegistryOptions & { projectRoot: string }) {
  const { projectRoot, registryRoot, target } = options
  let selected = names
  if (!names.length) {
    const explicit = registryRoot && sourceId(projectRoot, registryRoot)
    const candidates = lock.entries.filter(entry => !target || target === entry.target)
    if (!explicit && candidates.some(entry => entry.source !== 'bundled' && !entry.name.startsWith('@'))) {
      throw new Error('Direct registry installs require --registry again. Select items explicitly or use --registry <source> --all.')
    }
    selected = candidates.filter(entry => !explicit || (entry.source === explicit && !entry.name.startsWith('@'))).map(entry => entry.name)
    if (!selected.length) { throw new Error(`No matching installations in ${lockName}. Specify the items to compare.`) }
  }
  const targets = new Set<RegistryTarget>()
  const installed = indexEntries(lock.entries, entry => entry.name)
  for (const group of groupRequests(selected, options)) {
    const source = sourceId(projectRoot, group.registryRoot)
    for (const name of group.selectors) {
      const sameName = installed.get(name)
      if (!sameName) { continue }
      const sameSource = sameName.filter(entry => entry.source === source)
      if (!sameSource.length) { throw new Error(`Registry source changed for ${terminalText(name)}; review the source before reinstalling`) }
      if (target && !sameSource.some(entry => entry.target === target)) {
        throw new Error(`Installed target does not match --target for ${terminalText(name)}`)
      }
      if (!target) { for (const entry of sameSource) { targets.add(entry.target) } }
    }
  }
  if (targets.size > 1) { throw new Error('Installed items span multiple targets; select one --target') }
  return { names: selected, target: target ?? targets.values().next().value }
}

interface Source extends Request {
  plan: RegistryInstallPlan
  owners?: Map<string, string>
}

export function provenance(projectRoot: string, sources: Source[], lock: InstallLock) {
  const entries: Entry[] = []
  const owners = new Map<string, { group: string, owner: string, tracked: boolean }>()
  const complete = new Set<string>()
  const selected = new Set<string>()
  const installed = indexEntries(lock.entries, entry => groupId(entry.source, entry.target))
  for (const { owners: identities, plan, selectors, registryRoot } of sources) {
    const source = sourceId(projectRoot, registryRoot)
    const { target } = plan
    const group = groupId(source, target)
    const prior = new Set(installed.get(group)?.map(entry => entry.name))
    const names = new Set(selectors)
    if ([...prior].every(name => names.has(name))) { complete.add(group) }
    let tracked = true
    for (const name of names) {
      if (prior.has(name)) { continue }
      const entry = { name, source, target }
      if (!validEntry(entry)) { throw new Error('Invalid registry item name for tracking') }
      entries.push(entry)
      tracked = false
    }
    for (const file of plan.files) {
      if (!trackablePath(file.to)) { throw new Error(`Unsupported tracked file path: ${terminalText(file.to)}`) }
      const item = identities?.get(file.to)
      if (!item) { throw new Error(`Missing registry owner for ${file.to}`) }
      const owner = digest(JSON.stringify([group, item]))
      owners.set(file.to, { group, owner, tracked })
      selected.add(owner)
    }
  }

  // Only a complete selection can establish that an entire dependency vanished.
  // Historical paths are advisory: never use them as read or delete instructions.
  const retired: UpdateFile[] = []
  for (const [path, baseline] of Object.entries(lock.files)) {
    if (!owners.has(path) && (selected.has(baseline.owner) || complete.has(baseline.group))) {
      retired.push({ path, status: 'retired' })
    }
  }
  return { entries, owners, retired }
}

export type UpdateStatus = 'unchanged' | 'adopt' | 'add' | 'update' | 'local' | 'deleted' | 'conflict' | 'untracked' | 'foreign' | 'retired'

export interface UpdateFile {
  path: string
  status: UpdateStatus
  patch?: string
  summary?: string
}

// The previous digest describes installed bytes *after* import relocation. It must
// never advance to a local edit just because another file can be updated.
export function classifyFile(previous: Baseline | undefined, next: Baseline, local: Buffer | undefined, incoming: Buffer, tracked: boolean): UpdateStatus {
  if (previous && (previous.owner !== next.owner || previous.group !== next.group)) { return 'foreign' }
  if (local?.equals(incoming)) { return previous?.sha256 === next.sha256 ? 'unchanged' : 'adopt' }
  if (!previous) { return !local && tracked ? 'add' : 'untracked' }
  if (previous.sha256 === next.sha256) { return local ? 'local' : 'deleted' }
  return local && previous.sha256 === digest(local) ? 'update' : 'conflict'
}

export function updateFile(path: string, status: UpdateStatus, preview: boolean, local: Buffer | undefined, incoming: Buffer): UpdateFile {
  if (!preview || status === 'unchanged' || status === 'adopt' || status === 'foreign') { return { path, status } }
  return { path, status, ...previewPatch(path, local, incoming) }
}

export function blocked(files: UpdateFile[]) {
  return files.some(file => file.status === 'untracked' || file.status === 'conflict' || file.status === 'foreign')
}

export function formatUpdates(files: UpdateFile[], applied: boolean) {
  const lines: string[] = []
  for (const { path, status, patch, summary } of files) {
    if (status === 'unchanged') { continue }
    lines.push(`${status} ${terminalText(path)}`)
    if (patch) { lines.push(patch.endsWith('\n') ? patch.slice(0, -1) : patch) }
    if (summary) { lines.push(summary) }
  }
  if (!lines.length) { lines.push('Already up to date.') }
  else if (blocked(files)) { lines.push('Blocked: no files written. Review conflicting, untracked or foreign files and reconcile them before retrying.') }
  else { lines.push(applied ? 'Update complete. Local edits, deletions and retired files were preserved.' : 'Preview only. No files written.') }
  return `${lines.join('\n')}\n`
}

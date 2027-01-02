import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { cp, lstat, mkdir, mkdtemp, readdir, readFile, realpath, rm, stat, symlink, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { basename, dirname, extname, isAbsolute, relative, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { postcss } from 'weapp-tailwindcss/core'
import { fixtureItems } from '../apps/platform-smoke/scripts/project.mjs'
import { cssReferences, localCssReference } from '../apps/playground-weapp/scripts/css-references.mjs'
import { verifyA2uiRuntime } from './consumer-fixtures/native-a2ui-smoke.mjs'
import { isReactBlockSource, reactPlaygroundBlocks, rewriteModuleSpecifiers } from './registry-artifacts.mjs'
import { verifyNativeSlotOwners } from './verify-native-slot-owners.mjs'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const fixtures = resolve(repoRoot, 'scripts/consumer-fixtures')
const platformFixture = resolve(repoRoot, 'apps/platform-smoke')
const publicPackages = ['cli', 'primitives-core', 'ui-h5', 'ui-weapp', 'ui-react', 'theme', 'agent-core']
const reactFixture = resolve(repoRoot, 'apps/playground-react')
const baseItems = ['button', 'input', 'form', 'drawer']
const experimentalTargets = ['alipay', 'tt', 'xhs', 'donut-android', 'donut-ios', 'donut-ohos']
const pnpm = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm'
const environment = { ...process.env, CI: 'true', npm_config_ignore_scripts: 'true' }
delete environment.NODE_PATH
delete environment.NODE_OPTIONS

async function readJson(path) {
  return JSON.parse(await readFile(path, 'utf8'))
}

async function write(path, content) {
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, content)
}

async function writeJson(path, value) {
  await write(path, `${JSON.stringify(value, null, 2)}\n`)
}

function inside(root, path) {
  const offset = relative(root, path)
  assert(offset !== '..' && !offset.startsWith(`..${sep}`) && !isAbsolute(offset), `Path escapes consumer: ${path}`)
  return path
}

function run(command, args, cwd, { capture = false, failure = false, env = {} } = {}) {
  console.log(`[consumers] ${basename(cwd)}: ${basename(command)} ${args.join(' ')}`)
  const result = spawnSync(command, args, {
    cwd,
    env: { ...environment, ...env },
    stdio: capture || failure ? 'pipe' : 'inherit',
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  })
  if (result.error) { throw result.error }
  assert.equal(result.signal, null, `${command} terminated by ${result.signal}`)
  if (failure) {
    assert.notEqual(result.status, 0, 'Expected the packed CLI to reject this install')
    return `${result.stdout}\n${result.stderr}`
  }
  assert.equal(result.status, 0, `${command} failed (${result.status})\n${result.stdout ?? ''}\n${result.stderr ?? ''}`)
  return result.stdout
}

async function files(root) {
  const result = []
  for (const entry of (await readdir(root, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
    const path = resolve(root, entry.name)
    assert(!entry.isSymbolicLink(), `Unexpected symlink in consumer source/artifacts: ${path}`)
    if (entry.isDirectory()) { result.push(...await files(path)) }
    else if (entry.isFile()) { result.push(path) }
  }
  return result
}

async function snapshot(root) {
  const result = []
  async function visit(path) {
    const info = await lstat(path, { bigint: true })
    assert(!info.isSymbolicLink(), `Unexpected source symlink: ${path}`)
    const digest = info.isFile() ? createHash('sha256').update(await readFile(path)).digest('hex') : null
    result.push([relative(root, path), info.mode.toString(), info.mtimeNs.toString(), digest])
    if (info.isDirectory()) {
      for (const name of (await readdir(path)).sort()) { await visit(resolve(path, name)) }
    }
  }
  await visit(root)
  return result
}

async function packPackages(temporaryRoot, rootPackage, directories = publicPackages) {
  // Staging preserves real manifests and workspace version rewriting, but never runs
  // pack hooks against the repository (CLI postpack removes its generated registry).
  const stage = resolve(temporaryRoot, 'pack-workspace')
  await writeJson(resolve(stage, 'package.json'), rootPackage)
  await write(resolve(stage, 'pnpm-workspace.yaml'), 'packages:\n  - packages/*\n')
  await cp(resolve(repoRoot, 'LICENSE'), resolve(stage, 'LICENSE'))
  const workspace = new Map()
  for (const entry of await readdir(resolve(repoRoot, 'packages'), { withFileTypes: true })) {
    const manifest = resolve(repoRoot, 'packages', entry.name, 'package.json')
    if (entry.isDirectory() && existsSync(manifest)) {
      const metadata = await readJson(manifest)
      const target = resolve(stage, 'packages', entry.name)
      workspace.set(metadata.name, { metadata, target })
      await writeJson(resolve(target, 'package.json'), metadata)
    }
  }
  // pnpm resolves workspace: versions through installed package metadata while
  // packing. These links stay inside staging; the consumer only sees tarballs.
  for (const { metadata, target } of workspace.values()) {
    for (const [name, version] of Object.entries({
      ...metadata.dependencies,
      ...metadata.devDependencies,
      ...metadata.optionalDependencies,
      ...metadata.peerDependencies,
    })) {
      if (!version.startsWith('workspace:')) { continue }
      const dependency = workspace.get(name)
      assert(dependency, `Missing workspace metadata required by pnpm pack: ${name}`)
      const link = resolve(target, 'node_modules', name)
      await mkdir(dirname(link), { recursive: true })
      await symlink(dependency.target, link, 'junction')
    }
  }
  const records = []
  for (const directory of directories) {
    const source = resolve(repoRoot, 'packages', directory)
    const target = resolve(stage, 'packages', directory)
    const manifest = await readJson(resolve(target, 'package.json'))
    assert(!manifest.private && manifest.name.startsWith('@varo-ui/'), `Not a public package: ${directory}`)
    for (const path of manifest.files) {
      if (directory === 'cli' && path === 'registry') { continue }
      assert(!/[*!?]/.test(path), `Update consumer staging for the package files glob: ${path}`)
      const destination = inside(target, resolve(target, path))
      await mkdir(dirname(destination), { recursive: true })
      await cp(inside(source, resolve(source, path)), destination, { recursive: true })
    }
    for (const entry of await readdir(source, { withFileTypes: true })) {
      if (entry.isFile() && /^(?:readme(?:\..*)?|license(?:\..*)?|\.npmignore)$/i.test(entry.name)) {
        await cp(resolve(source, entry.name), resolve(target, entry.name))
      }
    }
    records.push({ directory, manifest, target })
  }
  await cp(resolve(repoRoot, 'registry'), resolve(stage, 'registry'), { recursive: true })
  const generator = 'packages/cli/scripts/sync-registry.mjs'
  await write(resolve(stage, generator), await readFile(resolve(repoRoot, generator)))
  run(process.execPath, [resolve(stage, generator)], stage)
  for (const record of records) {
    const output = resolve(temporaryRoot, 'tarballs', record.directory)
    await mkdir(output, { recursive: true })
    run(pnpm, ['pack', '--config.ignore-scripts=true', '--pack-destination', output], record.target)
    const archives = (await readdir(output)).filter(name => name.endsWith('.tgz'))
    assert.equal(archives.length, 1, `Expected exactly one packed ${record.manifest.name} artifact`)
    record.tarball = resolve(output, archives[0])
  }
  return records
}

async function installedVersions() {
  const versions = {}
  const roots = new Map([
    [repoRoot, ['vue', 'wevu', 'vite', 'weapp-vite', 'weapp-tailwindcss', '@vitejs/plugin-vue', 'typescript', 'vue-tsc', '@types/node', 'miniprogram-api-typings', '@tanstack/ai', '@tanstack/ai-client']],
    [platformFixture, ['tailwindcss', '@weapp-tailwindcss/merge', 'weapp-stylex', 'clsx']],
    [resolve(repoRoot, 'apps/playground-h5'), ['@tailwindcss/vite']],
    [resolve(repoRoot, 'packages/ui-h5'), ['tailwind-merge']],
    [reactFixture, ['@types/react', '@weapp-vite/react', 'react', 'react-reconciler']],
  ])
  for (const [root, names] of roots) {
    for (const name of names) {
      const manifest = await readJson(resolve(root, 'node_modules', name, 'package.json'))
      assert.equal(manifest.name, name)
      versions[name] = manifest.version
    }
  }
  const viteRequire = createRequire(await realpath(resolve(repoRoot, 'node_modules/vite/package.json')))
  versions.esbuild = (await readJson(viteRequire.resolve('esbuild/package.json'))).version
  return versions
}

function packedDependencies(records) {
  return Object.fromEntries(records.map(({ manifest, tarball }) => [manifest.name, `file:${tarball}`]))
}

async function installDependencies(root, manifest, overrides) {
  await writeJson(resolve(root, 'package.json'), { private: true, type: 'module', ...manifest })
  await write(resolve(root, 'pnpm-workspace.yaml'), [
    'packages: []',
    'autoInstallPeers: false',
    'strictPeerDependencies: true',
    'linkWorkspacePackages: false',
    'enableGlobalVirtualStore: false',
    'minimumReleaseAge: 0',
    'overrides:',
    ...Object.entries(overrides).map(([name, path]) => `  ${JSON.stringify(name)}: ${JSON.stringify(path)}`),
    '',
  ].join('\n'))
  // Varo packages are forced to the local tarballs above. Third-party packages
  // may use the registry when the store is cold, as in a fresh downstream install.
  run(pnpm, ['install', '--prefer-offline', '--ignore-scripts', '--no-frozen-lockfile'], root)
}

async function installConsumer(root, records, rootPackage, versions) {
  const tarballs = packedDependencies(records)
  await installDependencies(root, {
    name: 'varo-packed-consumer-check',
    packageManager: rootPackage.packageManager,
    dependencies: { ...tarballs, ...versions },
  }, tarballs)
  for (const { manifest: original } of records) {
    const packageRoot = await realpath(resolve(root, 'node_modules', original.name))
    inside(root, packageRoot)
    const manifest = await readJson(resolve(packageRoot, 'package.json'))
    assert.equal(manifest.name, original.name)
    assert.equal(manifest.version, original.version)
    for (const field of ['dependencies', 'optionalDependencies', 'peerDependencies']) {
      for (const [name, version] of Object.entries(manifest[field] ?? {})) {
        assert(!name.startsWith('@varo/'), `${manifest.name} declares private ${field}: ${name}`)
        assert(!/^(?:workspace|link|file):/.test(version), `${manifest.name} leaks a local ${field} reference: ${name}`)
        if (tarballs[name]) {
          assert.equal(version, records.find(record => record.manifest.name === name).manifest.version, `Unexpected public package version in ${manifest.name}`)
        }
      }
    }
    async function checkExports(value) {
      if (typeof value === 'string') {
        assert(value.startsWith('./'), `Invalid export in ${manifest.name}: ${value}`)
        const path = inside(packageRoot, resolve(packageRoot, value))
        if (value.includes('*')) {
          assert((await stat(dirname(path))).isDirectory(), `Missing exported source directory: ${value}`)
        }
        else {
          assert((await stat(path)).isFile(), `Missing declared export in ${manifest.name}: ${value}`)
        }
      }
      else if (value && typeof value === 'object') {
        for (const nested of Object.values(value)) { await checkExports(nested) }
      }
    }
    await checkExports(manifest.exports)
  }
}

async function binary(root, name, command) {
  const packageRoot = inside(root, await realpath(resolve(root, 'node_modules', name)))
  const manifest = await readJson(resolve(packageRoot, 'package.json'))
  const entry = typeof manifest.bin === 'string' ? manifest.bin : manifest.bin[command]
  assert(entry, `Missing ${command} binary in ${name}`)
  return inside(root, await realpath(resolve(packageRoot, entry)))
}

async function project(root, name) {
  const path = resolve(root, name)
  await writeJson(resolve(path, 'package.json'), { name, private: true, type: 'module' })
  return path
}

async function checkBasePayload(root) {
  for (const file of await files(resolve(root, 'src'))) {
    assert(!/agent-ui|varo-agent|agent-chat/i.test(relative(root, file)), `Base install includes Agent payload: ${file}`)
    if (file.endsWith('.css')) {
      assert(!/--varo-agent-|\.agent-ui(?:__|[-\s.{])|\.varo-agent-/.test(await readFile(file, 'utf8')), `Base CSS includes Agent rules: ${file}`)
    }
  }
}

async function checkChatPayload(consumerRoot, cli) {
  for (const target of ['h5', 'weapp']) {
    const root = await project(consumerRoot, `chat-${target}`)
    const output = run(process.execPath, [cli, 'add', '--target', target, 'blocks/agent-chat'], root, { capture: true })
    assert.doesNotMatch(output, /@a2ui\/web_core|@wevu\/a2ui/, 'Ordinary AgentChat must not request the A2UI runtime')
    const installed = (await files(resolve(root, 'src'))).map(path => relative(root, path).split(sep).join('/'))
    for (const required of ['src/components/blocks/agent-chat.vue', 'src/components/agent-ui/presentation.ts', 'src/styles/varo-agent.css']) {
      assert(installed.includes(required), `Minimal ${target} chat is missing ${required}`)
    }
    assert(installed.includes(`src/components/agent-ui/${target === 'h5' ? 'conversation.ts' : 'AgentEventRenderer.vue'}`))
    assert(!installed.includes('src/components/agent-ui/index.ts'), 'Minimal chat must not pull in the suite barrel')
    assert(!installed.some(path => path.startsWith('src/components/agent-a2ui/')), 'Ordinary AgentChat must not install A2UI')
    assert.deepEqual(installed.filter(path => /advanced|workspace|(?:^|[/-])rag|AgentRag|file-?diff|fine-?tune|supplemental|DecisionCard|ContextMeter|RunControls|MessageQueue|SlashCommands|VoiceNote|RunTree|Checkpoint|AwaySummary|ArtifactReview|MemoryPanel|GenerativeUI/i.test(path)), [], 'Minimal chat includes unrelated Agent units')

    const suite = await project(consumerRoot, `agent-suite-${target}`)
    run(process.execPath, [cli, 'add', '--target', target, 'components/agent-ui', 'blocks/agent-task-center', 'blocks/agent-side-question', 'blocks/agent-artifact-workspace'], suite)
    for (const component of ['AgentContextMeter', 'AgentMessageQueue', 'AgentRunControls', 'AgentSlashCommands', 'AgentDecisionCard', 'AgentVoiceNote', 'AgentRunTree', 'AgentCheckpoint', 'AgentAwaySummary', 'AgentArtifactReview', 'AgentMemoryPanel', 'AgentGenerativeUI']) {
      assert((await stat(resolve(suite, `src/components/agent-ui/${component}.vue`))).isFile())
    }
    for (const block of ['agent-inbox', 'agent-task-center', 'agent-artifact-workspace', 'agent-side-question']) {
      assert((await stat(resolve(suite, `src/components/blocks/${block}.vue`))).isFile())
    }
  }
}

async function buildA2ui(temporaryRoot, cli, records, rootPackage, versions) {
  const root = await project(temporaryRoot, 'agent-a2ui-weapp')
  const output = run(process.execPath, [cli, 'add', '--target', 'weapp', 'components/agent-a2ui'], root, { capture: true })
  const runtimePlan = output.match(/^Dependencies: (.+)$/m)?.[1]
  const buildPlan = output.match(/^Dev dependencies: (.+)$/m)?.[1]
  assert(runtimePlan && buildPlan, 'Packed A2UI install did not report both dependency groups')
  assert.doesNotMatch(output, /@tanstack\/ai|@varo-ui\/ai/)
  const tarballs = packedDependencies(records)
  const resolveDependencies = plan => Object.fromEntries(plan.split(/\s+/).map((spec) => {
    const match = spec.match(/^((?:@[^/]+\/)?[^@]+)(?:@(.+))?$/)
    assert(match, `Invalid A2UI install dependency: ${spec}`)
    const [, name, requested] = match
    const version = Object.hasOwn(tarballs, name)
      ? tarballs[name]
      : requested ?? (Object.hasOwn(versions, name) ? versions[name] : undefined)
    assert(version, `No installed version or packed artifact for ${spec}`)
    return [name, version]
  }))
  const dependencies = resolveDependencies(runtimePlan)
  const buildDependencies = resolveDependencies(buildPlan)
  assert.match(dependencies['@wevu/a2ui'] ?? '', /^\d+\.\d+\.\d+(?:-[\w.-]+)?$/, 'A2UI must declare an exact runtime version')
  assert.match(buildDependencies['@a2ui/web_core'] ?? '', /^\d+\.\d+\.\d+(?:-[\w.-]+)?$/, 'A2UI must declare an exact build-time Core version')
  assert.equal(buildDependencies['@varo-ui/weapp'], tarballs['@varo-ui/weapp'])
  const directory = resolve(root, 'src/components/agent-a2ui')
  for (const file of ['session.ts', 'presentation.ts', 'catalog.json', 'VAgentSurface.vue', 'AgentSurfaceNode.vue', 'LICENSE.a2ui.txt']) {
    assert((await stat(resolve(directory, file))).isFile(), `Packed A2UI install is missing ${file}`)
  }
  const catalog = await readJson(resolve(directory, 'catalog.json'))
  assert.deepEqual(Object.keys(catalog.components).sort(), ['Button', 'Card', 'Column', 'Text', 'TextField'])

  const tools = ['esbuild', 'miniprogram-api-typings', 'tailwindcss', 'typescript', 'weapp-tailwindcss', 'weapp-vite']
  const nativeVite = await readJson(resolve(platformFixture, 'node_modules/vite/package.json'))
  await installDependencies(root, {
    name: 'varo-agent-a2ui-weapp-check',
    packageManager: rootPackage.packageManager,
    dependencies,
    devDependencies: {
      ...Object.fromEntries(tools.map(name => [name, versions[name]])),
      ...buildDependencies,
      vite: nativeVite.version,
    },
  }, tarballs)
  await cp(resolve(fixtures, 'native-a2ui'), resolve(root, 'src'), { recursive: true })
  await write(resolve(root, 'a2ui-config-check.ts'), `
import type { VaroA2uiNode, VaroA2uiSurfaceView } from '@varo-ui/weapp/a2ui'
import type { A2uiNode } from '@wevu/a2ui'
import { defineVaroA2ui } from '@varo-ui/weapp/a2ui'

export const a2ui = await defineVaroA2ui({
  catalogs: ['src/components/agent-a2ui/catalog.json'],
  subpackageRoot: 'pages/a2ui',
  configFile: import.meta.url,
})
export const rootNode = (view: VaroA2uiSurfaceView): VaroA2uiNode => view.root
export const nodeId = (node: VaroA2uiNode): A2uiNode['id'] => node.id
`)
  const tsc = await binary(root, 'typescript', 'tsc')
  run(process.execPath, [
    tsc,
    '--ignoreConfig',
    '--noEmit',
    '--strict',
    '--skipLibCheck',
    '--allowImportingTsExtensions',
    '--verbatimModuleSyntax',
    '--erasableSyntaxOnly',
    '--target',
    'ES2022',
    '--module',
    'ESNext',
    '--moduleResolution',
    'Bundler',
    '--types',
    'node',
    'a2ui-config-check.ts',
  ], root)
  const compiler = await binary(root, 'weapp-vite', 'weapp-vite')
  const selected = await buildA2uiFixture(root, compiler, 'five components')
  const basicCatalog = resolve(root, 'node_modules/@a2ui/web_core/src/v1_0/schemas/catalogs/basic/catalog.json')
  await cp(basicCatalog, resolve(directory, 'catalog.json'))
  const basic = await buildA2uiFixture(root, compiler, 'complete Basic Catalog')
  assert.deepEqual(basic.templates, selected.templates, 'Registering more validators changed the native renderer closure')
}

async function buildA2uiFixture(root, compiler, label) {
  const { ideRoot, output: artifact } = await compileNative(root, root, compiler, 'source')
  const { templates, styles } = await verifyNativeGraph(artifact)
  requireStyleClasses(styles, ['button', 'card', 'input'])
  const app = await readJson(resolve(artifact, 'app.json'))
  assert.deepEqual(app.subPackages ?? app.subpackages, [{ root: 'pages/a2ui', pages: ['index'] }])
  let mainBytes = 0
  let a2uiBytes = 0
  for (const file of await files(artifact)) {
    const bytes = (await stat(file)).size
    const name = relative(artifact, file).split(sep).join('/')
    if (name.startsWith('pages/a2ui/')) { a2uiBytes += bytes }
    else { mainBytes += bytes }
    if (!file.endsWith('.js')) { continue }
    const js = await readFile(file, 'utf8')
    assert.doesNotMatch(js, /zod-to-json-schema|ZodObject\.create|setErrorMap.*getErrorMap/s, 'A2UI build includes the original validation engine')
    if (!name.startsWith('pages/a2ui/')) {
      assert.doesNotMatch(js, /require\(\s*["'][^"']*pages\/a2ui\//, `Main package imports the A2UI subpackage from ${name}`)
    }
  }
  assert((await stat(resolve(artifact, 'pages/a2ui/a2ui-runtime.js'))).isFile(), 'A2UI runtime was not placed in its subpackage')
  console.log(`[consumers] Packed A2UI production dist (${label}): ${mainBytes + a2uiBytes} bytes (main ${mainBytes}, A2UI subpackage ${a2uiBytes})`)
  await verifyA2uiRuntime(ideRoot)
  return { templates: [...templates.keys()].map(path => relative(artifact, path)).sort() }
}

async function checkProfiles(consumerRoot, cli) {
  const rejected = await project(consumerRoot, 'rejected-profile')
  await write(resolve(rejected, 'src/components/ui/v-button.vue'), 'consumer-owned customization\n')
  const before = await snapshot(rejected)
  const unsupported = run(process.execPath, [cli, 'add', '--force', '--target', 'unsupported', 'button'], rejected, { failure: true })
  assert.match(unsupported, /Unsupported registry target/)
  assert.deepEqual(await snapshot(rejected), before, 'Unknown profile rejection wrote consumer files')
  const unadmitted = run(process.execPath, [cli, 'add', '--force', '--target', 'alipay', 'button', 'blocks/agent-chat'], rejected, { failure: true })
  assert.match(unadmitted, /does not support target alipay/)
  assert.deepEqual(await snapshot(rejected), before, 'Admission rejection wrote files before validating the whole closure')
  for (const target of experimentalTargets) {
    const root = await project(consumerRoot, `profile-${target}`)
    const exported = JSON.parse(run(process.execPath, [cli, 'export', '--target', target, 'button'], root, { capture: true }))
    assert.equal(exported.meta.varo.target, target, 'Export must preserve the exact deployment profile')
    const registry = resolve(consumerRoot, `${target}.json`)
    await writeJson(registry, exported)
    const installed = run(process.execPath, [cli, 'add', '--registry', registry, 'button'], root, { capture: true })
    assert(installed.includes(`for ${target}\n`), `Standard Registry install lost ${target} identity: ${installed}`)
    for (const file of exported.files) {
      assert(file.target.startsWith('~/'), 'Export must use consumer-relative destinations')
      assert.equal(await readFile(inside(root, resolve(root, file.target.slice(2))), 'utf8'), file.content)
    }
    const roundTrip = JSON.parse(run(process.execPath, [cli, 'export', '--registry', registry, 'button'], root, { capture: true }))
    assert.equal(roundTrip.meta.varo.target, target)
    const installedBefore = await snapshot(root)
    const mismatch = run(process.execPath, [cli, 'add', '--force', '--registry', registry, '--target', 'weapp', 'button'], root, { failure: true })
    assert.match(mismatch, /not weapp/)
    assert.deepEqual(await snapshot(root), installedBefore, 'A target mismatch modified installed source')
  }
}

async function copyBuildConfig(root, kind) {
  await cp(resolve(fixtures, `${kind}.config.mjs`), resolve(root, 'vite.config.mjs'))
  await cp(resolve(fixtures, 'isolation.mjs'), resolve(root, 'isolation.mjs'))
}

async function verifyStyles(path, root, extension, visited = new Set()) {
  inside(root, path)
  if (visited.has(path)) { return '' }
  visited.add(path)
  const source = await readFile(path, 'utf8')
  assert(!/@(?:tailwind|theme|source)\b/.test(source), `Uncompiled style directive in ${path}`)
  let result = source
  const imports = []
  postcss.parse(source, { from: path }).walkAtRules(/^import$/i, (rule) => {
    imports.push(...cssReferences(rule.params, { importRule: true, from: path }))
  })
  for (const { value } of imports) {
    const reference = localCssReference(value)
    assert(reference, `Consumer styles must resolve locally: ${value}`)
    assert.equal(extname(reference.path), extension, `Unexpected style import in ${path}`)
    result += await verifyStyles(reference.path.startsWith('/') ? resolve(root, `.${reference.path}`) : resolve(dirname(path), reference.path), root, extension, visited)
  }
  return result
}

function requireStyleClasses(styles, names) {
  for (const name of names) { assert(new RegExp(`\\.varo-${name}(?=[\\s,.{:#\\[])`).test(styles), `Missing emitted .varo-${name} styles`) }
  assert.match(styles, /--varo-ui-primary\s*:/, 'Missing canonical theme tokens')
}

async function buildH5(consumerRoot, cli, vite, vueTsc, delivery) {
  const root = await project(consumerRoot, `h5-${delivery}`)
  await copyBuildConfig(root, 'h5')
  await cp(resolve(fixtures, 'H5App.vue'), resolve(root, 'App.vue'))
  await write(resolve(root, 'index.html'), '<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Varo consumer</title></head><body><div id="app"></div><script type="module" src="/main.ts"></script></body></html>\n')
  await write(resolve(root, 'main.ts'), 'import { createApp } from \'vue\'\nimport App from \'./App.vue\'\ncreateApp(App).mount(\'#app\')\n')
  await writeJson(resolve(root, 'tsconfig.json'), {
    compilerOptions: {
      strict: true,
      skipLibCheck: true,
      target: 'ES2022',
      module: 'ESNext',
      moduleResolution: 'Bundler',
      allowImportingTsExtensions: true,
      types: ['vite/client'],
      lib: ['ES2022', 'DOM', 'DOM.Iterable'],
    },
    include: ['App.vue', 'main.ts', 'varo-ui.ts'],
  })
  if (delivery === 'source') {
    run(process.execPath, [cli, 'add', '--target', 'h5', ...baseItems], root)
    await checkBasePayload(root)
    await write(resolve(root, 'varo-ui.ts'), [
      'export { VButton } from \'./src/components/ui/button\'',
      'export { VInput } from \'./src/components/ui/input\'',
      'export { VForm, VFormItem } from \'./src/components/ui/form\'',
      'export type { FormSubmitPayload } from \'./src/components/ui/form\'',
      'export { VDrawer } from \'./src/components/ui/drawer\'',
      '',
    ].join('\n'))
  }
  else {
    await write(resolve(root, 'varo-ui.ts'), 'import \'@varo-ui/h5/style.css\'\nimport \'@varo-ui/h5/source/style.css\'\nexport { VButton, VInput, VForm, VFormItem, VDrawer } from \'@varo-ui/h5\'\nexport type { FormSubmitPayload } from \'@varo-ui/h5\'\n')
    const entries = []
    for (const name of ['@varo-ui/h5', '@varo-ui/headless', '@varo-ui/ai', '@varo-ui/theme']) {
      const manifest = await readJson(resolve(consumerRoot, 'node_modules', name, 'package.json'))
      for (const subpath of Object.keys(manifest.exports)) {
        if (subpath.includes('*') || subpath.endsWith('.css') || subpath.includes('weapp')) { continue }
        entries.push(`export * as entry${entries.length} from ${JSON.stringify(name + (subpath === '.' ? '' : subpath.slice(1)))}`)
      }
    }
    await write(resolve(root, 'public-exports.ts'), `${entries.join('\n')}\n`)
  }
  run(process.execPath, [vueTsc, '--noEmit', '--project', resolve(root, 'tsconfig.json')], root)
  run(process.execPath, [vite, 'build', '--config', resolve(root, 'vite.config.mjs')], root, { env: { VARO_CONSUMER_ROOT: consumerRoot } })
  const output = resolve(root, 'dist')
  const manifest = await readJson(resolve(output, '.vite/manifest.json'))
  assert(manifest['index.html']?.isEntry, 'H5 consumer entry was not emitted')
  const styles = []
  const visited = new Set()
  async function visit(key) {
    if (visited.has(key)) { return }
    visited.add(key)
    const entry = manifest[key]
    assert(entry, `Missing H5 manifest dependency: ${key}`)
    assert((await stat(inside(output, resolve(output, entry.file)))).isFile())
    for (const file of entry.css ?? []) { styles.push(await verifyStyles(resolve(output, file), output, '.css')) }
    for (const dependency of [...(entry.imports ?? []), ...(entry.dynamicImports ?? [])]) { await visit(dependency) }
  }
  await visit('index.html')
  if (delivery === 'package') {
    assert(manifest['public-exports.ts']?.isEntry, 'Declared public export graph was not emitted')
    await visit('public-exports.ts')
  }
  requireStyleClasses(styles.join('\n'), [...baseItems, 'form-item'])
  console.log(`[consumers] Verified H5 ${delivery}: linked entry graph and component/theme CSS.`)
}

async function verifyNativeGraph(output, expectedPages = ['pages/index/index']) {
  const app = await readJson(resolve(output, 'app.json'))
  assert.deepEqual(app.pages, expectedPages)
  assert((await stat(resolve(output, 'app.js'))).isFile())
  const subpackagePages = (app.subPackages ?? app.subpackages ?? []).flatMap(pkg => pkg.pages.map(page => `${pkg.root}/${page}`))
  const queue = [...app.pages, ...subpackagePages].map(page => resolve(output, page))
  const templates = new Map()
  const visitedStyles = new Set()
  const styles = await verifyStyles(resolve(output, 'app.wxss'), output, '.wxss', visitedStyles)
  function reference(owner, value) {
    assert.equal(typeof value, 'string')
    assert(!value.includes('://'), `Native fixture cannot use remote components: ${value}`)
    return inside(output, value.startsWith('/') ? resolve(output, `.${value}`) : resolve(dirname(owner), value))
  }
  while (queue.length) {
    const base = inside(output, queue.pop())
    if (templates.has(base)) { continue }
    const config = await readJson(`${base}.json`)
    assert((await stat(`${base}.js`)).isFile(), `Missing component script: ${base}`)
    const markup = await readFile(`${base}.wxml`, 'utf8')
    templates.set(base, { markup, config })
    for (const value of Object.values({ ...app.usingComponents, ...config.usingComponents })) { queue.push(reference(base, value)) }
    for (const value of Object.values(config.componentGenerics ?? {})) {
      if (value && typeof value === 'object' && value.default) { queue.push(reference(base, value.default)) }
    }
  }
  for (const path of await files(output)) {
    if (path.endsWith('.wxss')) { await verifyStyles(path, output, '.wxss', visitedStyles) }
  }
  console.log(`[consumers] Verified native component graph: ${templates.size} reachable components/pages and local WXSS imports.`)
  return { templates, styles }
}

async function verifyNative(output, delivery) {
  const { templates, styles } = await verifyNativeGraph(output)
  const expected = [...fixtureItems, 'form-item', 'icon'].map(name => [name, `v-${name}`])
  if (delivery === 'package') {
    for (const name of ['avatar', 'badge', 'empty', 'input-number', 'select', 'tag']) { expected.push([name, name]) }
  }
  for (const [item, filename] of expected) {
    const components = [...templates].filter(([path]) => basename(path) === filename)
    assert.equal(components.length, 1, `Entry must reach exactly one native ${item} implementation`)
    const [, { markup, config }] = components[0]
    assert.equal(config.component, true, `${item} was not compiled as a native component`)
    if (item === 'input' || item === 'input-otp') { assert.match(markup, /<input\b[^>]+\b(?:bind|catch):?input\s*=/, `Missing native input binding: ${item}`) }
    if (item === 'form') { assert.match(markup, /<form\b[^>]+\b(?:bind|catch):?submit\s*=/, 'Missing native form submission') }
    if (item === 'drawer') { assert.match(markup, /\bwx:if\s*=/, 'Drawer lost native visibility control') }
  }
  requireStyleClasses(styles, expected.map(([name]) => name))
  assert.match(styles, /\.flex\s*\{[^}]*display\s*:\s*flex/, 'Common fixture Tailwind utilities were not compiled')
}

async function compileNative(root, consumerRoot, compiler, delivery) {
  await copyBuildConfig(root, 'native')
  await writeJson(resolve(root, 'tsconfig.json'), {
    extends: './.weapp-vite/tsconfig.shared.json',
    compilerOptions: { strict: true, skipLibCheck: true },
    include: ['src/**/*.ts', 'src/**/*.vue'],
  })
  await writeJson(resolve(root, 'config/weapp/project.config.json'), {
    projectname: `varo-packed-${delivery}`,
    compileType: 'miniprogram',
    miniprogramRoot: 'dist',
    setting: { es6: true },
  })
  run(process.execPath, [compiler, 'build', root, '--config', resolve(root, 'vite.config.mjs'), '--platform', 'weapp'], root, {
    env: { VARO_CONSUMER_ROOT: consumerRoot, VARO_CONSUMER_DELIVERY: delivery },
  })
  const ideRoot = resolve(root, 'dist/weapp')
  const projectConfig = await readJson(resolve(ideRoot, 'project.config.json'))
  const output = inside(ideRoot, resolve(ideRoot, projectConfig.miniprogramRoot))
  assert.equal(output, resolve(ideRoot, 'dist'), 'Native artifacts must match the selected IDE project')
  assert(!projectConfig.appid, 'Credential-free compilation must not acquire an AppID')
  return { ideRoot, output }
}

async function buildNative(consumerRoot, cli, compiler, delivery) {
  const root = await project(consumerRoot, `native-${delivery}`)
  await cp(resolve(platformFixture, 'src'), resolve(root, 'src'), { recursive: true })
  if (delivery === 'source') {
    run(process.execPath, [cli, 'add', '--target', 'weapp', ...fixtureItems], root)
    await checkBasePayload(root)
    const nativePackage = await readJson(resolve(consumerRoot, 'node_modules/@varo-ui/weapp/package.json'))
    const resolverPath = nativePackage.exports['./resolver'].import
    const { VaroResolver } = await import(pathToFileURL(resolve(consumerRoot, 'node_modules/@varo-ui/weapp', resolverPath)).href)
    const resolver = VaroResolver({ root })
    for (const item of baseItems) {
      const result = resolver.resolve(`v-${item}`)
      assert.equal(result.from, `/components/ui/v-${item}`)
      assert.equal(await realpath(result.resolvedId), await realpath(resolve(root, 'src/components/ui', `v-${item}.vue`)))
    }
  }
  else {
    await write(resolve(root, 'src/package.css'), '@import "@varo-ui/weapp/style.css";\n')
    const showcase = resolve(root, 'src/components/PlatformShowcase.vue')
    let replacements = 0
    const source = (await readFile(showcase, 'utf8')).replace(/^import (\w+) from '\.\/ui\/(v-[^']+\.vue)'$/gm, (_, name, file) => {
      replacements += 1
      return name === 'VButton' || name === 'VForm'
        ? `import { ${name} } from '@varo-ui/weapp'`
        : `import ${name} from '@varo-ui/weapp/components/${file}'`
    })
    assert.equal(replacements, fixtureItems.length + 1, 'Update the package-consumer import projection when the common fixture changes')
    await write(showcase, source)
    await cp(resolve(fixtures, 'NativePackageExports.vue'), resolve(root, 'src/components/NativePackageExports.vue'))
    const pagePath = resolve(root, 'src/pages/index/index.vue')
    const page = await readFile(pagePath, 'utf8')
    assert(page.includes('<PlatformShowcase />'), 'Common native page no longer renders PlatformShowcase')
    await write(pagePath, page
      .replace('<script setup lang="ts">', `<script setup lang="ts">\nimport NativePackageExports from '../../components/NativePackageExports.vue'`)
      .replace('<PlatformShowcase />', '<view><PlatformShowcase /><NativePackageExports /></view>'))
  }
  await cp(resolve(fixtures, 'NativeSlotProvider.vue'), resolve(root, 'src/components/SlotOwnerProvider.vue'))
  await cp(resolve(fixtures, 'NativeSlotConsumer.vue'), resolve(root, 'src/components/SlotOwnerConsumer.vue'))
  await write(resolve(root, 'src/layouts/default.vue'), `${delivery === 'package' ? '<script setup lang="ts">\ndefineComponentJson({ styleIsolation: "apply-shared" })\n</script>\n' : ''}<template><view><slot /></view></template>\n`)
  const pagePath = resolve(root, 'src/pages/index/index.vue')
  const page = await readFile(pagePath, 'utf8')
  await write(pagePath, page
    .replace('<script setup lang="ts">', '<script setup lang="ts">\nimport SlotOwnerProvider from "../../components/SlotOwnerProvider.vue"\nimport SlotOwnerConsumer from "../../components/SlotOwnerConsumer.vue"\ndefinePageMeta({ layout: "default" })')
    .replace('<PlatformShowcase />', '<PlatformShowcase /><SlotOwnerProvider value="consumer"><SlotOwnerConsumer /></SlotOwnerProvider>'))
  const { output } = await compileNative(root, consumerRoot, compiler, delivery)
  await verifyNative(output, delivery)
  await verifyNativeSlotOwners(output, consumerRoot)
  console.log(`[consumers] Verified Weapp ${delivery} with the installed compiler/runtime; no IDE/device/signing claim.`)
}

async function buildCustomKit(consumerRoot, cli, target) {
  const root = await project(consumerRoot, `kit-${target}`)
  const react = target === 'weapp-react'
  const kit = resolve(fixtures, 'ui-kit')
  const items = react ? ['templates/ui-kit', 'utils/react-page'] : ['templates/ui-kit']
  const result = run(process.execPath, [cli, 'add', '--target', target, ...items], root, { capture: true })
  assert.doesNotMatch(result, /@varo-ui\/(?:weapp|react|h5)\b/)
  assert.match(result, /\bweapp-stylex\b/)
  if (target === 'h5') {
    await cp(resolve(kit, 'vite.config.mjs'), resolve(root, 'vite.config.mjs'))
    await cp(resolve(kit, 'App.vue'), resolve(root, 'src/App.vue'))
    await write(resolve(root, 'index.html'), '<!doctype html><html lang="zh"><meta name="viewport" content="width=device-width,initial-scale=1"><body><div id="app"></div><script type="module" src="/src/main.ts"></script></body></html>')
    await write(resolve(root, 'src/main.ts'), `import { createApp } from 'vue'
import App from './App.vue'
import './ui-kit.css'
createApp(App).mount('#app')
`)
    await writeJson(resolve(root, 'tsconfig.json'), {
      compilerOptions: { target: 'ES2022', module: 'ESNext', moduleResolution: 'Bundler', strict: true, skipLibCheck: true, types: ['vite/client'] },
      include: ['src/**/*.ts', 'src/**/*.vue'],
    })
    run(process.execPath, [await binary(consumerRoot, 'vue-tsc', 'vue-tsc'), '--noEmit'], root)
    run(process.execPath, [await binary(consumerRoot, 'vite', 'vite'), 'build'], root)
    // Only active stylesheets participate in the cascade, not preload hints.
    const { JSDOM } = await import('jsdom')
    const output = resolve(root, 'dist')
    const document = JSDOM.fragment(await readFile(resolve(output, 'index.html'), 'utf8'))
    const links = document.querySelectorAll('link[rel~="stylesheet"][href]:not([disabled])')
    const css = await Promise.all(Array.from(links, (link) => {
      const path = link.getAttribute('href')
      assert.match(path, /^\/[^/].*\.css$/)
      const sheet = readFile(inside(output, resolve(output, path.slice(1))), 'utf8')
      return link.media ? sheet.then(source => `@media ${link.media}{${source}}`) : sheet
    }))
    const entry = document.querySelector('script[type="module"][src]')?.getAttribute('src')
    assert.match(entry, /^\/[^/].*\.js$/, 'Missing H5 kit entry')
    await write(resolve(root, 'linked.css'), css.join('\n'))
    run(process.execPath, [resolve(kit, 'verify.mjs'), inside(output, resolve(output, entry.slice(1)))], root)
    return
  }
  assert.match(result, /\bweapp-tailwindcss\b/)
  const page = resolve(root, 'src/pages/index')
  await writeJson(resolve(root, 'project.config.json'), { projectname: `kit-${target}`, compileType: 'miniprogram', miniprogramRoot: 'dist/' })
  await cp(resolve(kit, 'weapp-vite.config.mjs'), resolve(root, 'weapp-vite.config.mjs'))
  await cp(resolve(kit, 'verify.mjs'), resolve(root, 'verify.mjs'))
  await mkdir(page, { recursive: true })
  if (react) {
    await cp(resolve(reactFixture, 'tsconfig.json'), resolve(root, 'tsconfig.json'))
    await cp(resolve(kit, 'view.tsx'), resolve(page, 'view.tsx'))
    await write(resolve(root, 'src/app.ts'), 'App({})\n')
    await writeJson(resolve(root, 'src/app.json'), { pages: ['pages/index/index'], darkmode: true })
    await write(resolve(root, 'src/app.css'), '@import \'./ui-kit.css\';\n')
    await writeJson(resolve(page, 'index.json'), {})
    await write(resolve(page, 'index.ts'), `import { createReactPage } from '../../lib/varo-react-page'
import { KitPage } from './view'
Page(createReactPage(KitPage))
`)
    run(process.execPath, [await binary(consumerRoot, 'typescript', 'tsc'), '--noEmit'], root)
  }
  else {
    await cp(resolve(kit, 'WevuApp.vue'), resolve(root, 'src/app.vue'))
    await cp(resolve(kit, 'index.vue'), resolve(page, 'index.vue'))
  }
  run(process.execPath, [await binary(consumerRoot, 'weapp-vite', 'weapp-vite'), 'build', '--config', 'weapp-vite.config.mjs'], root, {
    env: { VARO_KIT_TARGET: target },
  })
  const { styles } = await verifyNativeGraph(resolve(root, 'dist'), ['pages/index/index'])
  await write(resolve(root, 'linked.css'), styles)
  run(process.execPath, ['verify.mjs'], root)
}

async function buildReactOnDemand(consumerRoot, cli, delivery) {
  const root = await project(consumerRoot, `react-on-demand-${delivery}`)
  const local = delivery === 'source'
  for (const file of ['project.config.json', 'tsconfig.json', 'src/app.ts', 'src/pages/index/index.json']) {
    await write(resolve(root, file), await readFile(resolve(reactFixture, file)))
  }
  await writeJson(resolve(root, 'src/app.json'), { pages: ['pages/index/index'] })
  await write(resolve(root, 'weapp-vite.config.ts'), `import { defineConfig } from 'weapp-vite/config'
export default defineConfig({
  define: { window: 'undefined', process: 'undefined', setImmediate: 'undefined' },
  weapp: { srcRoot: 'src', platform: 'weapp', react: { renderMode: 'dynamic', compiler: false }, mcp: { enabled: false } },
})
`)
  const page = resolve(root, 'src/pages/index')
  const fixture = resolve(fixtures, 'react-on-demand')
  let view = await readFile(resolve(fixture, 'view.tsx'), 'utf8')
  let styles = ['button', 'list'].map(name => `@import '@varo-ui/react/styles/${name}.css';`)
  if (local) {
    run(process.execPath, [cli, 'add', '--target', 'weapp-react', 'button', 'list', 'utils/react-page', 'hooks/use-infinite-scroll'], root)
    view = rewriteModuleSpecifiers(view, 'view.tsx', specifier => specifier
      .replace('@varo-ui/react/components/', '../../components/ui/')
      .replace('@varo-ui/react/hooks/', '../../hooks/'))
    assert.doesNotMatch(view, /@varo-ui\/react/)
    const css = await readdir(resolve(root, 'src/styles'))
    styles = ['varo.css', ...css.filter(name => name !== 'varo.css').sort()].map(file => `@import './styles/${file}';`)
  }
  await write(resolve(root, 'src/app.css'), `${styles.join('\n')}\n`)
  await write(resolve(page, 'view.tsx'), view)
  await write(resolve(page, 'index.ts'), `import { createReactPage } from '${local ? '../../lib/varo-react-page' : '@varo-ui/react/page'}'
import { Inventory } from './view'
Page(createReactPage(Inventory))
`)
  await cp(resolve(fixture, 'verify.mjs'), resolve(root, 'verify.mjs'))
  run(process.execPath, [await binary(consumerRoot, 'typescript', 'tsc'), '--noEmit', '-p', 'tsconfig.json'], root)
  run(process.execPath, [await binary(consumerRoot, 'weapp-vite', 'weapp-vite'), 'build'], root)
  run(process.execPath, ['verify.mjs', `--${delivery}`], root)
}

async function buildReact(consumerRoot, cli, delivery) {
  const root = await project(consumerRoot, `react-${delivery}`)
  for (const entry of ['project.config.json', 'weapp-vite.config.ts', 'tsconfig.json', 'src', 'scripts']) {
    await cp(resolve(reactFixture, entry), resolve(root, entry), {
      recursive: true,
      filter: path => basename(path) !== 'varo-robot-operate-card'
        && (delivery !== 'source' || !isReactBlockSource(relative(reactFixture, path).split(sep).join('/'))),
    })
  }
  if (delivery === 'package') {
    await cp(resolve(consumerRoot, 'node_modules/@varo-ui/react/varo-robot-operate-card'), resolve(root, 'src/components/varo-robot-operate-card'), { recursive: true })
  }
  const catalog = await readJson(resolve(repoRoot, 'apps/docs/src/registry-catalog.json'))
  const names = Object.keys(catalog.components).filter(name => catalog.components[name].platforms.includes('weapp-react'))
  if (delivery === 'source') {
    const result = run(process.execPath, [cli, 'add', '--target', 'weapp-react', 'utils/react-page', ...reactPlaygroundBlocks, ...names], root, { capture: true })
    assert.doesNotMatch(result, /\b(?:vue|wevu|react-dom)\b/)
    const installed = await files(resolve(root, 'src'))
    assert(!installed.some(path => path.endsWith('.vue')), 'React installed Wevu source')
    const barrel = names.map(name => `export * from './${name}'`).join('\n')
    await write(resolve(root, 'src/components/ui/index.ts'), `${barrel}\n`)
    const configPath = resolve(root, 'weapp-vite.config.ts')
    const config = rewriteModuleSpecifiers(await readFile(configPath, 'utf8'), configPath, specifier =>
      specifier === '@varo-ui/react/weapp-vite' ? './src/lib/varo-react-weapp-vite.ts' : specifier)
    assert(!config.includes('@varo-ui/react'), 'Source fixture still uses the npm compiler plugin')
    await write(configPath, config)
    const pages = resolve(root, 'src/pages') + sep
    const blocks = resolve(root, 'src/components/blocks') + sep
    for (const page of installed) {
      if (!/\.tsx?$/.test(page)) { continue }
      if (page.startsWith(blocks)) {
        assert.doesNotMatch(await readFile(page, 'utf8'), /@varo-ui\/react/, `Installed block depends on npm components: ${page}`)
      }
      if (!page.startsWith(pages)) { continue }
      const local = path => relative(dirname(page), resolve(root, path)).split(sep).join('/')
      const original = await readFile(page, 'utf8')
      const source = rewriteModuleSpecifiers(original, page, (specifier) => {
        if (specifier === '@varo-ui/react') { return local('src/components/ui') }
        if (specifier === '@varo-ui/react/page') { return local('src/lib/varo-react-page') }
        if (specifier.startsWith('@varo-ui/react/hooks/')) { return local(specifier.replace('@varo-ui/react/', 'src/')) }
        return specifier
      })
      assert(!source.includes('@varo-ui/react'), `Source fixture still uses npm components: ${page}`)
      if (source !== original) { await write(page, source) }
    }
    const style = resolve(root, 'src/app.css')
    const imports = ['varo', ...names.map(name => `varo-${name}`)].map(name => `@import './styles/${name}.css';`)
    const css = (await readFile(style, 'utf8')).replace('@import \'@varo-ui/react/style.css\';', imports.join('\n'))
    assert(!css.includes('@varo-ui/react'), 'Source fixture still uses npm styles')
    await write(style, css)
    await checkBasePayload(root)
  }
  const tsc = await binary(consumerRoot, 'typescript', 'tsc')
  const compiler = await binary(consumerRoot, 'weapp-vite', 'weapp-vite')
  run(process.execPath, [tsc, '--noEmit', '-p', 'tsconfig.json'], root)
  run(process.execPath, [compiler, 'build'], root, { env: { WEAPP_ROBOT_CHAT: '0' } })
  const pages = ['pages/index/index', 'pages/saved/index']
  const { styles, templates } = await verifyNativeGraph(resolve(root, 'dist'), pages)
  assert.equal((await readJson(resolve(root, 'dist/app.json'))).plugins, undefined)
  // The layout Registry item exports VRow and VCol, not a VLayout wrapper.
  requireStyleClasses(styles, names.flatMap(name => name === 'layout' ? ['row', 'col'] : [name]))
  assert.match(styles, /\.varo-switch\.varo-state-checked\b/)
  for (const page of pages) { assert.match(templates.get(resolve(root, 'dist', page)).markup, /is="react_root"/) }
  const saved = templates.get(resolve(root, 'dist/pages/saved/index')).config
  assert.equal(saved.enablePullDownRefresh, true)
  assert.equal(saved.onReachBottomDistance, 80)
  const runtime = await readFile(resolve(root, 'dist/runtime/base.wxml'), 'utf8')
  for (const tag of ['textarea', 'slider', 'image', 'scroll-view', 'map', 'canvas', 'swiper', 'swiper-item']) {
    assert(runtime.includes(`<${tag} `), `Missing compiled React native host: ${tag}`)
  }
  assert.doesNotMatch(runtime, /<wechat-robot-chat/)
  run(process.execPath, ['scripts/verify.mjs'], root)
  run(process.execPath, [compiler, 'build'], root, { env: { WEAPP_ROBOT_CHAT: '1' } })
  run(process.execPath, ['scripts/verify-robot.mjs'], root)
  console.log(`[consumers] Verified WeChat React ${delivery} types, WXML, WXSS and headless behavior.`)
}

const a2uiOnly = process.argv.length === 3 && process.argv[2] === '--a2ui'
const reactOnly = process.argv.length === 3 && process.argv[2] === '--react'
const kitOnly = process.argv.length === 3 && process.argv[2] === '--ui-kit'
if (process.argv.length !== 2 && !a2uiOnly && !reactOnly && !kitOnly) { throw new Error('Usage: pnpm check:consumers [--a2ui|--react|--ui-kit] (build and synchronize packages first)') }
const temporaryRoot = await realpath(await mkdtemp(resolve(tmpdir(), 'varo-consumers-')))
try {
  const rootPackage = await readJson(resolve(repoRoot, 'package.json'))
  const expectedPnpm = rootPackage.packageManager.split('@')[1].split('+')[0]
  assert.equal(run(pnpm, ['--version'], repoRoot, { capture: true }).trim(), expectedPnpm)
  const directories = kitOnly
    ? ['cli', 'primitives-core']
    : a2uiOnly
      ? ['cli', 'primitives-core', 'ui-weapp', 'theme']
      : reactOnly ? ['cli', 'primitives-core', 'theme', 'ui-react'] : publicPackages
  const records = await packPackages(temporaryRoot, rootPackage, directories)
  const versions = await installedVersions()
  const consumerRoot = resolve(temporaryRoot, 'consumer')
  if (a2uiOnly) {
    const tarballs = packedDependencies(records)
    await installDependencies(consumerRoot, {
      name: 'varo-a2ui-cli-check',
      packageManager: rootPackage.packageManager,
      dependencies: { '@varo-ui/cli': tarballs['@varo-ui/cli'] },
    }, tarballs)
  }
  else if (reactOnly) {
    const names = ['@types/node', '@types/react', '@weapp-tailwindcss/merge', '@weapp-vite/react', 'clsx', 'miniprogram-api-typings', 'react', 'react-reconciler', 'typescript', 'weapp-vite']
    await installConsumer(consumerRoot, records, rootPackage, Object.fromEntries(names.map(name => [name, versions[name]])))
  }
  else {
    const { '@tanstack/ai': ai, '@tanstack/ai-client': agent, ...kitVersions } = versions
    await installConsumer(consumerRoot, records, rootPackage, kitOnly ? kitVersions : versions)
  }
  const cli = await binary(consumerRoot, '@varo-ui/cli', 'varo')
  if (!a2uiOnly && !reactOnly) {
    for (const target of ['weapp-react', 'weapp', 'h5']) { await buildCustomKit(consumerRoot, cli, target) }
  }
  if (!a2uiOnly && !kitOnly) {
    for (const delivery of ['source', 'package']) { await buildReactOnDemand(consumerRoot, cli, delivery) }
    for (const delivery of ['source', 'package']) { await buildReact(consumerRoot, cli, delivery) }
  }
  if (!reactOnly && !kitOnly) {
    await checkChatPayload(consumerRoot, cli)
    await buildA2ui(temporaryRoot, cli, records, rootPackage, versions)
  }
  if (!a2uiOnly && !reactOnly && !kitOnly) {
    const vite = await binary(consumerRoot, 'vite', 'vite')
    const vueTsc = await binary(consumerRoot, 'vue-tsc', 'vue-tsc')
    const compiler = await binary(consumerRoot, 'weapp-vite', 'weapp-vite')
    await checkProfiles(consumerRoot, cli)
    for (const delivery of ['source', 'package']) { await buildH5(consumerRoot, cli, vite, vueTsc, delivery) }
    for (const delivery of ['source', 'package']) { await buildNative(consumerRoot, cli, compiler, delivery) }
    console.log('[consumers] Seven tarballs, fresh H5/Wevu/React source and package builds, exact profiles, atomic rejection, minimal Agent payloads and A2UI headless behavior verified.')
  }
}
finally {
  await rm(temporaryRoot, { recursive: true, force: true })
}

// @vitest-environment node
import type { Buffer } from 'node:buffer'
import {
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  symlinkSync,
  utimesSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { importSpecifiers, projectFiles, relocateModuleSpecifier, rewriteModuleSpecifiers, rewriteSourceModuleSpecifiers } from './registry-artifacts.mjs'

const roots: string[] = []
const inventory = 'scripts/registry-projections.json'
const oldPath = 'packages/ui-h5/src/old.ts'
const keptPath = 'packages/ui-h5/src/kept.ts'
const newPath = 'packages/ui-h5/src/renamed.ts'
const authoredPath = 'packages/ui-h5/src/authored.ts'

function temporaryRoot() {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'varo-projections-')))
  roots.push(root)
  return root
}

function write(root: string, path: string, content: string | Buffer) {
  mkdirSync(dirname(join(root, path)), { recursive: true })
  writeFileSync(join(root, path), content)
}

function read(root: string, path: string) {
  return readFileSync(join(root, path), 'utf8')
}

function sync(root: string, files: Map<string, string>, check = false, owner = 'registry') {
  return projectFiles(files, check, { owner, projectRoot: root })
}

afterEach(() => {
  for (const root of roots.splice(0)) { rmSync(root, { recursive: true, force: true }) }
})

describe('projection module specifiers', () => {
  const block = 'src/components/blocks/example.vue'
  const relocatedBlock = 'src/blocks-lab/components/blocks/example.vue'
  const shared = 'src/components/agent-ui/types.ts'
  const destinations = new Map([
    [block, relocatedBlock],
    ['src/components/blocks/example.types.ts', 'src/blocks-lab/components/blocks/example.types.ts'],
    ['src/components/blocks/detail.vue', 'src/blocks-lab/components/blocks/detail.vue'],
    ['src/components/ui/v-button.vue', 'src/components/ui/v-button.vue'],
    ['src/lib/varo-primitives.ts', 'src/lib/varo-primitives.ts'],
    ['src/styles/varo.css', 'src/styles/varo.css'],
    [shared, shared],
  ])
  const relocate = (specifier: string) => relocateModuleSpecifier(specifier, block, destinations)

  it.each([
    ['../ui/v-button.vue', '../../../components/ui/v-button.vue'],
    ['../ui/v-button', '../../../components/ui/v-button'],
    ['../../lib/varo-primitives', '../../../lib/varo-primitives'],
    ['../../lib/varo-primitives.ts', '../../../lib/varo-primitives.ts'],
    ['../agent-ui/types', '../../../components/agent-ui/types'],
    ['../../styles/varo.css', '../../../styles/varo.css'],
    ['./example.types', './example.types'],
    ['./example.types.ts', './example.types.ts'],
    ['./detail.vue', './detail.vue'],
    ['wevu', 'wevu'],
  ])('remaps %s to %s without changing extension style', (specifier, expected) => {
    expect(relocate(specifier)).toBe(expected)
  })

  it('rewrites only static, dynamic, require and type module specifiers', () => {
    const source = [
      'import Button from "../ui/v-button.vue"',
      'export { value } from "../../lib/varo-primitives"',
      'const lazy = import("../ui/v-button.vue")',
      'const required = require("../../lib/varo-primitives.ts")',
      'type Agent = import("../agent-ui/types").Agent',
      'const text = "../ui/v-button.vue"',
      '// import Ignored from "../ui/v-button.vue"',
      '/* export * from "../../lib/varo-primitives" */',
      'const template = `../ui/v-button.vue`',
      'import { computed } from "wevu"',
    ].join('\n')
    expect(rewriteModuleSpecifiers(source, 'example.ts', relocate)).toBe([
      'import Button from "../../../components/ui/v-button.vue"',
      'export { value } from "../../../lib/varo-primitives"',
      'const lazy = import("../../../components/ui/v-button.vue")',
      'const required = require("../../../lib/varo-primitives.ts")',
      'type Agent = import("../../../components/agent-ui/types").Agent',
      'const text = "../ui/v-button.vue"',
      '// import Ignored from "../ui/v-button.vue"',
      '/* export * from "../../lib/varo-primitives" */',
      'const template = `../ui/v-button.vue`',
      'import { computed } from "wevu"',
    ].join('\n'))
    expect(rewriteSourceModuleSpecifiers(source, 'example.ts', relocate))
      .toBe(rewriteModuleSpecifiers(source, 'example.ts', relocate))
  })

  it('splices both Vue script blocks without changing template, style, prose or custom blocks', () => {
    const template = '<template><view title="../ui/v-button.vue">src/components/blocks/example.vue</view></template>'
    const style = '<style scoped>/* ../ui/v-button.vue */ .example { content: "../ui/v-button.vue"; }</style>'
    const config = '<config lang="json">{ "component": true }</config>'
    const source = [
      '<!-- import Example from "../ui/v-button.vue" -->',
      template,
      '<script setup lang="ts">',
      'import Button from "../ui/v-button.vue"',
      'const literal = "../ui/v-button.vue"',
      '// import Unchanged from "../../lib/varo-primitives"',
      '</script>',
      style,
      '<script lang="ts">',
      'export { value } from "../../lib/varo-primitives.ts"',
      'export { detail } from "./example.types"',
      '</script>',
      config,
    ].join('\r\n')
    expect(rewriteSourceModuleSpecifiers(source, block, relocate)).toBe([
      '<!-- import Example from "../ui/v-button.vue" -->',
      template,
      '<script setup lang="ts">',
      'import Button from "../../../components/ui/v-button.vue"',
      'const literal = "../ui/v-button.vue"',
      '// import Unchanged from "../../lib/varo-primitives"',
      '</script>',
      style,
      '<script lang="ts">',
      'export { value } from "../../../lib/varo-primitives.ts"',
      'export { detail } from "./example.types"',
      '</script>',
      config,
    ].join('\r\n'))
  })

  it('retains unchanged shared imports and resolves shared callers through the complete map', () => {
    expect(relocateModuleSpecifier('../ui/../ui/v-button.vue', shared, destinations)).toBe('../ui/../ui/v-button.vue')
    expect(relocateModuleSpecifier('../blocks/example.vue', shared, destinations)).toBe('../../blocks-lab/components/blocks/example.vue')
    expect(() => relocate('../ui/missing.vue')).toThrow('import is not owned by its Registry closure')
    expect(() => relocateModuleSpecifier('./example.types', 'missing.ts', destinations)).toThrow('Missing projection destination')
  })

  it('keeps existing extracted Vue-script callers and rejects malformed SFC input', () => {
    expect(importSpecifiers('import Button from "../ui/v-button.vue"', block)).toEqual(['../ui/v-button.vue'])
    expect(() => rewriteSourceModuleSpecifiers('<script setup>import "./example.types"', block, relocate)).toThrow()
  })
})

describe('generated projection reconciliation', () => {
  it.each(['remove', 'rename'])('rejects a %s in check mode and safely reconciles the generated tree', async (operation) => {
    const root = temporaryRoot()
    await sync(root, new Map([[oldPath, 'original output\n'], [keptPath, 'previous version\n']]))
    write(root, authoredPath, 'authored neighbor\n')
    const inventoryBefore = read(root, inventory)
    utimesSync(join(root, inventory), 1234567890, 1234567890)
    const inventoryTime = statSync(join(root, inventory), { bigint: true }).mtimeNs
    const current = new Map([[keptPath, 'updated version\n']])
    if (operation === 'rename') { current.set(newPath, 'original output\n') }

    await expect(sync(root, current, true)).rejects.toThrow(`${oldPath} (obsolete)`)
    expect(read(root, oldPath)).toBe('original output\n')
    expect(read(root, keptPath)).toBe('previous version\n')
    expect(read(root, inventory)).toBe(inventoryBefore)
    expect(statSync(join(root, inventory), { bigint: true }).mtimeNs).toBe(inventoryTime)
    expect(existsSync(join(root, newPath))).toBe(false)

    await sync(root, current)
    expect(existsSync(join(root, oldPath))).toBe(false)
    expect(read(root, keptPath)).toBe('updated version\n')
    expect(read(root, authoredPath)).toBe('authored neighbor\n')
    if (operation === 'rename') { expect(read(root, newPath)).toBe('original output\n') }
    await expect(sync(root, current, true)).resolves.toBe(0)

    const cleanRoot = temporaryRoot()
    await sync(cleanRoot, new Map([...current].reverse()))
    expect(read(root, inventory)).toBe(read(cleanRoot, inventory))
    for (const path of current.keys()) { expect(read(root, path)).toBe(read(cleanRoot, path)) }
  })

  it.each([false, true])('preserves modified obsolete output and all planned mutations (check=%s)', async (check) => {
    const root = temporaryRoot()
    const unchangedStale = 'packages/ui-h5/src/safe-stale.ts'
    await sync(root, new Map([[unchangedStale, 'safe deletion\n'], [oldPath, 'generated\n'], [keptPath, 'previous\n']]))
    write(root, oldPath, 'local customization\n')
    write(root, authoredPath, 'authored neighbor\n')
    const inventoryBefore = read(root, inventory)

    await expect(sync(root, new Map([[keptPath, 'replacement\n'], [newPath, 'new\n']]), check))
      .rejects
      .toThrow(/Obsolete projection was locally modified/)
    expect(read(root, unchangedStale)).toBe('safe deletion\n')
    expect(read(root, oldPath)).toBe('local customization\n')
    expect(read(root, keptPath)).toBe('previous\n')
    expect(read(root, authoredPath)).toBe('authored neighbor\n')
    expect(read(root, inventory)).toBe(inventoryBefore)
    expect(existsSync(join(root, newPath))).toBe(false)
  })

  it('reports changed and missing projections without repairing them in check mode', async () => {
    const root = temporaryRoot()
    const files = new Map([[oldPath, 'first\n'], [keptPath, 'second\n']])
    await sync(root, files)
    write(root, oldPath, 'changed locally\n')
    rmSync(join(root, keptPath))
    const inventoryBefore = read(root, inventory)

    await expect(sync(root, files, true)).rejects.toThrow(oldPath)
    expect(read(root, oldPath)).toBe('changed locally\n')
    expect(existsSync(join(root, keptPath))).toBe(false)
    expect(read(root, inventory)).toBe(inventoryBefore)
    await sync(root, files)
    expect(read(root, oldPath)).toBe('first\n')
    expect(read(root, keptPath)).toBe('second\n')
  })

  it.each(['authored neighbor\n', 'generated replacement\n'])('does not claim a newly mapped authored file, even with matching bytes (%j)', async (authored) => {
    const root = temporaryRoot()
    await sync(root, new Map([[oldPath, 'stale\n'], [keptPath, 'previous\n']]))
    write(root, authoredPath, authored)
    const inventoryBefore = read(root, inventory)

    await expect(sync(root, new Map([[keptPath, 'replacement\n'], [authoredPath, 'generated replacement\n']])))
      .rejects
      .toThrow(/Unowned projection/)
    expect(read(root, oldPath)).toBe('stale\n')
    expect(read(root, keptPath)).toBe('previous\n')
    expect(read(root, authoredPath)).toBe(authored)
    expect(read(root, inventory)).toBe(inventoryBefore)
  })

  it('keeps other owners and authored renderer files outside deletion ownership', async () => {
    const root = temporaryRoot()
    const style = 'packages/ui-h5/src/style.css'
    const renderer = 'registry/components/example/h5.ts'
    await sync(root, new Map([[style, '.generated {}\n']]), false, 'styles')
    await sync(root, new Map([[keptPath, 'component\n']]))
    const inventoryBefore = read(root, inventory)
    write(root, renderer, 'authored renderer\n')
    await sync(root, new Map([[renderer, 'updated imports and authored renderer\n']]), false, 'component-styles')
    await sync(root, new Map(), false, 'component-styles')
    expect(read(root, renderer)).toBe('updated imports and authored renderer\n')
    expect(read(root, inventory)).toBe(inventoryBefore)

    await sync(root, new Map(), false, 'styles')
    expect(existsSync(join(root, style))).toBe(false)
    expect(read(root, keptPath)).toBe('component\n')
    expect(read(root, renderer)).toBe('updated imports and authored renderer\n')
    await expect(sync(root, new Map([[keptPath, 'component\n']]), true)).resolves.toBe(0)
  })

  it.each(['lib/retail.local.ts', 'components/ui/date-utils.local.ts', 'components/ui/calendar.tsx', 'components/blocks/local-summary.tsx', 'components/blocks/retail-receipt-local.tsx'])(
    'does not claim a React playground neighbor: %s',
    async (path) => {
      const root = temporaryRoot()
      const helper = path.startsWith('components/ui/') ? 'apps/playground-react/src/components/ui/date-utils.ts' : 'apps/playground-react/src/lib/retail.ts'
      const block = 'apps/playground-react/src/components/blocks/retail-receipt.tsx'
      const neighbor = `apps/playground-react/src/${path}`
      await sync(root, new Map([[helper, 'contracts\n'], [block, 'receipt\n']]))
      write(root, neighbor, 'authored\n')
      await expect(sync(root, new Map([[neighbor, 'other source\n']]))).rejects.toThrow(/outside registry ownership/)
      expect(read(root, helper)).toBe('contracts\n')
      expect(read(root, block)).toBe('receipt\n')
      expect(read(root, neighbor)).toBe('authored\n')
    },
  )

  it('relocates native Block ownership without claiming its authored subpackage neighbors', async () => {
    const root = temporaryRoot()
    const oldBlock = 'apps/playground-weapp/src/components/blocks/example.vue'
    const newBlock = 'apps/playground-weapp/src/blocks-lab/components/blocks/example.vue'
    const shared = 'apps/playground-weapp/src/components/ui/v-button.vue'
    const page = 'apps/playground-weapp/src/blocks-lab/application/index.vue'
    await sync(root, new Map([[oldBlock, 'generated block\n'], [shared, 'shared UI\n']]))
    write(root, page, 'authored page\n')
    const current = new Map([[newBlock, 'relocated block\n'], [shared, 'shared UI\n']])

    await expect(sync(root, current, true)).rejects.toThrow(`${oldBlock} (obsolete)`)
    expect(existsSync(join(root, newBlock))).toBe(false)
    expect(read(root, oldBlock)).toBe('generated block\n')
    await sync(root, current)
    expect(existsSync(join(root, oldBlock))).toBe(false)
    expect(read(root, newBlock)).toBe('relocated block\n')
    expect(read(root, shared)).toBe('shared UI\n')
    expect(read(root, page)).toBe('authored page\n')
    expect(Object.keys(JSON.parse(read(root, inventory)).owners.registry).sort()).toEqual([...current.keys()].sort())
    await expect(sync(root, current, true)).resolves.toBe(0)
  })

  it.each(['modified original', 'authored destination'])('rejects a native Block relocation with %s before any mutation', async (conflict) => {
    const root = temporaryRoot()
    const oldBlock = 'apps/playground-weapp/src/components/blocks/example.vue'
    const newBlock = 'apps/playground-weapp/src/blocks-lab/components/blocks/example.vue'
    await sync(root, new Map([[oldBlock, 'generated block\n']]))
    const conflictingPath = conflict === 'modified original' ? oldBlock : newBlock
    write(root, conflictingPath, 'local customization\n')
    const inventoryBefore = read(root, inventory)

    await expect(sync(root, new Map([[newBlock, 'relocated block\n']]))).rejects.toThrow(
      conflict === 'modified original' ? /Obsolete projection was locally modified/ : /Unowned projection/,
    )
    expect(read(root, conflictingPath)).toBe('local customization\n')
    expect(read(root, inventory)).toBe(inventoryBefore)
    if (conflict === 'modified original') { expect(existsSync(join(root, newBlock))).toBe(false) }
    else { expect(read(root, oldBlock)).toBe('generated block\n') }
  })

  it.each([
    '../outside.ts',
    '/absolute.ts',
    'C:\\outside.ts',
    'packages/ui-h5/src/../outside.ts',
    'packages/ui-h5/src//aliased.ts',
    'README.md',
    'packages/ui-h5/src/style.css',
    'apps/playground-weapp/src/blocks-lab/application/index.vue',
    'apps/playground-weapp/src/blocks-lab/components/ui/v-button.vue',
    'apps/playground-weapp/src/blocks-lab/components/blocks-other/example.vue',
    'apps/playground-h5/src/blocks-lab/components/blocks/example.vue',
  ])('rejects an unsafe or differently owned destination %s before mutation', async (unsafe) => {
    const root = temporaryRoot()
    await expect(sync(root, new Map([[keptPath, 'must not be written\n'], [unsafe, 'unsafe\n']])))
      .rejects
      .toThrow(/Invalid projection path|outside registry ownership/)
    expect(existsSync(join(root, keptPath))).toBe(false)
    expect(existsSync(join(root, inventory))).toBe(false)
  })

  it.each([
    ['packages/ui-h5/src/conflict', 'packages/ui-h5/src/conflict/child.ts'],
    ['packages/ui-h5/src/Case.ts', 'packages/ui-h5/src/case.ts'],
  ])('rejects conflicting planned paths %s and %s before mutation', async (first, second) => {
    const root = temporaryRoot()
    await expect(sync(root, new Map([[first, 'first\n'], [second, 'second\n']])))
      .rejects
      .toThrow(/Conflicting projection paths/)
    expect(existsSync(join(root, first))).toBe(false)
    expect(existsSync(join(root, second))).toBe(false)
    expect(existsSync(join(root, inventory))).toBe(false)
  })

  it.each(['../outside.ts', 'registry/components/authored.vue'])('rejects an unsafe previous ownership path %s before mutation', async (unsafe) => {
    const container = temporaryRoot()
    const root = join(container, 'project')
    mkdirSync(root)
    await sync(root, new Map([[oldPath, 'generated\n'], [keptPath, 'previous\n']]))
    write(container, 'outside.ts', 'generated\n')
    write(root, 'registry/components/authored.vue', 'generated\n')
    const metadata = JSON.parse(read(root, inventory))
    metadata.owners.registry[unsafe] = metadata.owners.registry[oldPath]
    write(root, inventory, `${JSON.stringify(metadata)}\n`)
    const inventoryBefore = read(root, inventory)

    await expect(sync(root, new Map([[keptPath, 'replacement\n']])))
      .rejects
      .toThrow(/Invalid projection path|outside registry ownership/)
    expect(read(container, 'outside.ts')).toBe('generated\n')
    expect(read(root, 'registry/components/authored.vue')).toBe('generated\n')
    expect(read(root, oldPath)).toBe('generated\n')
    expect(read(root, keptPath)).toBe('previous\n')
    expect(read(root, inventory)).toBe(inventoryBefore)
  })

  it.each(['destination', 'ancestor', 'obsolete', 'obsolete-ancestor', 'inventory'])('rejects a %s symlink without changing any output or external file', async (boundary) => {
    const root = temporaryRoot()
    const outside = temporaryRoot()
    const unsafePath = 'packages/ui-h5/src/nested/output.ts'
    await sync(root, new Map([[keptPath, 'previous\n'], [unsafePath, 'generated\n']]))
    write(outside, 'output.ts', 'external\n')
    let link: string
    const current = new Map([[keptPath, 'replacement\n']])
    if (boundary === 'inventory') {
      write(outside, 'inventory.json', read(root, inventory))
      link = join(root, inventory)
      rmSync(link)
      symlinkSync(join(outside, 'inventory.json'), link)
    }
    else if (boundary === 'ancestor' || boundary === 'obsolete-ancestor') {
      link = dirname(join(root, unsafePath))
      rmSync(link, { recursive: true })
      symlinkSync(outside, link, 'dir')
      if (boundary === 'ancestor') { current.set(unsafePath, 'replacement\n') }
    }
    else {
      link = join(root, unsafePath)
      rmSync(link)
      symlinkSync(join(outside, 'output.ts'), link)
      if (boundary === 'destination') { current.set(unsafePath, 'replacement\n') }
    }
    const inventoryBefore = read(root, inventory)

    await expect(sync(root, current)).rejects.toThrow(/symlink/)
    expect(read(root, keptPath)).toBe('previous\n')
    expect(read(outside, 'output.ts')).toBe('external\n')
    expect(lstatSync(link).isSymbolicLink()).toBe(true)
    expect(read(root, inventory)).toBe(inventoryBefore)
  })
})

import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { installRegistryItems } from '../src/index'

const workspaceRoot = resolve(__dirname, '../../..')
const registryRoot = join(workspaceRoot, 'registry')
const projects: string[] = []

afterEach(() => {
  for (const project of projects.splice(0)) {
    rmSync(project, { recursive: true, force: true })
  }
})

describe.each(['h5', 'weapp'] as const)('Agent source units for %s', (target) => {
  it('installs chat without unrelated workspace, RAG or advanced payload', () => {
    const projectRoot = mkdtempSync(join(tmpdir(), 'varo-agent-chat-'))
    projects.push(projectRoot)
    execFileSync(process.execPath, [
      join(workspaceRoot, 'packages/cli/src/index.ts'),
      'add',
      '--registry',
      registryRoot,
      '--target',
      target,
      'blocks/agent-chat',
    ], { cwd: projectRoot, encoding: 'utf8' })

    const directory = join(projectRoot, 'src/components/agent-ui')
    const files = readdirSync(directory)
    expect(files).toContain(target === 'h5' ? 'conversation.ts' : 'AgentEventRenderer.vue')
    expect(files.includes('AgentToolCallGroup.vue')).toBe(target === 'weapp')
    expect(files.filter(file => /DecisionCard|ContextMeter|RunControls|MessageQueue|SlashCommands|VoiceNote|RunTree|Checkpoint|AwaySummary|ArtifactReview|MemoryPanel|GenerativeUI/.test(file))).toEqual([])
    expect(files).toContain('presentation.ts')
    expect(files).not.toContain('index.ts')
    expect(files.filter(file => /advanced|workspace|rag|file-diff|FileDiff|FineTune|supplemental/i.test(file))).toEqual([])
    expect(existsSync(join(projectRoot, 'src/components/blocks/agent-chat.vue'))).toBe(true)
    expect(existsSync(join(projectRoot, 'src/styles/varo-agent.css'))).toBe(true)
  })

  it.each([
    ['agent-context-meter', ['AgentContextMeter.vue']],
    ['agent-run-controls', ['AgentMessageQueue.vue', 'AgentRunControls.vue']],
    ['agent-slash-commands', ['AgentSlashCommands.vue']],
    ['agent-voice-note', ['AgentVoiceNote.vue']],
    ['agent-run-tree', ['AgentRunTree.vue']],
    ['agent-checkpoint', ['AgentCheckpoint.vue']],
    ['agent-away-summary', ['AgentAwaySummary.vue']],
    ['agent-artifact-review', ['AgentArtifactReview.vue']],
    ['agent-memory-panel', ['AgentMemoryPanel.vue']],
    ['agent-generative-ui', ['AgentGenerativeUI.vue']],
  ] as const)('installs %s without pulling in the suite', async (unit, entries) => {
    const projectRoot = mkdtempSync(join(tmpdir(), 'varo-agent-unit-'))
    projects.push(projectRoot)
    await installRegistryItems([`components/${unit}`], { projectRoot, registryRoot, target })
    const files = readdirSync(join(projectRoot, 'src/components/agent-ui'))
    for (const entry of entries) { expect(files).toContain(entry) }
    expect(files).toContain(`${unit}.types.ts`)
    expect(files).not.toContain('index.ts')
    expect(files).not.toContain('AgentDecisionCard.vue')
    expect(files.includes(target === 'h5' ? 'conversation.ts' : 'AgentComposer.vue')).toBe(unit === 'agent-slash-commands')
  })

  it('installs the task center with its own inbox and summary but no conversation runtime', async () => {
    const projectRoot = mkdtempSync(join(tmpdir(), 'varo-task-center-'))
    projects.push(projectRoot)
    const plan = await installRegistryItems(['blocks/agent-task-center'], { projectRoot, registryRoot, target })
    const components = join(projectRoot, 'src/components')
    for (const entry of ['blocks/agent-task-center.vue', 'blocks/agent-inbox.vue', 'agent-ui/AgentAwaySummary.vue']) {
      expect(existsSync(join(components, entry)), entry).toBe(true)
    }
    expect(plan.dependencies.some(name => /^@(?:tanstack\/ai|varo-ui\/ai)/.test(name))).toBe(false)
    expect(existsSync(join(components, 'agent-ui/AgentVoiceNote.vue'))).toBe(false)
    expect(existsSync(join(components, 'agent-ui/presentation.ts'))).toBe(false)
  })

  it.each([
    ['agent-side-question', 'blocks/agent-assistant-sheet.vue', 'agent-ui/AgentArtifactReview.vue'],
    ['agent-artifact-workspace', 'agent-ui/AgentArtifactReview.vue', 'blocks/agent-chat.vue'],
  ])('installs %s with its renderer but not unrelated workspaces', async (unit, required, unrelated) => {
    const projectRoot = mkdtempSync(join(tmpdir(), 'varo-agent-block-'))
    projects.push(projectRoot)
    await installRegistryItems([`blocks/${unit}`], { projectRoot, registryRoot, target })
    const components = join(projectRoot, 'src/components')
    expect(existsSync(join(components, `blocks/${unit}.vue`))).toBe(true)
    expect(existsSync(join(components, required))).toBe(true)
    expect(existsSync(join(components, unrelated))).toBe(false)
    const renderers = unit === 'agent-artifact-workspace'
      ? target === 'h5' ? ['agent-ui/supplemental.ts', 'agent-ui/advanced.ts'] : ['agent-ui/AgentArtifact.vue', 'agent-ui/AgentFileDiff.vue']
      : ['blocks/agent-chat.vue', 'blocks/agent-assistant-sheet.types.ts']
    for (const file of renderers) { expect(existsSync(join(components, file)), file).toBe(true) }
    expect(existsSync(join(components, 'agent-ui/index.ts'))).toBe(false)
    expect(existsSync(join(components, 'agent-a2ui'))).toBe(false)
  })

  it('installs the full suite together with its leaves without destination conflicts', async () => {
    const projectRoot = mkdtempSync(join(tmpdir(), 'varo-agent-suite-'))
    projects.push(projectRoot)
    const plan = await installRegistryItems([
      'components/agent-ui',
      'components/agent-conversation',
      'components/agent-workspace',
      'components/agent-advanced',
      'components/agent-rag',
      'components/agent-context-meter',
      'components/agent-run-controls',
      'components/agent-slash-commands',
      'components/agent-decision',
      'components/agent-artifact-review',
      'components/agent-memory-panel',
      'components/agent-generative-ui',
      'blocks/agent-side-question',
      'blocks/agent-artifact-workspace',
      'blocks/agent-task-center',
    ], { projectRoot, registryRoot, target })

    expect(plan.dependencies.filter(name => name.startsWith('@tanstack/ai-client'))).toEqual([
      expect.stringMatching(/^@tanstack\/ai-client@\^?\d+\.\d+\.\d+$/),
    ])
    const destinations = plan.files.map(file => file.to)
    expect(destinations).toEqual([...new Set(destinations)])
    const expected = target === 'h5'
      ? ['index.ts', 'conversation.ts', 'workspace.ts', 'advanced.ts', 'supplemental.ts', 'AgentRagPipeline.vue']
      : ['index.ts', 'AgentEventRenderer.vue', 'AgentTaskRunner.vue', 'AgentFileDiff.vue', 'AgentFineTune.vue', 'AgentRagPipeline.vue']
    for (const file of [...expected, 'AgentDecisionCard.vue', 'AgentContextMeter.vue', 'AgentRunControls.vue', 'AgentMessageQueue.vue', 'AgentSlashCommands.vue', 'AgentVoiceNote.vue', 'AgentRunTree.vue', 'AgentCheckpoint.vue', 'AgentAwaySummary.vue', 'AgentArtifactReview.vue', 'AgentMemoryPanel.vue', 'AgentGenerativeUI.vue']) {
      expect(existsSync(join(projectRoot, 'src/components/agent-ui', file)), file).toBe(true)
    }
  })
})

it.each(['h5', 'weapp'] as const)('installs %s Inbox with Decision but without chat or the SDK', async (target) => {
  const projectRoot = mkdtempSync(join(tmpdir(), 'varo-agent-inbox-'))
  projects.push(projectRoot)
  const plan = await installRegistryItems(['components/agent-decision', 'blocks/agent-inbox'], { projectRoot, registryRoot, target })
  expect(existsSync(join(projectRoot, 'src/components/agent-ui/AgentDecisionCard.vue'))).toBe(true)
  expect(existsSync(join(projectRoot, 'src/components/blocks/agent-inbox.vue'))).toBe(true)
  expect(existsSync(join(projectRoot, 'src/components/agent-ui/AgentEventRenderer.vue'))).toBe(false)
  expect(plan.dependencies.some(name => name.startsWith('@tanstack/ai-client'))).toBe(false)
  expect(plan.dependencies).not.toContain('@varo-ui/ai')
})

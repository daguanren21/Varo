// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { OnboardingFlowProps } from '../src/components/blocks/onboarding-flow'
import type { OnboardingIntent } from '../src/components/blocks/onboarding-flow-actions'
import { createReactMiniProgramRoot, View } from '@weapp-vite/react'
import { expect, it, onTestFinished, vi } from 'vitest'
import { OnboardingFlow } from '../src/components/blocks/onboarding-flow'
import { canNavigateOnboarding } from '../src/components/blocks/onboarding-flow-actions'

const first = { id: 'private:trip', title: '设置行程', description: '输入目的地和天数', canContinue: true }
const last = { id: 'private:save', title: '保存清单', description: '确认后再保存', canContinue: true }

function text(node: SerializedHostNode): string { return node.v ?? node.cn?.map(text).join('') ?? '' }
function depth(node: SerializedHostNode): number { return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0 }

function onboarding() {
  const root = createReactMiniProgramRoot({ setData: vi.fn() })
  onTestFinished(() => root.unmount())
  const parent = vi.fn()
  const onIntent = vi.fn<(intent: OnboardingIntent) => void>()
  function panel() { return root.getSnapshot().cn[0].cn![0] }
  function render(props: Partial<OnboardingFlowProps> = {}) {
    root.render(<View onTap={parent}><OnboardingFlow steps={[first, last]} position={0} onIntent={onIntent} {...props} /></View>)
    const nodes = [panel()]
    for (const node of nodes) { if (node.cn) { nodes.push(...node.cn) } }
    const part = (name: string) => nodes.find(node => node.cl?.split(' ').includes(`varo-wizard__${name}`))!
    return {
      previous: part('previous'),
      next: part('next'),
      finish: part('finish'),
      close: part('close'),
      progress: part('progress'),
      empty: part('empty'),
    }
  }
  function tap(...targets: SerializedHostNode[]) {
    for (const { sid } of targets) { root.dispatchEvent({ type: 'tap', currentTarget: { dataset: { sid } }, detail: {} }) }
  }
  return { render, tap, panel, onIntent, parent }
}

it('reports the displayed step without advancing, closing or bubbling taps to the parent', () => {
  const { render, tap, panel, onIntent, parent } = onboarding()
  const start = render({ error: '请再次确认' })
  expect(panel().cl?.split(' ')).toContain('varo-onboarding-flow')
  expect(depth(panel())).toBeLessThanOrEqual(4)
  expect(text(panel())).toContain('使用说明')
  expect(text(panel())).toContain('请再次确认')
  expect(text(start.progress)).toMatch(/1.*2/)
  expect(JSON.stringify(panel())).not.toContain('private:')
  tap(start.next.cn![0])
  expect(text(panel())).toContain(first.description)
  expect(text(panel())).not.toContain(last.description)

  const end = render({ position: 1, title: '快速入门', finishText: '我知道了', closeText: '返回设置' })
  expect(depth(panel())).toBeLessThanOrEqual(4)
  expect(text(panel())).toContain('快速入门')
  expect(text(end.finish)).toBe('我知道了')
  expect(text(end.close)).toBe('返回设置')
  tap(start.next, start.close, end.previous.cn![0], end.finish.cn![0], end.close.cn![0])
  expect(text(panel())).toContain(last.description)
  expect(onIntent.mock.calls).toEqual([
    [{ action: 'next', position: 0, stepId: first.id }],
    [{ action: 'back', position: 1, stepId: last.id }],
    [{ action: 'finish', position: 1, stepId: last.id }],
    [{ action: 'close', position: 1, stepId: last.id }],
  ])
  expect(parent).not.toHaveBeenCalled()
})

it.each(['busy', 'disabled'] as const)('allows only close during %s and rejects queued taps after unlock', (lock) => {
  const { render, tap, onIntent, parent } = onboarding()
  const initial = render({ position: 1 })
  const locked = render({ position: 1, [lock]: true })
  expect(locked.previous.p?.disabled).toBe(true)
  expect(locked.finish.p?.disabled).toBe(true)
  tap(initial.previous, initial.finish, locked.previous, locked.finish, locked.close.cn![0])
  const active = render({ position: 1 })
  tap(initial.finish, locked.finish, locked.previous, active.finish)
  expect(onIntent.mock.calls).toEqual([
    [{ action: 'close', position: 1, stepId: last.id }],
    [{ action: 'finish', position: 1, stepId: last.id }],
  ])
  expect(parent).not.toHaveBeenCalled()
})

it.each([
  { steps: [], position: 0 },
  { steps: [first], position: -1 },
  { steps: [first], position: 1 },
  { steps: [first], position: 0.5 },
])('offers only close with no step identity for unavailable position %#', ({ steps, position }) => {
  const { render, tap, panel, onIntent } = onboarding()
  const empty = render({ steps, position, busy: true })
  expect(depth(panel())).toBeLessThanOrEqual(4)
  expect(text(empty.empty)).toBeTruthy()
  expect(text(panel())).not.toContain(first.description)
  expect(empty.previous).toBeUndefined()
  expect(empty.next).toBeUndefined()
  expect(empty.finish).toBeUndefined()
  tap(empty.close.cn![0])
  expect(onIntent).toHaveBeenCalledExactlyOnceWith({ action: 'close', position, stepId: '' })
})

it('fails closed in the shared guard when service grants are not boolean', () => {
  // @ts-expect-error Malformed service grants must be rejected in every renderer.
  const invalid: OnboardingFlowProps['steps'] = [{ ...first, canContinue: 'false' }, { ...last, canContinue: 1 }]
  expect(canNavigateOnboarding(invalid, 0, 'next')).toBe(false)
  expect(canNavigateOnboarding(invalid, 1, 'finish')).toBe(false)
  expect(canNavigateOnboarding(invalid, 1, 'back')).toBe(true)
  expect(canNavigateOnboarding(invalid, 1, 'close', true)).toBe(true)
})

it('requires a boolean grant for next and finish but not for back or close', () => {
  const { render, tap, onIntent } = onboarding()
  // @ts-expect-error A truthy string from a service is not a grant.
  const start = render({ steps: [{ ...first, canContinue: 'false' }, last] })
  expect(start.next.p?.disabled).toBe(true)
  tap(start.next)
  const end = render({ steps: [first, { ...last, canContinue: false }], position: 1 })
  expect(end.finish.p?.disabled).toBe(true)
  tap(end.finish.cn![0], end.previous, end.close)
  expect(onIntent.mock.calls).toEqual([
    [{ action: 'back', position: 1, stepId: last.id }],
    [{ action: 'close', position: 1, stepId: last.id }],
  ])
})

it('rejects in-place changes before render and retires stale actions even under the same step IDs', () => {
  const { render, tap, onIntent } = onboarding()
  const toJSON = vi.fn(() => 'same')
  const steps = [{ ...first, toJSON }, { ...last, toJSON }]
  const initial = render({ steps })
  steps[0].canContinue = false
  tap(initial.next)
  const revoked = render({ steps })
  steps[0].canContinue = true
  const restored = render({ steps })
  tap(initial.next, revoked.next)
  steps[0].description = '请先核对目的地'
  tap(restored.next)
  const revised = render({ steps })
  tap(restored.next, restored.close, revised.next)
  expect(onIntent).toHaveBeenCalledExactlyOnceWith({ action: 'next', position: 0, stepId: first.id })
  expect(toJSON).not.toHaveBeenCalled()
})

it('does not expose interactive navigation without an intent owner', () => {
  const { render, tap, onIntent } = onboarding()
  const before = render()
  const unowned = render({ onIntent: undefined })
  expect(unowned.next.p?.disabled).toBe(true)
  expect(unowned.close).toBeUndefined()
  tap(before.next, before.close, unowned.next)
  render()
  tap(before.next, unowned.next)
  expect(onIntent).not.toHaveBeenCalled()
})

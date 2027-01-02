// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { StatusTimelineProps } from '../src/components/blocks/status-timeline'
import type { TimelineEntry, TimelineIntent } from '../src/components/blocks/status-timeline-actions'
import { createReactMiniProgramRoot, View } from '@weapp-vite/react'
import { expect, it, onTestFinished, vi } from 'vitest'
import { StatusTimeline } from '../src/components/blocks/status-timeline'

const failed: TimelineEntry = {
  id: 'private-id',
  title: '核对金额',
  detail: '上次试算未完成',
  timeLabel: '上一笔',
  status: 'error',
  statusLabel: '失败',
  canRetry: true,
  canDetail: true,
}

function history() {
  const root = createReactMiniProgramRoot({ setData: vi.fn() })
  onTestFinished(() => root.unmount())
  const outside = vi.fn()
  const onIntent = vi.fn<(intent: TimelineIntent) => void>()
  function show(entry: Partial<TimelineEntry> = {}, props: Partial<StatusTimelineProps> = {}) {
    root.render(<View onTap={outside}><StatusTimeline entries={[{ ...failed, ...entry }]} onIntent={onIntent} {...props} /></View>)
    const nodes = [...root.getSnapshot().cn]
    for (const node of nodes) { if (node.cn) { nodes.push(...node.cn) } }
    return nodes.filter(node => node.nn === 'button')
  }
  function tap(...targets: SerializedHostNode[]) {
    for (const { sid } of targets) { root.dispatchEvent({ type: 'tap', currentTarget: { dataset: { sid } }, detail: {} }) }
  }
  return { show, tap, outside, onIntent }
}

it('emits only the authorized intent for the current record, even while a list error is visible', () => {
  const { show, tap, onIntent, outside } = history()
  const [retry, detail] = show({}, { error: '未能刷新记录' })
  tap(detail.cn![0], retry)
  expect(onIntent.mock.calls).toEqual([[{ id: failed.id, action: 'detail' }], [{ id: failed.id, action: 'retry' }]])
  const [blocked, inspect] = show({ status: 'complete', id: 'next' })
  tap(blocked, inspect, detail, retry)
  expect(onIntent.mock.calls.slice(2)).toEqual([[{ id: 'next', action: 'detail' }]])
  expect(show({ canDetail: false, canRetry: false })).toEqual([])
  expect(show({}, { onIntent: undefined })).toEqual([])
  expect(outside).not.toHaveBeenCalled()
})

it.each([
  ['busy', { busy: true }, {}],
  ['row disabled', { disabled: true }, {}],
  ['disabled', {}, { disabled: true }],
  ['loading', {}, { loading: true }],
  ['withdrawn permissions', { canRetry: false, canDetail: false }, {}],
] as const)('does not replay taps after %s', (_, entry, props) => {
  const { show, tap, onIntent, outside } = history()
  const before = show()
  const locked = show(entry, props)
  tap(...locked, ...before)
  const resumed = show()
  tap(...before, ...locked)
  expect(onIntent).not.toHaveBeenCalled()
  expect(outside).not.toHaveBeenCalled()
  tap(...resumed)
  expect(onIntent.mock.calls).toEqual([[{ id: failed.id, action: 'retry' }], [{ id: failed.id, action: 'detail' }]])
})

it('retires both old requests when a new calculation uses the same ID', () => {
  const { show, tap, onIntent } = history()
  const before = show()
  const replacement = show({ detail: '第二次试算未完成' })
  tap(...before)
  const restored = show()
  tap(...before, ...replacement)
  expect(onIntent).not.toHaveBeenCalled()
  tap(restored[0])
  expect(onIntent.mock.calls).toEqual([[{ id: failed.id, action: 'retry' }]])
})

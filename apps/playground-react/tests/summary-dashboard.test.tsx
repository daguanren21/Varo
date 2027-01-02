// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { SummaryDashboardProps } from '../src/components/blocks/summary-dashboard'
import type { SummaryIntent } from '../src/components/blocks/summary-dashboard-actions'
import { createReactMiniProgramRoot, View } from '@weapp-vite/react'
import { act } from 'react'
import { expect, it, onTestFinished, vi } from 'vitest'
import { SummaryDashboard } from '../src/components/blocks/summary-dashboard'

const periods = [{ id: 'private:all', label: '全部' }, { id: 'private:week', label: '本周' }, { id: 'old', label: '归档', disabled: true }]
const metrics = [{ id: 'orders', label: '订单', value: '0 笔', context: '未付款' }]
const summaries = [{ id: 'last', title: '上次更新', detail: '本地\n08:00' }]

function text(node: SerializedHostNode): string { return node.v ?? node.cn?.map(text).join('') ?? '' }
function depth(node: SerializedHostNode): number { return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0 }

function setup() {
  const root = createReactMiniProgramRoot({ setData: vi.fn() })
  onTestFinished(() => root.unmount())
  const parent = vi.fn()
  const onIntent = vi.fn<(request: SummaryIntent) => void>()
  function update(props: Partial<SummaryDashboardProps>) {
    root.render(
      <View onTap={parent}>
        <SummaryDashboard
          metrics={metrics}
          summaries={summaries}
          periods={periods}
          period={periods[0].id}
          onIntent={onIntent}
          error="更新失败"
          canRetry
          {...props}
        />
      </View>,
    )
  }
  function render(props: Partial<SummaryDashboardProps> = {}) {
    update(props)
    const panel = root.getSnapshot().cn[0].cn![0]
    const nodes = [panel]
    for (const node of nodes) { if (node.cn) { nodes.push(...node.cn) } }
    const parts = (name: string) => nodes.filter(node => node.cl?.split(' ').includes(`varo-summary-dashboard__${name}`))
    return { panel, choices: parts('period'), retry: parts('retry')[0] }
  }
  function tap(...targets: SerializedHostNode[]) {
    for (const { sid } of targets) { root.dispatchEvent({ type: 'tap', currentTarget: { dataset: { sid } }, detail: {} }) }
  }
  return { render, update, tap, parent, onIntent }
}

it('retains formatted data and contextual rows, leaving the selected group and retry decision to the caller', () => {
  const { render, tap, parent, onIntent } = setup()
  const { panel, choices, retry } = render()
  expect(text(panel)).toMatch(/全部.*本周.*归档.*更新失败.*订单0 笔未付款.*上次更新本地\n08:00/s)
  expect(depth(panel)).toBeLessThanOrEqual(4)
  expect(JSON.stringify(panel)).not.toContain('private:')
  tap(choices[0], choices[2], choices[1].cn![0], retry)
  expect(onIntent.mock.calls).toEqual([[{ action: 'period', id: 'private:week' }], [{ action: 'retry' }]])
  expect(render().choices[0].p?.disabled).toBe(true)
  const accepted = render({ period: 'private:week' })
  tap(accepted.choices[1], accepted.choices[0])
  expect(onIntent.mock.calls.slice(2)).toEqual([[{ action: 'period', id: 'private:all' }]])
  expect(parent).not.toHaveBeenCalled()
})

it.each([{ disabled: true }, { loading: true }, { onIntent: undefined }])('retires host targets across a lock or withdrawal: %o', (props) => {
  const { render, tap, onIntent, parent } = setup()
  const before = render()
  const locked = render(props)
  expect(text(locked.panel)).toContain('订单0 笔未付款')
  tap(...locked.choices, ...before.choices, before.retry)
  if (locked.retry) { tap(locked.retry) }
  const active = render()
  tap(...before.choices, before.retry, ...locked.choices)
  if (locked.retry) { tap(locked.retry) }
  expect(onIntent).not.toHaveBeenCalled()
  expect(parent).not.toHaveBeenCalled()
  tap(active.choices[1], active.retry)
  expect(onIntent).toHaveBeenCalledTimes(2)
})

it('rechecks period permissions and rejects retries from different errors, groups or a withdrawn grant', () => {
  const { render, tap, onIntent } = setup()
  const first = render()
  const renamed = render({ periods: [periods[0], { ...periods[1], label: '最近一周' }], error: '服务不可用' })
  const changed = render({ period: 'old' })
  const revoked = render({ canRetry: false, periods: [periods[0], { ...periods[1], disabled: true }] })
  expect(revoked.retry).toBeUndefined()
  expect(render({ error: '   ' }).retry).toBeUndefined()
  const latest = render()
  tap(first.choices[1], first.retry, renamed.choices[1], renamed.retry, changed.retry, revoked.choices[1])
  expect(onIntent).not.toHaveBeenCalled()
  tap(latest.retry)
  expect(onIntent.mock.calls).toEqual([[{ action: 'retry' }]])
})

it('shows an empty state only after loading finishes with no data or error', () => {
  const { render } = setup()
  const empty = { metrics: [], summaries: [], periods: [], error: '' }
  expect(text(render(empty).panel)).toContain('暂无汇总数据')
  expect(text(render({ ...empty, loading: true }).panel)).not.toContain('暂无汇总数据')
  expect(text(render({ ...empty, summaries }).panel)).toContain('上次更新')
})

it.each([
  { summaries: [summaries[0], summaries[0]] },
  { metrics: [{ ...metrics[0], id: ' ' }] },
  { periods: [periods[0], periods[0]] },
])('rejects ambiguous row identity: %o', (props) => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  onTestFinished(() => { vi.unstubAllGlobals() })
  const { update } = setup()
  expect(() => act(() => update(props))).toThrow(/SummaryDashboard requires unique, non-empty/)
})

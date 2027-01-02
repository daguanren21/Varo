// @vitest-environment node
import type { MiniProgramPageAdapter } from '@weapp-vite/react'
import type { ReactNetworkStatus, ReactPageDefinition } from '../src/lib/varo-react-page'
import { act, useLayoutEffect, useState } from 'react'
import { expect, it, onTestFinished, vi } from 'vitest'
import { VNetworkBar } from '../src'
import { createReactPage, useKeyboardHeight, useNetworkStatus, usePageWindow, useReactPage } from '../src/lib/varo-react-page'

type NetworkType = ReactNetworkStatus['networkType']
interface Query {
  success: (result: { networkType: NetworkType }) => void
  fail: () => void
}
type Change = (event: { networkType: NetworkType, isConnected: boolean }) => void

function stubWx(api: object) {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('wx', api)
  onTestFinished(() => { vi.unstubAllGlobals() })
}

function listen(api: object = {}) {
  const queries: Query[] = []
  const added: Change[] = []
  const removed: Change[] = []
  stubWx({
    getNetworkType(query: Query) { queries.push(query) },
    ...api,
    onNetworkStatusChange(callback: Change) { added.push(callback) },
    offNetworkStatusChange(callback: Change) { removed.push(callback) },
  })
  return { queries, added, removed }
}

function change(callback: Change, networkType: NetworkType, isConnected: boolean) {
  return act(async () => callback({ networkType, isConnected }))
}

function observer() {
  const renders: (ReactNetworkStatus | null)[] = []
  function View() {
    renders.push(useNetworkStatus())
    return null
  }
  return { View, renders, current: () => renders.at(-1) }
}

async function load(page: ReactPageDefinition, name = '') {
  const writes: Record<string, unknown>[] = []
  const host: MiniProgramPageAdapter = { setData(payload, done) { writes.push(payload); done?.() } }
  const unload = () => act(async () => page.onUnload.call(host))
  onTestFinished(async () => { await unload() })
  await act(async () => page.onLoad.call(host, { name }))
  return {
    show: () => act(async () => page.onShow.call(host)),
    hide: () => act(async () => page.onHide.call(host)),
    unload,
    writes,
  }
}

it('shows only a confirmed outage and expires recovery without restarting on a transport change', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  onTestFinished(() => { vi.useRealTimers() })
  const { added, queries } = listen()
  const page = await load(createReactPage(() => (
    <VNetworkBar offlineText="No network" recoveryText="Restored" recoveryDuration={800} action="Details" />
  )))
  await page.show()
  await act(async () => queries[0].success({ networkType: 'unknown' }))
  await change(added[0], 'wifi', true)
  expect(JSON.stringify(page.writes)).not.toMatch(/No network|Restored|Details/)
  await change(added[0], 'none', false)
  expect(JSON.stringify(page.writes.at(-1))).toContain('No network')
  expect(JSON.stringify(page.writes.at(-1))).toContain('Details')
  await change(added[0], 'wifi', true)
  expect(JSON.stringify(page.writes.at(-1))).toContain('Restored')
  expect(JSON.stringify(page.writes.at(-1))).not.toContain('Details')
  await act(async () => { vi.advanceTimersByTime(500) })
  await change(added[0], '4g', true)
  await act(async () => { vi.advanceTimersByTime(300) })
  expect(page.writes.at(-1)).toEqual({ 'root.cn': [] })
  expect(vi.getTimerCount()).toBe(0)
})

it('cancels a recovery on another outage, hide and unload, without replay on show', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  onTestFinished(() => { vi.useRealTimers() })
  const { added, queries } = listen()
  const page = await load(createReactPage(() => <VNetworkBar offlineText="Offline" recoveryText="Back" />))
  await page.show()
  await act(async () => queries[0].success({ networkType: 'none' }))
  expect(JSON.stringify(page.writes.at(-1))).toContain('Offline')
  await change(added[0], 'unknown', true)
  expect(vi.getTimerCount()).toBe(1)
  await change(added[0], 'none', false)
  expect(vi.getTimerCount()).toBe(0)
  expect(JSON.stringify(page.writes.at(-1))).toContain('Offline')
  await change(added[0], 'wifi', true)
  await page.hide()
  expect(vi.getTimerCount()).toBe(0)
  const before = page.writes.length
  await page.show()
  await act(async () => queries[1].success({ networkType: '5g' }))
  expect(JSON.stringify(page.writes.slice(before))).not.toMatch(/Back|Offline/)
  await change(added[1], 'none', false)
  await change(added[1], 'wifi', true)
  expect(vi.getTimerCount()).toBe(1)
  await page.unload()
  expect(vi.getTimerCount()).toBe(0)
})

it('keeps a batched outage and restarts the deadline for a second batched recovery', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  onTestFinished(() => { vi.useRealTimers() })
  const { added, queries } = listen()
  const page = await load(createReactPage(() => <VNetworkBar recoveryText="Restored" recoveryDuration={800} />))
  await page.show()
  await act(async () => queries[0].success({ networkType: 'wifi' }))
  const outage = () => act(async () => {
    added[0]({ networkType: 'none', isConnected: false })
    added[0]({ networkType: 'wifi', isConnected: true })
  })
  await outage()
  expect(JSON.stringify(page.writes.at(-1))).toContain('Restored')
  await act(async () => { vi.advanceTimersByTime(500) })
  await outage()
  await act(async () => { vi.advanceTimersByTime(300) })
  expect(JSON.stringify(page.writes.at(-1))).toContain('Restored')
  await act(async () => { vi.advanceTimersByTime(500) })
  expect(page.writes.at(-1)).toEqual({ 'root.cn': [] })
})

it('neither replays nor suppresses recovery when replacing the last consumer in one commit', async () => {
  const { added, queries } = listen()
  let replace!: () => void
  const page = await load(createReactPage(() => {
    const [key, setKey] = useState(0)
    replace = () => setKey(n => n + 1)
    return <VNetworkBar key={key} recoveryText="Restored" offlineText="Offline" />
  }))
  await page.show()
  await act(async () => queries[0].success({ networkType: 'none' }))
  await change(added[0], 'wifi', true)
  expect(JSON.stringify(page.writes.at(-1))).toContain('Restored')
  await change(added[0], 'none', false)
  await act(async () => replace())
  await act(async () => queries[1].success({ networkType: 'none' }))
  await change(added[1], 'wifi', true)
  expect(JSON.stringify(page.writes.at(-1))).toContain('Restored')
  const offset = page.writes.length
  await act(async () => replace())
  await act(async () => queries[2].success({ networkType: 'wifi' }))
  expect(JSON.stringify(page.writes.slice(offset))).not.toContain('Restored')
})

it('keeps window readings and connectivity active when native listeners throw on show', async () => {
  const report = vi.spyOn(console, 'error').mockImplementation(() => {})
  onTestFinished(() => { report.mockRestore() })
  function unsupported() { throw new Error('unsupported') }
  const { added } = listen({
    getWindowInfo: () => ({ windowWidth: 375 }),
    onWindowResize: unsupported,
    offWindowResize: vi.fn(),
    onKeyboardHeightChange: unsupported,
    offKeyboardHeightChange: vi.fn(),
  })
  const render = vi.fn()
  const page = await load(createReactPage(() => {
    render(useReactPage().visible, usePageWindow()?.windowWidth, useKeyboardHeight(), useNetworkStatus()?.isConnected)
    return null
  }))
  await page.show()
  await change(added[0], 'wifi', true)
  expect(render).toHaveBeenLastCalledWith(true, 375, null, true)
  expect(report).toHaveBeenCalledTimes(2)
})

it('still queries when registration fails and always unmounts after native removal errors', async () => {
  const report = vi.spyOn(console, 'error').mockImplementation(() => {})
  onTestFinished(() => { report.mockRestore() })
  const released = vi.fn()
  const { View, current } = observer()
  const subscribeError = new Error('subscribe failed')
  const detachError = new Error('unsubscribe failed')
  stubWx({
    getNetworkType({ success }: Query) { success({ networkType: 'wifi' }) },
    onNetworkStatusChange() { throw subscribeError },
    offNetworkStatusChange() { throw detachError },
  })
  const page = await load(createReactPage(() => {
    useLayoutEffect(() => () => { released() }, [])
    return <View />
  }))
  await page.show()
  expect(current()?.isConnected).toBe(true)
  await page.hide()
  expect(current()).toBeNull()
  await page.show()
  await page.unload()
  expect(released).toHaveBeenCalledOnce()
  expect(report).toHaveBeenCalledWith(expect.any(String), subscribeError)
  expect(report).toHaveBeenCalledWith(expect.any(String), detachError)
})

it('removes the offline notice immediately when recovery is disabled', async () => {
  const { added, queries } = listen()
  const page = await load(createReactPage(() => <VNetworkBar recoveryDuration={0} recoveryText="No toast" />))
  await page.show()
  await act(async () => queries[0].success({ networkType: 'none' }))
  expect(JSON.stringify(page.writes.at(-1))).toContain('当前网络已断开')
  await change(added[0], '5g', true)
  expect(JSON.stringify(page.writes)).not.toContain('No toast')
  expect(page.writes.at(-1)).toEqual({ 'root.cn': [] })
})

it.each(['success', 'failure'])('keeps a live report over late query %s without rerendering lifecycle consumers', async (result) => {
  const { queries, added } = listen()
  const { View, current, renders } = observer()
  const visibility: boolean[] = []
  function Lifecycle() {
    visibility.push(useReactPage().visible)
    return null
  }
  const page = await load(createReactPage(() => (
    <>
      <Lifecycle />
      <View />
    </>
  )))
  expect(queries).toHaveLength(0)
  expect(added).toHaveLength(0)
  await page.show()
  expect(current()).toBeNull()
  expect(visibility.at(-1)).toBe(true)
  const lifecycleRenders = visibility.length
  const [listener] = added
  await change(listener, 'wifi', false)
  const live = current()
  expect(live).toStrictEqual({ networkType: 'wifi', isConnected: false, lastRecovery: null })
  expect(Object.isFrozen(live)).toBe(true)
  const count = renders.length
  await act(async () => {
    if (result === 'success') { queries[0].success({ networkType: '4g' }) }
    else { queries[0].fail() }
  })
  expect(current()).toBe(live)
  await change(listener, 'wifi', false)
  expect(renders).toHaveLength(count)
  await change(listener, 'wifi', true)
  expect(current()).toStrictEqual({ networkType: 'wifi', isConnected: true, lastRecovery: { count: 1 } })
  const first = current()?.lastRecovery
  await change(listener, '5g', true)
  expect(current()?.lastRecovery).toBe(first)
  await change(listener, 'none', false)
  await change(listener, 'wifi', true)
  expect(current()?.lastRecovery?.count).toBe(2)
  expect(visibility).toHaveLength(lifecycleRenders)
})

it('rejects retired queries and events across hide, restore and unload of separate route instances', async () => {
  const { queries, added, removed } = listen()
  const first = observer()
  const second = observer()
  const route = createReactPage(() => useReactPage().query.name === 'first' ? <first.View /> : <second.View />)
  const a = await load(route, 'first')
  await a.show()
  const b = await load(route, 'second')
  await b.show()
  const [stale, other] = added
  const [initial, pending] = queries
  await a.hide()
  expect(removed).toEqual([stale])
  await a.show()
  const live = added[2]
  await act(async () => initial.success({ networkType: 'wifi' }))
  expect(first.current()).toBeNull()
  await change(stale, '3g', true)
  expect(first.current()).toBeNull()
  await act(async () => queries[2].success({ networkType: '5g' }))
  expect(first.current()).toStrictEqual({ networkType: '5g', isConnected: true, lastRecovery: null })
  expect(second.current()).toBeNull()
  await b.unload()
  expect(removed).toEqual([stale, other])
  await act(async () => pending.success({ networkType: '2g' }))
  await change(other, 'none', false)
  expect(first.current()).toStrictEqual({ networkType: '5g', isConnected: true, lastRecovery: null })
  await change(live, '4g', true)
  expect(first.current()).toStrictEqual({ networkType: '4g', isConnected: true, lastRecovery: null })
  await a.hide()
  expect(removed).toEqual([stale, other, live])
  expect(first.current()).toBeNull()
  await change(live, 'none', false)
  expect(first.current()).toBeNull()
})

it('shares a query and listener until the last consumer unmounts and starts fresh on remount', async () => {
  const { queries, added, removed } = listen()
  const first = observer()
  const second = observer()
  let setCount!: (count: number) => void
  const page = await load(createReactPage(() => {
    const [count, update] = useState(0)
    setCount = update
    return (
      <>
        {count > 0 && <first.View />}
        {count > 1 && <second.View />}
      </>
    )
  }))
  await page.show()
  expect(queries).toHaveLength(0)
  expect(added).toHaveLength(0)
  await act(async () => setCount(1))
  const [stale] = added
  await act(async () => setCount(0))
  expect(removed).toEqual([stale])
  await act(async () => setCount(2))
  expect(queries).toHaveLength(2)
  expect(added).toHaveLength(2)
  await act(async () => queries[0].success({ networkType: 'wifi' }))
  expect(first.current()).toBeNull()
  await change(stale, '3g', true)
  expect(first.current()).toBeNull()
  await act(async () => queries[1].success({ networkType: '2g' }))
  expect(first.current()).toStrictEqual({ networkType: '2g', isConnected: true, lastRecovery: null })
  expect(second.current()).toBe(first.current())
  await act(async () => setCount(1))
  expect(removed).toEqual([stale])
  await change(added[1], 'none', false)
  expect(first.current()).toStrictEqual({ networkType: 'none', isConnected: false, lastRecovery: null })
  await act(async () => setCount(0))
  expect(removed).toEqual(added)
})

it.each(['missing', 'failed'])('stays null after a %s query until an event supplies connectivity', async (mode) => {
  const { queries, added } = listen(mode === 'missing' ? { getNetworkType: undefined } : {})
  const { View, current } = observer()
  const page = await load(createReactPage(View))
  await page.show()
  if (mode === 'failed') { await act(async () => queries[0].fail()) }
  expect(current()).toBeNull()
  await change(added[0], 'unknown', true)
  expect(current()).toStrictEqual({ networkType: 'unknown', isConnected: true, lastRecovery: null })
})

it.each(['onNetworkStatusChange', 'offNetworkStatusChange', undefined])('reads only on show without a listener pair (available: %s)', async (method) => {
  let networkType: NetworkType = 'unknown'
  const callback = vi.fn()
  stubWx({
    getNetworkType({ success }: Query) { success({ networkType }) },
    ...(method ? { [method]: callback } : {}),
  })
  const { View, current } = observer()
  const page = await load(createReactPage(View))
  await page.show()
  expect(current()).toStrictEqual({ networkType: 'unknown', isConnected: null, lastRecovery: null })
  await page.hide()
  expect(current()).toBeNull()
  networkType = 'none'
  await page.show()
  expect(current()).toStrictEqual({ networkType: 'none', isConnected: false, lastRecovery: null })
  await page.unload()
  expect(callback).not.toHaveBeenCalled()
})

// @vitest-environment node
import type { MiniProgramPageAdapter, SerializedHostNode } from '@weapp-vite/react'
import type { FunctionComponent } from 'react'
import { act, useState } from 'react'
import { afterEach, beforeEach, expect, it, onTestFinished, vi } from 'vitest'
import { VList } from '../src'
import { createReactPage, usePullDownRefresh, useReachBottom, useReactPage } from '../src/lib/varo-react-page'
import { mount } from './host'

beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true) })
afterEach(() => { vi.unstubAllGlobals() })

function trackRefresh() {
  const stop = vi.fn()
  vi.stubGlobal('wx', { stopPullDownRefresh: stop })
  return stop
}

function deferred() {
  let finish!: () => void
  const promise = new Promise<void>((resolve) => { finish = resolve })
  return { promise, finish }
}

function actionRoute(View: FunctionComponent) {
  const page = createReactPage(View, { reachBottom: true, pullDownRefresh: true })
  return async (name = '') => {
    let nodes: SerializedHostNode[] = []
    const host: MiniProgramPageAdapter = {
      setData({ root }, done) {
        if (root && typeof root === 'object' && 'cn' in root && Array.isArray(root.cn)) { nodes = root.cn }
        done?.()
      },
    }
    const unload = () => act(async () => page.onUnload.call(host))
    onTestFinished(async () => { await unload() })
    await act(async () => page.onLoad.call(host, { name }))
    return {
      nodes: () => nodes,
      show: () => act(async () => page.onShow.call(host)),
      hide: () => act(async () => page.onHide.call(host)),
      unload,
      reach: () => page.onReachBottom.call(host),
      refresh: () => page.onPullDownRefresh.call(host),
      tap: ({ sid }: SerializedHostNode) => act(async () => page.__weapp_vite_react_event.call(host, {
        type: 'tap',
        currentTarget: { dataset: { sid } },
      })),
    }
  }
}

it.each([
  { event: 'onReachBottom', useAction: useReachBottom, other: { pullDownRefresh: true } },
  { event: 'onPullDownRefresh', useAction: usePullDownRefresh, other: { reachBottom: true } },
])('requires a page, explicit opt-in and a single owner for $event', ({ event, useAction, other }) => {
  function Owner() {
    useAction(vi.fn())
    return null
  }
  const host: MiniProgramPageAdapter = { setData(_, done) { done?.() } }
  const disabled = createReactPage(Owner, other)
  expect(disabled).not.toHaveProperty(event)
  expect(() => act(() => { mount(<Owner />) })).toThrow(/page/i)
  expect(() => act(() => disabled.onLoad.call(host))).toThrow(/page/i)
  const duplicate = createReactPage(() => (
    <>
      <Owner />
      <Owner />
    </>
  ), { reachBottom: true, pullDownRefresh: true })
  expect(() => act(() => duplicate.onLoad.call(host))).toThrow(/one|already|duplicate|owner/i)
})

it('delivers only while shown, uses the latest handlers and releases both owners on unmount', async () => {
  const stop = trackRefresh()
  const calls: string[] = []
  function Owner({ version }: { version: number }) {
    useReachBottom(() => { calls.push(`more:${version}`) })
    usePullDownRefresh(() => { calls.push(`refresh:${version}`) })
    return null
  }
  let update!: (version: number | null) => void
  const open = actionRoute(() => {
    const [version, setVersion] = useState<number | null>(1)
    update = setVersion
    return version === null ? null : <Owner version={version} />
  })
  const page = await open()
  async function fire() {
    await page.reach()
    await page.refresh()
  }
  await fire()
  await page.show()
  await fire()
  await act(async () => update(2))
  await fire()
  await page.hide()
  await fire()
  await page.show()
  expect(stop).toHaveBeenCalledTimes(2)
  await act(async () => update(null))
  await fire()
  expect(stop).toHaveBeenCalledTimes(3)
  expect(calls).toEqual(['more:1', 'refresh:1', 'more:2', 'refresh:2'])
  await act(async () => update(3))
  await fire()
  await page.unload()
  await fire()
  expect(calls.slice(4)).toEqual(['more:3', 'refresh:3'])
  expect(stop).toHaveBeenCalledTimes(4)
})

it('gates pending work per event and page instance and never stops a refresh after unload', async () => {
  const stop = trackRefresh()
  const task = deferred()
  const calls: string[] = []
  const open = actionRoute(() => {
    const { query } = useReactPage()
    useReachBottom(() => { calls.push(`more:${query.name}`); return task.promise })
    usePullDownRefresh(() => { calls.push(`refresh:${query.name}`); return task.promise })
    return null
  })
  const a = await open('a')
  const b = await open('b')
  await a.show()
  const pending = [a.reach(), a.refresh()]
  await b.show()
  pending.push(a.reach(), a.refresh(), b.reach(), b.refresh())
  expect(calls).toEqual(['more:a', 'refresh:a', 'more:b', 'refresh:b'])
  expect(stop).not.toHaveBeenCalled()
  await a.unload()
  task.finish()
  await Promise.all(pending)
  expect(stop).toHaveBeenCalledTimes(1)
  await b.reach()
  await b.refresh()
  expect(calls.slice(4)).toEqual(['more:b', 'refresh:b'])
  expect(stop).toHaveBeenCalledTimes(2)
})

it('defers a hidden refresh completion until its page is shown again, exactly once', async () => {
  const stop = trackRefresh()
  const task = deferred()
  const open = actionRoute(() => {
    usePullDownRefresh(() => task.promise)
    return null
  })
  const page = await open()
  await page.show()
  const pending = page.refresh()
  await page.hide()
  task.finish()
  await pending
  expect(stop).not.toHaveBeenCalled()
  await page.show()
  expect(stop).toHaveBeenCalledTimes(1)
  await page.hide()
  await page.show()
  expect(stop).toHaveBeenCalledTimes(1)
})

it('does not let a retired owner finish a replacement refresh', async () => {
  const stop = trackRefresh()
  const first = deferred()
  const second = deferred()
  const next = vi.fn(() => second.promise)
  let switchOwner!: () => void
  function Owner({ replacement }: { replacement: boolean }) {
    usePullDownRefresh(replacement ? next : () => first.promise)
    return null
  }
  const open = actionRoute(() => {
    const [replacement, setReplacement] = useState(false)
    switchOwner = () => setReplacement(true)
    return <Owner key={String(replacement)} replacement={replacement} />
  })
  const page = await open()
  await page.show()
  const old = page.refresh()
  await act(async () => switchOwner())
  expect(stop).toHaveBeenCalledTimes(1)
  const current = page.refresh()
  first.finish()
  await old
  await page.refresh()
  expect(next).toHaveBeenCalledTimes(1)
  expect(stop).toHaveBeenCalledTimes(1)
  second.finish()
  await current
  expect(stop).toHaveBeenCalledTimes(2)
})

it('stops a rejected refresh, propagates the error and accepts another pull', async () => {
  const stop = trackRefresh()
  const failure = new Error('refresh failed')
  const refresh = vi.fn<() => Promise<void>>().mockRejectedValueOnce(failure).mockResolvedValue(undefined)
  const open = actionRoute(() => {
    usePullDownRefresh(refresh)
    return null
  })
  const page = await open()
  await page.show()
  await expect(page.refresh()).rejects.toBe(failure)
  expect(stop).toHaveBeenCalledTimes(1)
  await page.refresh()
  expect(refresh).toHaveBeenCalledTimes(2)
  expect(stop).toHaveBeenCalledTimes(2)
})

it('reports failed native stops without masking the handler error or retrying on another show', async () => {
  const delayed = deferred()
  const actionFailure = new Error('request failed')
  const nativeFailure = new Error('native stop rejected')
  const stop = trackRefresh().mockRejectedValue(nativeFailure)
  const report = vi.spyOn(console, 'error').mockImplementation(() => {})
  onTestFinished(() => { report.mockRestore() })
  const handler = vi.fn<() => Promise<void>>().mockRejectedValueOnce(actionFailure).mockReturnValueOnce(delayed.promise)
  const open = actionRoute(() => {
    usePullDownRefresh(handler)
    return null
  })
  const page = await open()
  await page.show()
  await expect(page.refresh()).rejects.toBe(actionFailure)
  expect(report).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('stopPullDownRefresh'), nativeFailure)
  const pending = page.refresh()
  await page.hide()
  delayed.finish()
  await pending
  expect(stop).toHaveBeenCalledTimes(1)
  await page.show()
  await page.hide()
  await page.show()
  expect(stop).toHaveBeenCalledTimes(2)
  expect(report).toHaveBeenCalledTimes(2)
})

it('shares the page and button request gate and rearms on dataLength without a loading cycle', async () => {
  const createIntersectionObserver = vi.fn()
  vi.stubGlobal('getCurrentPages', () => [{}])
  vi.stubGlobal('wx', { createIntersectionObserver })
  const loads: number[] = []
  let append!: () => void
  const open = actionRoute(() => {
    const [count, setCount] = useState(1)
    append = () => setCount(n => n + 1)
    return <VList autoLoad="page" immediate={false} dataLength={count} onLoad={() => { loads.push(count) }} />
  })
  const page = await open()
  await page.show()
  const children = page.nodes()[0].cn ?? []
  expect(children.some(node => node.cl === 'varo-list__sentinel')).toBe(false)
  const more = children.find(node => node.cl === 'varo-list__footer')?.cn?.[0]
  expect(more?.cl).toBe('varo-list__more')
  expect(createIntersectionObserver).not.toHaveBeenCalled()
  expect(loads).toEqual([])
  await page.reach()
  expect(loads).toEqual([1])
  await page.tap(more!)
  await page.reach()
  expect(loads).toEqual([1])
  await act(async () => append())
  await page.tap(more!)
  expect(loads).toEqual([1, 2])
  await page.reach()
  expect(loads).toEqual([1, 2])
  await act(async () => append())
  await page.reach()
  expect(loads).toEqual([1, 2, 3])
})

it.each([{ loading: true }, { finished: true }, { disabled: true }])('blocks page pagination for %o', async (state) => {
  const load = vi.fn()
  const open = actionRoute(() => <VList {...state} autoLoad="page" immediate={false} dataLength={1} onLoad={load} />)
  const page = await open()
  await page.show()
  await page.reach()
  expect(load).not.toHaveBeenCalled()
})

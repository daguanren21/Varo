// @vitest-environment node
import type { InfiniteScrollPage } from '../src/hooks/use-infinite-scroll'
import type { RequestService } from '../src/hooks/use-request'
import { act } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { useInfiniteScroll } from '../src/hooks/use-infinite-scroll'
import { useRequest } from '../src/hooks/use-request'
import { mount } from './host'

afterEach(() => { vi.unstubAllGlobals() })

function deferred<T>() {
  let resolve!: (data: T) => void
  let reject!: (error: unknown) => void
  const promise = new Promise<T>((accept, fail) => { resolve = accept; reject = fail })
  return { promise, resolve, reject, abort: vi.fn<() => void>() }
}

async function observe<T>(useValue: (revision: number) => T) {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  let value!: T
  function Screen({ revision }: { revision: number }) {
    value = useValue(revision)
    return null
  }
  const page = await act(async () => mount(<Screen revision={0} />))
  return {
    current: () => value,
    update: () => act(async () => page.root.render(<Screen revision={1} />)),
    remove: () => act(async () => page.root.render(null)),
  }
}

it('replays even failed parameters through the latest inline service and accepts nullish successes', async () => {
  const failure = new Error('offline')
  const service = vi.fn<(revision: number, query: string, limit: number) => Promise<string | null | undefined>>()
    .mockResolvedValueOnce('accepted')
    .mockRejectedValueOnce(failure)
    .mockResolvedValueOnce(null)
    .mockImplementationOnce(() => { throw failure })
    .mockResolvedValueOnce(undefined)
  const request = await observe(revision => useRequest((query: string, limit: number) => service(revision, query, limit)))
  const { run, refresh, reset } = request.current()
  await act(refresh)
  expect(service).not.toHaveBeenCalled()
  await act(async () => { expect(await run('first', 1)).toBe('accepted') })
  await act(async () => { expect(await run('', 0)).toBeUndefined() })
  expect(request.current()).toMatchObject({ data: 'accepted', error: failure, loading: false })
  await request.update()
  expect(request.current().run).toBe(run)
  expect(request.current().refresh).toBe(refresh)
  await act(refresh)
  expect(request.current()).toMatchObject({ data: null, error: null, loading: false })
  await act(refresh)
  expect(request.current()).toMatchObject({ data: null, error: failure, loading: false })
  await act(refresh)
  expect(request.current()).toMatchObject({ data: undefined, error: null, loading: false })
  await act(async () => { reset(); await refresh() })
  expect(service.mock.calls).toEqual([[0, 'first', 1], [0, '', 0], [1, '', 0], [1, '', 0], [1, '', 0]])
})

it('settles superseded and cancelled runs without transport replies and ignores old success and failure', async () => {
  const old = deferred<string>()
  const current = deferred<string>()
  const cancelled = deferred<string>()
  const service = vi.fn<RequestService<string, [string]>>()
    .mockReturnValueOnce(old)
    .mockReturnValueOnce(current.promise)
    .mockReturnValueOnce(cancelled.promise)
  const request = await observe(() => useRequest(service))
  const { run, cancel } = request.current()
  let pending!: Promise<string | undefined>
  await act(async () => {
    const stale = run('old')
    pending = run('current')
    expect(await stale).toBeUndefined()
    old.reject(new Error('late failure'))
  })
  expect(old.abort).toHaveBeenCalledOnce()
  expect(request.current()).toMatchObject({ data: undefined, loading: true, error: null })
  await act(async () => {
    current.resolve('new data')
    expect(await pending).toBe('new data')
    const stale = run('cancel')
    cancel()
    expect(await stale).toBeUndefined()
    cancelled.resolve('late data')
  })
  expect(request.current()).toMatchObject({ data: 'new data', loading: false, error: null })
})

it('retires tasks on reset and owner removal and refuses calls from retained handlers', async () => {
  const beforeReset = deferred<number>()
  const beforeUnmount = deferred<number>()
  const service = vi.fn<RequestService<number>>().mockReturnValueOnce(beforeReset).mockReturnValueOnce(beforeUnmount)
  const request = await observe(() => useRequest(service))
  const { run, refresh, reset } = request.current()
  await act(async () => {
    const retired = run()
    reset()
    await retired
    await refresh()
    beforeReset.resolve(42)
  })
  expect(beforeReset.abort).toHaveBeenCalledOnce()
  expect(request.current()).toMatchObject({ data: undefined, error: null, loading: false })
  let pending!: Promise<number | undefined>
  await act(async () => { pending = run() })
  await request.remove()
  expect(await pending).toBeUndefined()
  expect(beforeUnmount.abort).toHaveBeenCalledOnce()
  beforeUnmount.reject(new Error('late rejection'))
  await run()
  await refresh()
  expect(service).toHaveBeenCalledTimes(2)
})

type Cursor = string | number
type Page = InfiniteScrollPage<string, Cursor>

it('coalesces simultaneous loads, retries the exact falsey cursor and stops on no progress', async () => {
  const first = deferred<Page>()
  const failure = new Error('append failed')
  const service = vi.fn<RequestService<Page, [number, Cursor]>>()
    .mockReturnValueOnce(first)
    .mockRejectedValueOnce(failure)
    .mockResolvedValueOnce({ items: ['b'], nextCursor: 0 })
    .mockResolvedValueOnce({ items: ['c'], nextCursor: 0 })
  const feed = await observe(revision => useInfiniteScroll((cursor: Cursor) => service(revision, cursor), { initialCursor: 0 }))
  const { loadMore, retry } = feed.current()
  await act(retry)
  expect(service).not.toHaveBeenCalled()
  let pending!: Promise<void>[]
  await act(async () => { pending = [loadMore(), loadMore()] })
  await feed.update()
  expect(service.mock.calls).toEqual([[0, 0]])
  expect(feed.current().loadMore).toBe(loadMore)
  expect(feed.current()).toMatchObject({ loading: true, error: null, items: [], finished: false })
  await act(async () => {
    first.resolve({ items: ['a'], nextCursor: '' })
    await Promise.all(pending)
    await loadMore()
  })
  expect(feed.current()).toMatchObject({ loading: false, error: failure, items: ['a'], finished: false })
  await act(async () => { await retry(); await loadMore(); await loadMore() })
  expect(service.mock.calls).toEqual([[0, 0], [1, ''], [1, ''], [1, 0]])
  expect(feed.current()).toMatchObject({ loading: false, error: null, items: ['a', 'b', 'c'], finished: true })
})

it('retries a failed refresh as a replacement and discards a late append even after completion', async () => {
  const append = deferred<Page>()
  const failure = new Error('refresh failed')
  const service = vi.fn<RequestService<Page, [Cursor]>>()
    .mockResolvedValueOnce({ items: ['old'], nextCursor: 7 })
    .mockReturnValueOnce(append)
    .mockRejectedValueOnce(failure)
    .mockResolvedValueOnce({ items: ['fresh'], nextCursor: null })
  const feed = await observe(() => useInfiniteScroll(service, { initialCursor: '' }))
  const { loadMore, refresh, retry } = feed.current()
  await act(loadMore)
  await act(async () => { await Promise.all([loadMore(), refresh()]) })
  expect(append.abort).toHaveBeenCalledOnce()
  expect(feed.current()).toMatchObject({ items: ['old'], error: failure, finished: false, loading: false })
  await act(retry)
  await act(async () => {
    append.resolve({ items: ['stale'], nextCursor: 8 })
    await loadMore()
  })
  expect(feed.current()).toMatchObject({ items: ['fresh'], error: null, finished: true, loading: false })
  expect(service.mock.calls).toEqual([[''], [7], [''], ['']])
})

it('resumes after cancellation, clears the cursor on reset and ignores retired page actions', async () => {
  const cancelled = deferred<Page>()
  const cleared = deferred<Page>()
  const unmounted = deferred<Page>()
  const service = vi.fn<RequestService<Page, [Cursor]>>()
    .mockResolvedValueOnce({ items: ['keep'], nextCursor: 'next' })
    .mockReturnValueOnce(cancelled)
    .mockReturnValueOnce(cleared)
    .mockReturnValueOnce(unmounted)
  const feed = await observe(() => useInfiniteScroll(service, { initialCursor: 0 }))
  const { loadMore, refresh, reset, cancel } = feed.current()
  await act(loadMore)
  await act(async () => {
    const pending = loadMore()
    cancel()
    await pending
    cancelled.resolve({ items: ['stale'], nextCursor: null })
  })
  expect(feed.current()).toMatchObject({ items: ['keep'], loading: false, error: null, finished: false })
  await act(async () => {
    const pending = loadMore()
    reset()
    await pending
    cleared.reject(new Error('retired'))
  })
  expect(feed.current()).toMatchObject({ items: [], loading: false, error: null, finished: false })
  let pending!: Promise<void>
  await act(async () => { pending = loadMore() })
  await feed.remove()
  await pending
  unmounted.resolve({ items: ['removed'], nextCursor: null })
  await loadMore()
  await refresh()
  expect(service.mock.calls).toEqual([[0], ['next'], ['next'], [0]])
  for (const task of [cancelled, cleared, unmounted]) { expect(task.abort).toHaveBeenCalledOnce() }
})

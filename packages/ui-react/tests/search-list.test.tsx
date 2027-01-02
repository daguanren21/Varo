// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import { expect, it, onTestFinished, vi } from 'vitest'
import { VList, VSearchbar } from '../src'
import { mount } from './host'

function find(nodes: SerializedHostNode[], name: string): SerializedHostNode {
  const queue = [...nodes]
  for (const node of queue) {
    if (node.cl?.split(' ').includes(`varo-${name}`)) { return node }
    if (node.cn) { queue.push(...node.cn) }
  }
  throw new Error(`Missing visible ${name}`)
}

it('submits the current query, clears once, and keeps cancel separate from editing', () => {
  const change = vi.fn()
  const search = vi.fn()
  const clear = vi.fn()
  const cancel = vi.fn()
  const page = mount(<VSearchbar defaultValue="old" onSearch={search} onClear={clear} onCancel={cancel} onChange={change} />)
  page.dispatch(find(page.nodes(), 'input__control'), 'input', '雨伞')
  page.dispatch(find(page.nodes(), 'searchbar__action'))
  page.dispatch(find(page.nodes(), 'searchbar__cancel'))
  expect(search).toHaveBeenCalledExactlyOnceWith('雨伞')
  expect(cancel).toHaveBeenCalledExactlyOnceWith()
  expect(find(page.nodes(), 'input__control').p?.value).toBe('雨伞')
  const clearButton = find(page.nodes(), 'searchbar__clear')
  page.dispatch(clearButton)
  page.dispatch(clearButton)
  expect(change.mock.calls).toEqual([['雨伞'], ['']])
  expect(clear).toHaveBeenCalledTimes(1)
  expect(find(page.nodes(), 'input__control').p?.value).toBe('')
})

it('searches only accepted controlled values, and blocks disabled actions', () => {
  const change = vi.fn()
  const search = vi.fn()
  const cancel = vi.fn()
  const props = { value: '', defaultValue: 'ignored', onChange: change, onCancel: cancel, onSearch: search }
  const page = mount(<VSearchbar {...props} />)
  page.dispatch(find(page.nodes(), 'input__control'), 'input', 'pending')
  page.dispatch(find(page.nodes(), 'searchbar__action'))
  expect(search).toHaveBeenCalledExactlyOnceWith('')
  page.root.render(<VSearchbar {...props} disabled />)
  page.dispatch(find(page.nodes(), 'input__control'), 'input', 'disabled')
  page.dispatch(find(page.nodes(), 'searchbar__action'))
  page.dispatch(find(page.nodes(), 'searchbar__cancel'))
  expect(change).toHaveBeenCalledExactlyOnceWith('pending')
  expect(cancel).not.toHaveBeenCalled()
  expect(search).toHaveBeenCalledTimes(1)
})

it('emits one initial list request, rearms after loading, and protects retry and finished states', () => {
  const load = vi.fn()
  const retry = vi.fn()
  const props = { onLoad: load, onRetry: retry, autoLoad: false }
  const page = mount(<VList {...props} />)
  expect(load).toHaveBeenCalledTimes(1)
  page.dispatch(find(page.nodes(), 'list__more'))
  expect(load).toHaveBeenCalledTimes(1)
  page.root.render(<VList {...props} loading loadingText="Fetching" />)
  expect(find(page.nodes(), 'loading').cn?.at(-1)?.v).toBe('Fetching')
  page.root.render(<VList {...props} errorText="Retry" disabled />)
  page.dispatch(find(page.nodes(), 'list__retry'))
  expect(retry).not.toHaveBeenCalled()
  page.root.render(<VList {...props} errorText="Retry" />)
  page.dispatch(find(page.nodes(), 'list__retry'))
  page.dispatch(find(page.nodes(), 'list__retry'))
  expect(retry).toHaveBeenCalledExactlyOnceWith()
  page.root.render(<VList {...props} loading />)
  page.root.render(<VList {...props} />)
  const more = find(page.nodes(), 'list__more')
  page.dispatch(more)
  page.root.render(<VList {...props} finished finishedText="End" />)
  page.dispatch(more)
  expect(load).toHaveBeenCalledTimes(2)
  expect(find(page.nodes(), 'list__footer').cn?.[0].v).toBe('End')
})

it('shares one request between viewport and tap, and ignores a disconnected observer', () => {
  // The logic-only simulator does not measure stylesheet-sized sentinels.
  const observations: Array<(entry: { intersectionRatio: number }) => void> = []
  const disconnect = vi.fn()
  vi.stubGlobal('getCurrentPages', () => [{}])
  vi.stubGlobal('wx', {
    createIntersectionObserver: () => ({
      relativeToViewport() { return this },
      observe(_: string, callback: typeof observations[number]) { observations.push(callback) },
      disconnect,
    }),
    nextTick: (callback: () => void) => callback(),
  })
  onTestFinished(() => { vi.unstubAllGlobals() })
  const load = vi.fn()
  const page = mount(<VList onLoad={load} immediate={false} />)
  observations[0]({ intersectionRatio: 0 })
  expect(load).not.toHaveBeenCalled()
  observations[0]({ intersectionRatio: 1 })
  page.dispatch(find(page.nodes(), 'list__more'))
  expect(load).toHaveBeenCalledTimes(1)
  page.root.render(<VList loading onLoad={load} />)
  expect(disconnect).toHaveBeenCalledTimes(1)
  const next = vi.fn()
  page.root.render(<VList onLoad={next} />)
  observations[0]({ intersectionRatio: 1 })
  expect(next).not.toHaveBeenCalled()
  observations[1]({ intersectionRatio: 1 })
  expect(next).toHaveBeenCalledTimes(1)
  page.root.render(null)
  expect(disconnect).toHaveBeenCalledTimes(2)
})

it('does not request a disabled or manual list until an enabled tap', () => {
  const load = vi.fn()
  const page = mount(<VList onLoad={load} disabled />)
  page.dispatch(find(page.nodes(), 'list__more'))
  page.root.render(<VList onLoad={load} autoLoad={false} immediate={false} />)
  expect(load).not.toHaveBeenCalled()
  page.dispatch(find(page.nodes(), 'list__more'))
  page.root.render(<VList onLoad={load} autoLoad={false} immediate={false} disabled />)
  page.root.render(<VList onLoad={load} autoLoad={false} immediate={false} />)
  page.dispatch(find(page.nodes(), 'list__more'))
  expect(load).toHaveBeenCalledExactlyOnceWith()
})

// @vitest-environment node
import type { MiniProgramPageAdapter, SerializedHostNode } from '@weapp-vite/react'
import type { ReactPageDefinition, ReactPageState } from '../src/lib/varo-react-page'
import { Button, Text } from '@weapp-vite/react'
import { act, use, useEffect, useLayoutEffect, useState } from 'react'
import { expect, it, onTestFinished } from 'vitest'
import { createReactPage, useReactPage } from '../src/lib/varo-react-page'
import { mount } from './host'

function pageInstance(page: ReactPageDefinition) {
  const writes: Record<string, unknown>[] = []
  const adapter: MiniProgramPageAdapter = {
    setData(payload, done) { writes.push(payload); done?.() },
  }
  onTestFinished(() => page.onUnload.call(adapter))
  function tap(value: string) {
    const root = writes[0].root as { cn: SerializedHostNode[] }
    const sid = root.cn[0].sid
    page.__weapp_vite_react_event.call(adapter, { type: 'tap', currentTarget: { dataset: { sid } }, detail: { value } })
  }
  return { adapter, writes, tap, lastWrite: () => JSON.stringify(writes.at(-1)) }
}

it('keeps an immutable copy of the load query out of WXML unless the view renders it', () => {
  const snapshots: ReactPageState[] = []
  function Screen() {
    const state = useReactPage()
    useLayoutEffect(() => { snapshots.push(state) }, [state])
    return <Text>{state.visible ? 'foreground' : 'background'}</Text>
  }
  const page = createReactPage(Screen)
  const { adapter, writes, lastWrite } = pageInstance(page)
  const query = { 'root.cn[0].v': 'private-token', ['__proto__']: 'private-route', 'empty': '', 'missing': undefined }
  page.onLoad.call(adapter, query)
  expect(lastWrite()).toContain('background')
  query['root.cn[0].v'] = 'edited-token'
  page.onShow.call(adapter)
  expect(lastWrite()).toContain('foreground')
  expect(snapshots[0].query['root.cn[0].v']).toBe('private-token')
  expect(Object.getOwnPropertyDescriptor(snapshots[0].query, '__proto__')?.value).toBe('private-route')
  expect(snapshots[0].query.empty).toBe('')
  expect(Object.hasOwn(snapshots[0].query, 'missing')).toBe(true)
  expect(snapshots[1].query).toEqual(snapshots[0].query)
  for (const state of snapshots) {
    expect(Object.isFrozen(state)).toBe(true)
    expect(Object.isFrozen(state.query)).toBe(true)
  }
  expect(JSON.stringify(writes)).not.toMatch(/private-token|private-route|edited-token/)
})

it('notifies hook consumers only on visibility and readiness transitions, keeping ready through hides', () => {
  const states: ReactPageState[] = []
  function Screen() {
    const state = useReactPage()
    useLayoutEffect(() => { states.push(state) }, [state])
    return null
  }
  const page = createReactPage(Screen)
  const { adapter } = pageInstance(page)
  page.onLoad.call(adapter)
  page.onHide.call(adapter)
  page.onShow.call(adapter)
  page.onShow.call(adapter)
  page.onReady.call(adapter)
  page.onReady.call(adapter)
  page.onHide.call(adapter)
  page.onHide.call(adapter)
  page.onShow.call(adapter)
  expect(states[0].query).toEqual({})
  expect(states.map(({ visible, ready }) => [visible, ready])).toEqual([
    [false, false],
    [true, false],
    [true, true],
    [false, true],
    [true, true],
  ])
})

it('isolates two instances of one page, preserves local state and retires only the unloaded root', async () => {
  const taps: unknown[] = []
  const disposed: (string | undefined)[] = []
  function Counter() {
    const { query: { id }, visible } = useReactPage()
    const [count, setCount] = useState(0)
    useEffect(() => () => { disposed.push(id) }, [id])
    return (
      <Button onTap={({ detail }) => { taps.push([id, detail.value]); setCount(n => n + 1) }}>
        {`${id}:${visible ? 'shown' : 'hidden'}:${count}`}
      </Button>
    )
  }
  const page = createReactPage(Counter)
  const first = pageInstance(page)
  const second = pageInstance(page)
  page.onLoad.call(first.adapter, { id: 'first' })
  page.onShow.call(first.adapter)
  page.onLoad.call(second.adapter, { id: 'second' })
  page.onShow.call(second.adapter)
  first.tap('a')
  expect(first.lastWrite()).toContain('first:shown:1')
  expect(second.lastWrite()).toContain('second:shown:0')
  expect(() => page.onLoad.call(first.adapter, { id: 'replacement' })).toThrow(/already mounted/)
  page.onHide.call(first.adapter)
  expect(first.lastWrite()).toContain('first:hidden:1')
  second.tap('b')
  expect(second.lastWrite()).toContain('second:shown:1')
  page.onShow.call(first.adapter)
  expect(first.lastWrite()).toContain('first:shown:1')
  expect(disposed).toEqual([])

  const beforeUnload = first.writes.length
  page.onUnload.call(first.adapter)
  expect(disposed).toEqual(['first'])
  first.tap('late')
  page.onHide.call(first.adapter)
  page.onReady.call(first.adapter)
  page.onShow.call(first.adapter)
  page.onUnload.call(first.adapter)
  second.tap('c')
  await Promise.resolve()
  expect(first.writes).toHaveLength(beforeUnload)
  expect(second.lastWrite()).toContain('second:shown:2')
  expect(taps).toEqual([['first', 'a'], ['second', 'b'], ['second', 'c']])
  page.onUnload.call(second.adapter)
  expect(disposed).toEqual(['first', 'second'])
})

it('releases a failed first render so subsequent loads do not dispatch into a partial root', () => {
  const requests: string[] = []
  function Screen() {
    const { query } = useReactPage()
    return <Button onTap={() => requests.push(query.id!)}>Run</Button>
  }
  const page = createReactPage(Screen)
  const { adapter, writes, tap } = pageInstance(page)
  adapter.setData = (data) => {
    writes.push(data)
    throw new Error('Failed to deliver initial view')
  }
  expect(() => page.onLoad.call(adapter, { id: 'old' })).toThrow('Failed to deliver initial view')
  tap('late')
  expect(requests).toEqual([])
  expect(() => page.onLoad.call(adapter, { id: 'stale' })).toThrow(/retired/)
  const fresh = pageInstance(page)
  page.onLoad.call(fresh.adapter, { id: 'fresh' })
  tap('stale')
  fresh.tap('live')
  expect(requests).toEqual(['fresh'])
  page.onUnload.call(fresh.adapter)
  expect(() => page.onLoad.call(fresh.adapter)).toThrow(/retired/)
})

it('reports a failed event commit without disrupting a sibling page', () => {
  const taps: string[] = []
  const cleanup: string[] = []
  function Screen() {
    const { query: { name = '' } } = useReactPage()
    const [count, setCount] = useState(0)
    useLayoutEffect(() => () => { cleanup.push(name) }, [name])
    return <Button onTap={() => { taps.push(name); setCount(value => value + 1) }}>{`${name}:${count}`}</Button>
  }
  const definition = createReactPage(Screen)
  const first = pageInstance(definition)
  const second = pageInstance(definition)
  definition.onLoad.call(first.adapter, { name: 'closed' })
  definition.onLoad.call(second.adapter, { name: 'open' })
  const error = new Error('Page no longer accepts data')
  first.adapter.setData = () => { throw error }
  expect(() => first.tap('fail')).toThrow(error)
  first.tap('late')
  second.tap('live')
  expect(second.lastWrite()).toContain('open:1')
  expect(taps).toEqual(['closed', 'open'])
  expect(cleanup).toEqual(['closed'])
})

it('retires a native write failure even if the event that scheduled the update also throws', () => {
  const action = new Error('event handler failed')
  const delivery = new Error('setData failed')
  const cleanup: string[] = []
  function Screen() {
    const [count, update] = useState(0)
    useLayoutEffect(() => () => { cleanup.push('unmounted') }, [])
    return <Button onTap={() => { update(n => n + 1); throw action }}>{count}</Button>
  }
  const page = createReactPage(Screen)
  const { adapter, tap } = pageInstance(page)
  page.onLoad.call(adapter)
  adapter.setData = () => { throw delivery }
  expect(() => tap('both')).toThrow(expect.objectContaining({ errors: [action, delivery] }))
  tap('late')
  expect(cleanup).toEqual(['unmounted'])
})

it('does not retry a failed initial view on show or ready', () => {
  const error = new Error('view failed')
  let attempts = 0
  const page = createReactPage(() => {
    attempts++
    throw error
  })
  const { adapter } = pageInstance(page)
  expect(() => act(() => { page.onLoad.call(adapter) })).toThrow(error)
  const before = attempts
  page.onShow.call(adapter)
  page.onReady.call(adapter)
  expect(attempts).toBe(before)
  expect(() => page.onLoad.call(adapter)).toThrow(/retired/)
})

it('preserves a suspended first render and delivers the latest visibility when it resumes', async () => {
  let resolve!: (value: string) => void
  const pending = new Promise<string>((done) => { resolve = done })
  function Lazy() {
    const { ready, visible } = useReactPage()
    return <Text>{`${use(pending)}:${ready}:${visible}`}</Text>
  }
  const page = createReactPage(Lazy)
  const { adapter, lastWrite } = pageInstance(page)
  await act(async () => {
    page.onLoad.call(adapter)
    page.onShow.call(adapter)
    page.onReady.call(adapter)
    resolve('loaded')
    await pending
  })
  expect(lastWrite()).toContain('loaded:true:true')
})

it('rejects useReactPage in a React host without a page provider', () => {
  function Unbound() {
    useReactPage()
    return null
  }
  expect(() => act(() => { mount(<Unbound />) })).toThrow(/useReactPage|createReactPage/)
})

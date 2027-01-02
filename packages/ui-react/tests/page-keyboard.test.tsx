// @vitest-environment node
import type { MiniProgramPageAdapter } from '@weapp-vite/react'
import type { ReactPageDefinition } from '../src/lib/varo-react-page'
import { Text } from '@weapp-vite/react'
import { act, useState } from 'react'
import { expect, it, onTestFinished, vi } from 'vitest'
import { createReactPage, useKeyboardHeight, usePageWindow, useReactPage } from '../src/lib/varo-react-page'
import { mount } from './host'

type Change = (event: { height: unknown }) => void

function stubWx(api: object) {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('wx', api)
  onTestFinished(() => { vi.unstubAllGlobals() })
}

function listen(api: object = {}) {
  const listeners: Change[] = []
  stubWx({
    ...api,
    onKeyboardHeightChange(callback: Change) { listeners.push(callback) },
    offKeyboardHeightChange(callback: Change) {
      const index = listeners.indexOf(callback)
      if (index !== -1) { listeners.splice(index, 1) }
    },
  })
  return listeners
}

function change(callback: Change, height: unknown) {
  return act(async () => callback({ height }))
}

function observer() {
  const renders: (number | null)[] = []
  function View() {
    renders.push(useKeyboardHeight())
    return null
  }
  return { View, renders, current: () => renders.at(-1) }
}

async function load(page: ReactPageDefinition, name = '') {
  let writes = 0
  const host: MiniProgramPageAdapter = { setData(_payload, done) { writes++; done?.() } }
  const unload = () => act(async () => page.onUnload.call(host))
  onTestFinished(async () => { await unload() })
  await act(async () => page.onLoad.call(host, { name }))
  return {
    show: () => act(async () => page.onShow.call(host)),
    hide: () => act(async () => page.onHide.call(host)),
    unload,
    writes: () => writes,
  }
}

it('preserves fractional pixels and explicit zero without updating the page, window or host', async () => {
  const getWindowInfo = vi.fn(() => ({ windowWidth: 390, windowHeight: 760, pixelRatio: 3, screenWidth: 390, screenHeight: 844 }))
  const listeners = listen({ getWindowInfo })
  const { View, current, renders } = observer()
  const unrelated = vi.fn()
  function Layout() {
    const { visible } = useReactPage()
    const window = usePageWindow()
    unrelated(visible, window?.windowHeight)
    return <Text>{visible && window?.windowHeight}</Text>
  }
  const page = await load(createReactPage(() => (
    <>
      <Layout />
      <View />
    </>
  )))
  expect(current()).toBeNull()
  expect(listeners).toHaveLength(0)
  await page.show()
  expect(current()).toBeNull()
  expect(unrelated).toHaveBeenLastCalledWith(true, 760)
  unrelated.mockClear()
  getWindowInfo.mockClear()
  const writes = page.writes()
  const [listener] = listeners
  await change(listener, 247.5)
  expect(current()).toBe(247.5)
  const count = renders.length
  for (const height of [247.5, -1, Number.NaN, Infinity, '120', null, undefined]) {
    await change(listener, height)
  }
  expect(renders).toHaveLength(count)
  await change(listener, 0)
  expect(current()).toBe(0)
  expect(getWindowInfo).not.toHaveBeenCalled()
  expect(unrelated).not.toHaveBeenCalled()
  expect(page.writes()).toBe(writes)
})

it('clears on hide and rejects retired callbacks across restore and unload of one route instance', async () => {
  const listeners = listen()
  const first = observer()
  const second = observer()
  const route = createReactPage(() => useReactPage().query.name === 'first' ? <first.View /> : <second.View />)
  const a = await load(route, 'first')
  await a.show()
  const b = await load(route, 'second')
  await b.show()
  expect(listeners).toHaveLength(2)
  const [stale, other] = listeners
  await change(stale, 240)
  await change(other, 180)
  expect(first.current()).toBe(240)
  await a.hide()
  expect(listeners).toEqual([other])
  expect(first.current()).toBeNull()
  await change(stale, 300)
  expect(first.current()).toBeNull()
  await a.show()
  expect(first.current()).toBeNull()
  await change(stale, 320)
  expect(first.current()).toBeNull()
  const live = listeners[1]
  await change(live, 260)
  expect(first.current()).toBe(260)
  expect(second.current()).toBe(180)
  await a.unload()
  expect(listeners).toEqual([other])
  await change(live, 100)
  expect(second.current()).toBe(180)
  await change(other, 0)
  expect(second.current()).toBe(0)
  await b.unload()
  expect(listeners).toHaveLength(0)
})

it('subscribes only while a visible page has consumers and shares one listener between them', async () => {
  const listeners = listen()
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
  expect(listeners).toHaveLength(0)
  await act(async () => setCount(2))
  expect(listeners).toHaveLength(1)
  const [listener] = listeners
  await change(listener, 200)
  expect(first.current()).toBe(200)
  expect(second.current()).toBe(200)
  await act(async () => setCount(1))
  expect(listeners).toEqual([listener])
  await change(listener, 150)
  expect(first.current()).toBe(150)
  await act(async () => setCount(0))
  expect(listeners).toHaveLength(0)
})

it.each(['onKeyboardHeightChange', 'offKeyboardHeightChange', undefined])('stays unknown without paired APIs (available: %s)', async (method) => {
  const callback = vi.fn()
  stubWx(method ? { [method]: callback } : {})
  const { View, current } = observer()
  const page = await load(createReactPage(View))
  await page.show()
  expect(current()).toBeNull()
  await page.hide()
  expect(callback).not.toHaveBeenCalled()
})

it('requires a page instance', () => {
  stubWx({})
  const { View } = observer()
  expect(() => act(() => { mount(<View />) })).toThrow(/useKeyboardHeight.*createReactPage/)
})

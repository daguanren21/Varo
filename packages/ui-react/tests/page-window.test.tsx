// @vitest-environment node
import type { MiniProgramPageAdapter } from '@weapp-vite/react'
import type { ReactPageDefinition, ReactPageWindow } from '../src/lib/varo-react-page'
import { act, useState } from 'react'
import { expect, it, onTestFinished, vi } from 'vitest'
import { createReactPage, usePageWindow, useReactPage } from '../src/lib/varo-react-page'
import { mount } from './host'

const dimensions = { windowWidth: 390, windowHeight: 760, pixelRatio: 3, screenWidth: 390, screenHeight: 844 }
type Resize = (event: { size: { windowWidth: number, windowHeight: number } }) => void

function stubWx(api: object) {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('wx', api)
  onTestFinished(() => { vi.unstubAllGlobals() })
}

function listen(getWindowInfo: () => unknown) {
  const listeners = new Set<Resize>()
  stubWx({
    getWindowInfo,
    onWindowResize(callback: Resize) { listeners.add(callback) },
    offWindowResize(callback: Resize) { listeners.delete(callback) },
  })
  return listeners
}

function resize(callback: Resize) {
  // The queued event may describe an older size than getWindowInfo().
  return act(async () => callback({ size: { windowWidth: 320, windowHeight: 480 } }))
}

function observer() {
  const renders: (ReactPageWindow | null)[] = []
  function View() {
    renders.push(usePageWindow())
    return null
  }
  return { View, renders, current: () => renders.at(-1) }
}

async function load(page: ReactPageDefinition, name = '') {
  const host: MiniProgramPageAdapter = { setData(_payload, done) { done?.() } }
  const unload = () => act(async () => page.onUnload.call(host))
  onTestFinished(async () => { await unload() })
  await act(async () => page.onLoad.call(host, { name }))
  return {
    show: () => act(async () => page.onShow.call(host)),
    hide: () => act(async () => page.onHide.call(host)),
    unload,
  }
}

it('copies and freezes the safe area and skips renders for equivalent native readings', async () => {
  const area = { left: 0, top: 47, right: 390, bottom: 810 }
  let native = { ...dimensions, safeArea: { ...area, width: 390, height: 763 }, statusBarHeight: 47 }
  const listeners = listen(() => native)
  const { View, current, renders } = observer()
  const page = await load(createReactPage(View))
  expect(current()).toBeNull()
  expect(listeners.size).toBe(0)
  await page.show()
  const first = current()
  expect(first).toStrictEqual({ ...dimensions, safeArea: area })
  expect(Object.isFrozen(first)).toBe(true)
  expect(Object.isFrozen(first?.safeArea)).toBe(true)
  expect(first?.safeArea).not.toBe(native.safeArea)
  const count = renders.length
  native = { ...native, safeArea: { ...native.safeArea } }
  await resize([...listeners][0])
  expect(renders).toHaveLength(count)
  native.safeArea.top = 50
  expect(first?.safeArea?.top).toBe(47)
  await resize([...listeners][0])
  expect(current()?.safeArea?.top).toBe(50)
  expect(first?.safeArea?.top).toBe(47)
})

it('refreshes on restore, rejecting stale callbacks without disturbing another instance of the route', async () => {
  const info = { ...dimensions }
  const listeners = listen(() => info)
  const first = observer()
  const second = observer()
  const route = createReactPage(() => useReactPage().query.name === 'first' ? <first.View /> : <second.View />)
  const a = await load(route, 'first')
  await a.show()
  const [stale] = listeners
  await a.hide()
  expect(listeners.size).toBe(0)
  expect(first.current()).toBeNull()
  info.windowHeight = 600
  await resize(stale)
  expect(first.current()).toBeNull()
  await a.show()
  expect(first.current()?.windowHeight).toBe(600)
  const [live] = listeners
  const b = await load(route, 'second')
  await b.show()
  expect(listeners.size).toBe(2)
  info.windowHeight = 540
  await resize(stale)
  expect(first.current()?.windowHeight).toBe(600)
  await resize(live)
  expect(first.current()?.windowHeight).toBe(540)
  expect(second.current()?.windowHeight).toBe(600)
  await a.unload()
  expect(listeners.size).toBe(1)
  await resize(live)
  expect(second.current()?.windowHeight).toBe(600)
  await resize([...listeners][0])
  expect(second.current()?.windowHeight).toBe(540)
  await b.unload()
  expect(listeners.size).toBe(0)
})

it('shares a listener until the last consumer unmounts on a visible page', async () => {
  const info = { ...dimensions }
  const listeners = listen(() => info)
  const first = observer()
  const second = observer()
  let setCount!: (count: number) => void
  const page = await load(createReactPage(() => {
    const [count, update] = useState(2)
    setCount = update
    return (
      <>
        {count > 0 && <first.View />}
        {count > 1 && <second.View />}
      </>
    )
  }))
  await page.show()
  expect(listeners.size).toBe(1)
  info.pixelRatio = 2
  await resize([...listeners][0])
  expect(first.current()?.pixelRatio).toBe(2)
  expect(second.current()?.pixelRatio).toBe(2)
  await act(async () => setCount(1))
  expect(listeners.size).toBe(1)
  info.pixelRatio = 1
  await resize([...listeners][0])
  expect(first.current()?.pixelRatio).toBe(1)
  await act(async () => setCount(0))
  expect(listeners.size).toBe(0)
})

it.each(['onWindowResize', 'offWindowResize'])('reads only on show when only %s exists', async (method) => {
  const info = { ...dimensions }
  const callback = vi.fn()
  stubWx({ getWindowInfo: () => info, [method]: callback })
  const { View, current } = observer()
  const page = await load(createReactPage(View))
  await page.show()
  expect(current()).toStrictEqual({ ...dimensions, safeArea: null })
  await page.hide()
  info.windowWidth = 360
  await page.show()
  expect(current()?.windowWidth).toBe(360)
  expect(callback).not.toHaveBeenCalled()
})

it('requires a page instance and leaves unrelated pages unsubscribed', async () => {
  const getWindowInfo = vi.fn(() => dimensions)
  const listeners = listen(getWindowInfo)
  const { View } = observer()
  expect(() => act(() => { mount(<View />) })).toThrow(/usePageWindow.*createReactPage/)
  const page = await load(createReactPage(() => null))
  await page.show()
  expect(getWindowInfo).not.toHaveBeenCalled()
  expect(listeners.size).toBe(0)
})

it('exposes no synthetic dimensions without getWindowInfo', async () => {
  stubWx({})
  const { View, current } = observer()
  const page = await load(createReactPage(View))
  await page.show()
  expect(current()).toBeNull()
})

it('clears a failed reading and recovers on the next resize', async () => {
  let failed = false
  const listeners = listen(() => {
    if (failed) { throw new Error('Window unavailable') }
    return dimensions
  })
  const { View, current } = observer()
  const page = await load(createReactPage(View))
  await page.show()
  expect(current()?.windowWidth).toBe(390)
  failed = true
  await resize([...listeners][0])
  expect(current()).toBeNull()
  failed = false
  await resize([...listeners][0])
  expect(current()).toStrictEqual({ ...dimensions, safeArea: null })
})

// @vitest-environment node
import type { MiniProgramPageAdapter, SerializedHostNode } from '@weapp-vite/react'
import type { FunctionComponent } from 'react'
import { act } from 'react'
import { afterEach, expect, it, onTestFinished, vi } from 'vitest'
import { VBackTop } from '../src'
import { createReactPage, usePageScrollThreshold, useReactPage } from '../src/lib/varo-react-page'
import { mount } from './host'

afterEach(() => { vi.unstubAllGlobals() })

function scrollRoute(View: FunctionComponent) {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const page = createReactPage(View, { pageScroll: true })
  return async (id = '') => {
    let nodes: SerializedHostNode[] = []
    const host: MiniProgramPageAdapter = {
      setData(payload, done) {
        const { root } = payload
        const children = root && typeof root === 'object' && 'cn' in root ? root.cn : payload['root.cn']
        if (Array.isArray(children)) { nodes = children }
        done?.()
      },
    }
    onTestFinished(() => page.onUnload.call(host))
    await act(async () => {
      page.onLoad.call(host, { id })
      page.onShow.call(host)
    })
    return {
      nodes: () => nodes,
      scroll: (scrollTop: number) => act(async () => page.onPageScroll.call(host, { scrollTop })),
      hide: () => act(async () => page.onHide.call(host)),
      show: () => act(async () => page.onShow.call(host)),
      unload: () => act(async () => page.onUnload.call(host)),
      tap: ({ sid }: SerializedHostNode) => act(async () => page.__weapp_vite_react_event.call(host, {
        type: 'tap',
        currentTarget: { dataset: { sid } },
      })),
    }
  }
}

it('crosses 200px inclusively without rendering the page or unrelated threshold subscribers', async () => {
  const samples: boolean[] = []
  let views = 0
  function WatchTop() {
    samples.push(usePageScrollThreshold(0))
    return null
  }
  const open = scrollRoute(() => {
    useReactPage()
    views++
    return (
      <>
        <WatchTop />
        <VBackTop id="jump" />
      </>
    )
  })
  const page = await open()
  expect(samples.at(-1)).toBe(false)
  const initial = samples.length
  const renders = views
  await page.scroll(1)
  expect(samples.at(-1)).toBe(true)
  await page.scroll(199)
  expect(page.nodes()).toEqual([])
  await page.scroll(200)
  expect(page.nodes()[0].p?.id).toBe('jump')
  await page.scroll(480)
  await page.scroll(199)
  expect(page.nodes()).toEqual([])
  await page.scroll(0)
  expect(samples.slice(initial)).toEqual([true, false])
  expect(views).toBe(renders)
})

it('restores each page position but never routes a hidden, replaced or unloaded SID to a live button', async () => {
  const pageScrollTo = vi.fn()
  vi.stubGlobal('wx', { pageScrollTo })
  const taps: (string | undefined)[] = []
  const open = scrollRoute(() => {
    const { query } = useReactPage()
    return <VBackTop onClick={() => taps.push(query.id)} />
  })
  const first = await open('first')
  await first.scroll(240)
  const old = first.nodes()[0]
  await first.hide()
  expect(first.nodes()).toEqual([])
  await first.scroll(0)
  const second = await open('second')
  expect(second.nodes()).toEqual([])
  await second.scroll(320)
  const current = second.nodes()[0]
  await first.tap(old)
  await second.tap(current)
  expect(pageScrollTo).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ scrollTop: 0, duration: 300 }))
  await second.unload()
  await first.show()
  await second.scroll(0)
  await second.tap(current)
  await first.tap(old)
  expect(taps).toEqual(['second'])
  await first.tap(first.nodes()[0])
  expect(taps).toEqual(['second', 'first'])
  expect(pageScrollTo).toHaveBeenCalledTimes(2)
})

it('ignores disabled taps, reports native failures as errors and retires pending callbacks', async () => {
  const pageScrollTo = vi.fn<(options: WechatMiniprogram.PageScrollToOption) => void>()
  vi.stubGlobal('wx', { pageScrollTo })
  const errors: Error[] = []
  let disabledClicks = 0
  const open = scrollRoute(() => (
    <>
      <VBackTop disabled onClick={() => { disabledClicks++ }} />
      <VBackTop duration={0} onError={error => errors.push(error)} />
    </>
  ))
  const page = await open()
  await page.scroll(200)
  const [disabled, active] = page.nodes()
  await page.tap(disabled)
  expect(disabledClicks).toBe(0)
  expect(pageScrollTo).not.toHaveBeenCalled()
  await page.tap(active)
  await page.tap(active)
  expect(pageScrollTo).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ scrollTop: 0, duration: 0 }))
  pageScrollTo.mock.calls[0][0].fail!({ errMsg: 'pageScrollTo:fail denied' })
  expect(errors[0]).toBeInstanceOf(Error)
  expect(errors[0].message).toContain('denied')
  await page.tap(active)
  pageScrollTo.mock.calls[0][0].fail!({ errMsg: 'pageScrollTo:fail stale' })
  await page.tap(active)
  expect(pageScrollTo).toHaveBeenCalledTimes(2)
  await page.hide()
  pageScrollTo.mock.calls[1][0].fail!({ errMsg: 'pageScrollTo:fail hidden' })
  await page.show()
  await page.tap(page.nodes()[1])
  await page.unload()
  pageScrollTo.mock.calls[2][0].fail!({ errMsg: 'pageScrollTo:fail late' })
  expect(errors).toHaveLength(1)
})

it('releases a synchronously failed scroll and accepts another tap without hiding the control', async () => {
  const failure = new Error('unavailable on this host')
  const pageScrollTo = vi.fn().mockImplementationOnce(() => { throw failure })
  vi.stubGlobal('wx', { pageScrollTo })
  const errors: Error[] = []
  const onClick = vi.fn()
  const open = scrollRoute(() => <VBackTop onClick={onClick} onError={error => errors.push(error)} />)
  const page = await open()
  await page.scroll(210)
  await page.tap(page.nodes()[0])
  expect(errors).toEqual([failure])
  expect(onClick).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ type: 'tap' }))
  await page.tap(page.nodes()[0])
  expect(pageScrollTo).toHaveBeenCalledTimes(2)
  expect(onClick).toHaveBeenCalledTimes(2)
})

it('reports a missing pageScrollTo API without throwing through the tap handler', async () => {
  vi.stubGlobal('wx', {})
  const errors: Error[] = []
  const open = scrollRoute(() => <VBackTop onError={error => errors.push(error)} />)
  const page = await open()
  await page.scroll(200)
  await page.tap(page.nodes()[0])
  expect(errors).toEqual([expect.any(Error)])
})

it('keeps a custom target controlled without a page provider, including zero threshold and duration', () => {
  const pageScrollTo = vi.fn()
  vi.stubGlobal('wx', { pageScrollTo })
  const clicks: string[] = []
  const requests: number[] = []
  const button = (scrollTop: number, disabled = false) => (
    <VBackTop
      scrollTop={scrollTop}
      onScrollToTop={duration => requests.push(duration)}
      threshold={0}
      duration={0}
      disabled={disabled}
      onClick={event => clicks.push(event.type)}
    />
  )
  const { nodes, root, dispatch } = mount(button(0))
  expect(nodes()).toEqual([])
  root.render(button(1))
  const visible = nodes()[0]
  dispatch(visible)
  expect(requests).toEqual([0])
  expect(nodes()).toHaveLength(1)
  root.render(button(1, true))
  dispatch(nodes()[0])
  root.render(button(0))
  expect(nodes()).toEqual([])
  dispatch(visible)
  expect(clicks).toEqual(['tap'])
  expect(requests).toEqual([0])
  expect(pageScrollTo).not.toHaveBeenCalled()
})

it('rejects page mode without a provider or without page scroll registration', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  expect(() => act(() => { mount(<VBackTop />) })).toThrow(/page/i)
  const page = createReactPage(() => <VBackTop />)
  expect(page).not.toHaveProperty('onPageScroll')
  expect(() => act(() => page.onLoad.call({ setData(_, done) { done?.() } }))).toThrow(/page/i)
})

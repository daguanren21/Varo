// @vitest-environment node
import type { SwiperInstance, VSwiperProps } from '../src'
import { Text } from '@weapp-vite/react'
import { act, createRef, useState } from 'react'
import { expect, it, vi } from 'vitest'
import { VSwiper, VSwiperItem } from '../src'
import { mount } from './host'

const slides = ['lake', 'river', 'city'].map(name => <VSwiperItem key={name}><Text>{name}</Text></VSwiperItem>)

function event(page: ReturnType<typeof mount>, current: number, source: string, currentItemId?: string, type = 'change') {
  page.root.dispatchEvent({
    type,
    currentTarget: { dataset: { sid: page.nodes()[0].sid } },
    detail: { current, currentItemId, source },
  })
}

it('renders only native items under swiper and accepts real touch and autoplay changes once', () => {
  const onChange = vi.fn()
  const onAnimationFinish = vi.fn()
  const onClick = vi.fn()
  const page = mount(
    <VSwiper
      defaultCurrent={1}
      autoPlay
      loop
      interval={2500}
      duration={200}
      direction="vertical"
      indicator
      ariaLabel="Gallery"
      height="300rpx"
      onChange={onChange}
      onAnimationFinish={onAnimationFinish}
    >
      <>{slides.slice(0, 2)}</>
      {false}
      <VSwiperItem itemId="last" onClick={onClick}><Text>Last</Text></VSwiperItem>
    </VSwiper>,
  )
  const host = () => page.nodes()[0]
  expect(host()).toMatchObject({
    nn: 'varo-swiper',
    st: 'height:300rpx',
    p: { value: { current: 1, autoplay: true, circular: true, vertical: true, indicatorDots: true, interval: 2500, duration: 200, ariaLabel: 'Gallery' } },
  })
  expect(host().cn?.map(node => node.nn)).toEqual(['varo-swiper-item', 'varo-swiper-item', 'varo-swiper-item'])
  expect(host().cn?.map(node => node.p?.value)).toEqual([{ itemId: 'lake' }, { itemId: 'river' }, { itemId: 'last' }])
  event(page, 2, 'touch', 'last')
  event(page, 2, 'touch')
  event(page, 0, '')
  event(page, 0, 'unexpected')
  event(page, 3, 'autoplay')
  event(page, 0.5, 'touch')
  event(page, -1, 'touch')
  event(page, 0, 'touch', 'retired')
  expect(onChange).toHaveBeenCalledExactlyOnceWith(2, 'touch')
  expect(host().p?.value).toMatchObject({ current: 2 })
  event(page, 1, 'touch', 'river', 'animationfinish')
  event(page, 2, 'touch', 'last', 'animationfinish')
  expect(onAnimationFinish).toHaveBeenCalledExactlyOnceWith(2)
  page.dispatch(host().cn![2].cn![0])
  expect(onClick).toHaveBeenCalledOnce()
  event(page, 0, 'autoplay')
  expect(onChange.mock.calls).toEqual([[2, 'touch'], [0, 'autoplay']])
  expect(host().p?.value).toMatchObject({ current: 0 })
})

it('writes back a declined controlled swipe without replacing mounted slides and ignores delayed programmatic echoes', () => {
  const change = vi.fn()
  const render = (current: number) => <VSwiper current={current} onChange={change}>{slides}</VSwiper>
  const page = mount(render(0))
  const ids = page.nodes()[0].cn!.map(item => item.sid)
  page.setData.mockClear()
  event(page, 1, 'touch')
  expect(change).toHaveBeenCalledExactlyOnceWith(1, 'touch')
  expect(page.nodes()[0].p?.value).toMatchObject({ current: 0 })
  expect(JSON.stringify(page.setData.mock.calls.at(-1))).toContain('"current":0')
  page.root.render(render(2))
  event(page, 1, '')
  event(page, 0, 'autoplay')
  expect(change).toHaveBeenCalledOnce()
  expect(page.nodes()[0].p?.value).toMatchObject({ current: 2 })
  expect(page.nodes()[0].cn!.map(item => item.sid)).toEqual(ids)
})

it('accepts a synchronous owner update and ignores bubbled control changes', () => {
  const onChange = vi.fn()
  function Gallery() {
    const [current, setCurrent] = useState(0)
    return (
      <VSwiper current={current} onChange={(index) => { setCurrent(index); onChange(index) }}>
        {slides}
      </VSwiper>
    )
  }
  const page = mount(<Gallery />)
  page.root.dispatchEvent({ type: 'change', currentTarget: { dataset: { sid: page.nodes()[0].cn![0].sid } }, detail: { current: 1, source: 'touch' } })
  expect(onChange).not.toHaveBeenCalled()
  event(page, 2, 'touch')
  expect(page.nodes()[0].p?.value).toMatchObject({ current: 2 })
  expect(onChange).toHaveBeenCalledExactlyOnceWith(2)
})

it('supports React 19 ref navigation, clamps changing lists and never wraps implicitly', () => {
  const ref = createRef<SwiperInstance>()
  const onChange = vi.fn()
  const render = (count: number, loop = false) => (
    <VSwiper ref={ref} onChange={onChange} autoPlay indicator loop={loop} defaultCurrent={2}>{slides.slice(0, count)}</VSwiper>
  )
  const page = mount(render(0))
  expect(page.nodes()).toEqual([])
  page.root.render(render(3))
  expect(page.nodes()[0].p?.value).toMatchObject({ current: 2 })
  act(() => { ref.current?.next(); ref.current?.to(-1); ref.current?.to(3) })
  expect(onChange).not.toHaveBeenCalled()
  act(() => { ref.current?.prev(); ref.current?.prev() })
  expect(onChange.mock.calls).toEqual([[1, 'api'], [0, 'api']])
  page.root.render(render(3, true))
  act(() => { ref.current?.prev() })
  expect(page.nodes()[0].p?.value).toMatchObject({ current: 2 })
  act(() => { ref.current?.next() })
  expect(page.nodes()[0].p?.value).toMatchObject({ current: 0 })
  act(() => { ref.current?.to(2) })
  page.root.render(render(1, true))
  expect(page.nodes()[0].p?.value).toMatchObject({ current: 0, autoplay: false, indicatorDots: false, circular: false })
  page.root.render(render(3))
  expect(page.nodes()[0].p?.value).toMatchObject({ current: 0 })
  expect(onChange).toHaveBeenCalledTimes(5)
  page.root.render(null)
  expect(ref.current).toBeNull()
})

it('uses the visible bounded index for controlled navigation and rejects stale identities after reordering', () => {
  const ref = createRef<SwiperInstance>()
  const onChange = vi.fn()
  const page = mount(<VSwiper current={99} ref={ref} onChange={onChange}>{slides}</VSwiper>)
  event(page, 2, 'touch', 'city')
  ref.current?.prev()
  expect(onChange).toHaveBeenCalledExactlyOnceWith(1, 'api')
  page.root.render(<VSwiper current={0} onChange={onChange}>{[slides[2], slides[0]]}</VSwiper>)
  event(page, 1, 'touch', 'river')
  expect(onChange).toHaveBeenCalledOnce()
  event(page, 1, 'touch', 'lake')
  expect(onChange).toHaveBeenLastCalledWith(1, 'touch')
})

const duplicateSlides = (
  <>
    <VSwiperItem itemId="same" />
    <VSwiperItem itemId="same" />
  </>
)

it.each<[VSwiperProps, RegExp]>([
  [{ children: <Text /> }, /only accepts/],
  [{ children: duplicateSlides }, /unique/],
  [{ interval: 0 }, /interval/],
  [{ duration: -1 }, /duration/],
])('rejects invalid carousel options and child layouts', (props, reason) => {
  expect(() => act(() => { mount(<VSwiper {...props} />) })).toThrow(reason)
})

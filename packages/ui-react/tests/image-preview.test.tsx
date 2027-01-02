// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import { View } from '@weapp-vite/react'
import { act } from 'react'
import { expect, it, vi } from 'vitest'
import { VImagePreview } from '../src'
import { NativeTouchView } from '../src/lib/varo-react-host'
import { mount } from './host'

const images = [
  '/lake.png',
  { id: 'river', src: '/river.png', alt: 'River', caption: 'At dawn' },
  { id: 'city', src: '/city.png', caption: 'At night' },
] as const

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

function preview(element: ReactNode) {
  const page = mount(element)
  function find(name: string, nodes: readonly SerializedHostNode[] = page.nodes()): SerializedHostNode | undefined {
    for (const node of nodes) {
      if (node.nn === name || node.cl?.split(' ').includes(`varo-image-preview__${name}`)) { return node }
      const child = node.cn && find(name, node.cn)
      if (child) { return child }
    }
  }
  function fire(node: SerializedHostNode, type: string, detail: Record<string, unknown>) {
    page.root.dispatchEvent({ type, currentTarget: { dataset: { sid: node.sid } }, detail })
  }
  const swiper = () => find('varo-swiper')!
  function itemId(index: number) {
    const value = swiper().cn?.[index]?.p?.value
    if (!value || typeof value !== 'object' || !('itemId' in value) || typeof value.itemId !== 'string') {
      throw new Error(`Missing swiper item ID at ${index}`)
    }
    return value.itemId
  }
  const swipe = (current: number, currentItemId = itemId(current), source = 'touch') => fire(swiper(), 'change', { current, currentItemId, source })
  const tap = (name: string) => page.dispatch(find(name)!)
  const counter = () => text(find('counter')!)
  return { ...page, counter, find, fire, itemId, swipe, swiper, tap }
}

it('mounts nothing while hidden or empty and silently bounds a shrinking gallery', () => {
  const notify = vi.fn()
  const events = { onChange: notify, onVisibleChange: notify, onClose: notify }
  const page = preview(<VImagePreview images={images} {...events} />)
  expect(page.nodes()).toEqual([])
  const render = (count: number) => <VImagePreview visible images={images.slice(0, count)} current={2} {...events} />
  page.root.render(render(3))
  expect(page.counter()).toBe('3 / 3')
  page.root.render(render(2))
  expect(page.swiper().p?.value).toMatchObject({ current: 1 })
  expect(text(page.find('caption')!)).toBe('At dawn')
  page.root.render(render(1))
  expect(page.find('prev')).toBeUndefined()
  expect(page.find('next')).toBeUndefined()
  expect(page.find('varo-image')!.p?.value).toMatchObject({ src: '/lake.png', mode: 'aspectFit' })
  const close = page.find('close')!
  page.root.render(render(0))
  expect(page.nodes()).toEqual([])
  page.dispatch(close)
  expect(notify).not.toHaveBeenCalled()
})

it('keeps the owner’s slide and visibility when swipe, button and close requests are declined', () => {
  const onChange = vi.fn()
  const onVisibleChange = vi.fn()
  const onClose = vi.fn()
  const props = { images, onChange, onVisibleChange, onClose, defaultVisible: true, current: 1 }
  const page = preview(<VImagePreview {...props} visible={false} />)
  expect(page.nodes()).toEqual([])
  page.root.render(<VImagePreview {...props} visible />)
  page.swipe(2)
  expect(page.swiper().p?.value).toMatchObject({ current: 1 })
  page.tap('prev')
  page.tap('next')
  page.tap('close')
  expect(onChange.mock.calls).toEqual([[2, 'touch'], [0, 'api'], [2, 'api']])
  expect(onVisibleChange).toHaveBeenCalledExactlyOnceWith(false)
  expect(onClose).toHaveBeenCalledExactlyOnceWith(1)
  expect(onVisibleChange).toHaveBeenCalledBefore(onClose)
  expect(page.counter()).toBe('2 / 3')
  expect(page.swiper().p?.value).toMatchObject({ current: 1 })
})

it('tracks native swipes and button changes without wrapping or echoing and closes on the displayed slide', () => {
  const onChange = vi.fn()
  const onClose = vi.fn()
  const page = preview(<VImagePreview defaultVisible images={images} onChange={onChange} onClose={onClose} />)
  expect(page.nodes()[0].cl?.split(' ')).toContain('varo-image-preview')
  expect(page.counter()).toBe('1 / 3')
  expect(page.swiper().p?.value).toMatchObject({ circular: false })
  expect(page.swiper().cn!.map(item => item.nn)).toEqual(['varo-swiper-item', 'varo-swiper-item', 'varo-swiper-item'])
  const prev = page.find('prev')
  if (prev) { page.dispatch(prev) }
  page.swipe(1)
  expect(text(page.find('caption')!)).toBe('At dawn')
  page.tap('next')
  const next = page.find('next')
  if (next) { page.dispatch(next) }
  page.swipe(1, undefined, '')
  expect(page.counter()).toBe('3 / 3')
  expect(onChange.mock.calls).toEqual([[1, 'touch'], [2, 'api']])
  page.tap('close')
  expect(onClose).toHaveBeenCalledExactlyOnceWith(2)
  expect(page.nodes()).toEqual([])
})

it('wraps in both directions and rejects a delayed swipe for a replaced item at the same index', () => {
  const onChange = vi.fn()
  const props = { defaultVisible: true, loop: true, onChange }
  const page = preview(<VImagePreview {...props} images={images} />)
  expect(page.swiper().p?.value).toMatchObject({ circular: true })
  page.tap('prev')
  expect(page.counter()).toBe('3 / 3')
  page.tap('next')
  expect(page.counter()).toBe('1 / 3')
  const retiredId = page.itemId(1)
  page.root.render(<VImagePreview {...props} images={[images[0], images[2]]} />)
  page.swipe(1, retiredId)
  expect(page.counter()).toBe('1 / 2')
  page.swipe(1)
  expect(page.counter()).toBe('2 / 2')
  page.root.render(<VImagePreview {...props} images={[images[0]]} />)
  page.root.render(<VImagePreview {...props} images={images} />)
  expect(page.counter()).toBe('1 / 3')
  expect(onChange.mock.calls).toEqual([[2, 'api'], [0, 'api'], [1, 'touch']])
})

it('mounts only the active neighborhood, including wraparound, and ignores taps from adjacent slides', () => {
  const album = Array.from({ length: 12 }, (_, i) => `/image-${i}.jpg`)
  const close = vi.fn()
  const outside = vi.fn()
  const page = preview(
    <View onTap={outside}>
      <VImagePreview defaultVisible images={album} loop closeOnClickImage showIndex={false} onClose={close} />
    </View>,
  )
  const loaded = () => page.swiper().cn!.map(slide => Boolean(page.find('varo-image', slide.cn ?? [])))
  expect(loaded()).toEqual(album.map((_, i) => i <= 1 || i === 11))
  expect(page.find('counter')).toBeUndefined()
  const retired = page.find('varo-image', page.swiper().cn![0].cn!)!
  page.dispatch(page.find('varo-image', page.swiper().cn![1].cn!)!)
  expect(close).not.toHaveBeenCalled()
  page.swipe(5)
  expect(loaded()).toEqual(album.map((_, i) => i >= 4 && i <= 6))
  page.dispatch(retired)
  expect(close).not.toHaveBeenCalled()
  page.dispatch(page.find('varo-image', page.swiper().cn![5].cn!)!)
  expect(close).toHaveBeenCalledExactlyOnceWith(5)
  expect(outside).not.toHaveBeenCalled()
  expect(page.find('varo-swiper')).toBeUndefined()
})

it('never turns a queued zoom tap into a close request after the tap policy changes', () => {
  const close = vi.fn()
  const view = (dismiss: boolean) => (
    <VImagePreview visible images={images} zoomable closeOnClickImage={dismiss} onClose={close} />
  )
  const page = preview(view(false))
  const old = page.find('varo-image')!
  page.root.render(view(true))
  page.dispatch(old)
  expect(close).not.toHaveBeenCalled()
  page.tap('varo-image')
  expect(close).toHaveBeenCalledExactlyOnceWith(0)
})

it('only accepts tap-to-close from the current visit to the active image', () => {
  const close = vi.fn()
  const page = preview(<VImagePreview visible images={images} closeOnClickImage onClose={close} />)
  const first = () => page.find('varo-image', page.swiper().cn![0].cn!)!
  const previous = first()
  page.swipe(1)
  const adjacent = first()
  page.swipe(0)
  page.dispatch(previous)
  page.dispatch(adjacent)
  expect(close).not.toHaveBeenCalled()
  page.dispatch(first())
  expect(close).toHaveBeenCalledExactlyOnceWith(0)
})

it('keeps numeric item IDs distinct from positions even when a positional item is replaced in place', () => {
  const named = { id: '1', src: '/a.jpg' }
  const change = vi.fn()
  const page = preview(<VImagePreview visible images={[named, '/b.jpg']} onChange={change} />)
  const position = page.itemId(1)
  expect(page.itemId(0)).not.toBe(position)
  page.root.render(<VImagePreview visible images={['/b.jpg', named]} onChange={change} />)
  page.swipe(1, position)
  expect(change).not.toHaveBeenCalled()
  page.swipe(1)
  expect(change).toHaveBeenCalledExactlyOnceWith(1, 'touch')
})

it('does not forward gallery touches to an enclosing gesture owner', () => {
  const outside = vi.fn()
  const page = preview(
    <NativeTouchView value={{}} onTouchStart={outside} onTouchMove={outside} onTouchEnd={outside} onTouchCancel={outside}>
      <VImagePreview defaultVisible images={images} />
    </NativeTouchView>,
  )
  const modal = page.find('varo-modal-view')!
  for (const event of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) {
    page.fire(modal, event, { touches: [] })
  }
  expect(outside).not.toHaveBeenCalled()
  page.swipe(1)
  expect(page.counter()).toBe('2 / 3')
})

it('retires a failed source even when the same item ID is reused', () => {
  const render = (src: string) => <VImagePreview visible images={[{ id: 'same', src }]} />
  const page = preview(render('/a.jpg'))
  const first = page.find('varo-image')!
  page.fire(first, 'error', { errMsg: 'missing' })
  const staleRetry = page.find('retry')!
  page.root.render(render('/b.jpg'))
  page.dispatch(staleRetry)
  page.fire(first, 'error', { errMsg: 'late' })
  expect(page.find('retry')).toBeUndefined()
  expect(page.find('varo-image')!.p?.value).toMatchObject({ src: '/b.jpg' })
})

it('rejects empty sources and ambiguous identities while visible', () => {
  expect(() => act(() => { mount(<VImagePreview visible images={['   ']} />) })).toThrow(/source/)
  expect(() => act(() => { mount(<VImagePreview visible images={[{ src: '/a.jpg', id: ' ' }]} />) })).toThrow(/IDs/)
  expect(() => act(() => { mount(<VImagePreview visible images={[images[1], images[1]]} />) })).toThrow(/unique/)
})

it('ignores late loads after retry and reports native image details with the gallery index', () => {
  const onLoad = vi.fn()
  const onError = vi.fn()
  const page = preview(<VImagePreview images={images} defaultVisible defaultCurrent={1} onLoad={onLoad} onError={onError} />)
  const image = () => page.find('varo-image', page.swiper().cn![1].cn!)!
  const original = image()
  expect(original.p?.value).toMatchObject({ src: '/river.png', alt: 'River', mode: 'aspectFit' })
  const error = { errMsg: 'image not found' }
  page.fire(original, 'error', error)
  expect(onError).toHaveBeenCalledExactlyOnceWith(1, expect.objectContaining({ type: 'error', detail: error }))
  page.tap('retry')
  const retry = image()
  expect(retry.p?.value).toMatchObject({ src: '/river.png' })
  const detail = { width: 480, height: 360 }
  page.fire(original, 'load', detail)
  expect(onLoad).not.toHaveBeenCalled()
  page.fire(retry, 'load', detail)
  expect(onLoad).toHaveBeenCalledExactlyOnceWith(1, expect.objectContaining({ type: 'load', detail }))
  expect(page.find('retry')).toBeUndefined()
  expect(page.counter()).toBe('2 / 3')
})

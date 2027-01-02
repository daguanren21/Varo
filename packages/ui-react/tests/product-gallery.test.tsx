// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ProductGalleryImage } from '../src'
import { View } from '@weapp-vite/react'
import { act } from 'react'
import { expect, it, vi } from 'vitest'
import { VProductGallery } from '../src'
import { mount } from './host'

const front = { id: 'front', src: '/front.jpg', alt: 'Front' }
const back = { id: 'back', src: '/back.jpg', caption: 'Back pocket' }
const images = [front, back] as const

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

function depth(node: SerializedHostNode): number {
  return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0
}

function gallery(element: ReactNode) {
  const page = mount(element)
  function find(name: string, roots: readonly SerializedHostNode[] = page.nodes()): SerializedHostNode | undefined {
    for (const node of roots) {
      if (node.nn === name || node.cl?.split(' ').includes(name)) { return node }
      const child = node.cn && find(name, node.cn)
      if (child) { return child }
    }
  }
  function swipe(node: SerializedHostNode, current: number, source = 'touch', currentItemId?: string) {
    page.root.dispatchEvent({ type: 'change', currentTarget: { dataset: { sid: node.sid } }, detail: { source, current, currentItemId } })
  }
  const part = (name: string) => find(`varo-product-gallery__${name}`)
  const modal = (name: string) => find(`varo-image-preview__${name}`)
  const image = (swiper: SerializedHostNode, index: number) => find('varo-image__img', swiper.cn![index].cn!)!
  const counter = () => text(part('counter')!)
  return { ...page, part, modal, image, swipe, counter }
}

it('moves one cursor between product images and full-screen navigation without accepting retired gestures', () => {
  const onChange = vi.fn()
  const page = gallery(<VProductGallery images={images} id="photos" className="hero" height="360rpx" duration={200} onChange={onChange} />)
  const frame = page.nodes()[0]
  expect(frame).toMatchObject({ p: { id: 'photos' }, st: 'height:360rpx' })
  expect(frame.cl?.split(' ')).toContain('hero')
  expect(depth(frame)).toBeLessThanOrEqual(4)
  const swiper = page.part('swiper')!
  expect(swiper.p?.value).toMatchObject({ current: 0, duration: 200 })
  expect(page.image(swiper, 0).p?.value).toMatchObject({ src: front.src, alt: front.alt, mode: 'aspectFit' })
  expect(page.counter()).toBe('1 / 2')
  const previous = page.part('preview')!
  expect(text(previous)).toBe('查看大图')
  page.dispatch(page.image(swiper, 1))
  page.swipe(swiper, 1, 'touch', back.id)
  page.dispatch(previous)
  page.dispatch(page.image(swiper, 0))
  expect(page.modal('swiper')).toBeUndefined()
  expect(page.counter()).toBe('2 / 2')
  page.dispatch(page.image(page.part('swiper')!, 1))
  expect(page.nodes()[0]).toMatchObject({ sid: frame.sid, st: frame.st })
  expect(page.nodes()[1].nn).toBe('varo-modal-view')
  expect(depth(page.nodes()[1])).toBeLessThanOrEqual(4)
  const fullscreen = page.modal('swiper')!
  expect(fullscreen.p?.value).toMatchObject({ current: 1, duration: 200 })
  expect(text(page.modal('caption')!)).toBe('Back pocket')
  page.swipe(swiper, 0)
  expect(text(page.modal('counter')!)).toBe('2 / 2')
  page.dispatch(page.modal('prev')!)
  expect(page.counter()).toBe('1 / 2')
  page.swipe(fullscreen, 1)
  page.dispatch(page.modal('close')!)
  page.swipe(fullscreen, 0)
  page.swipe(swiper, 0)
  expect(page.part('swiper')!.p?.value).toMatchObject({ current: 1 })
  expect(onChange.mock.calls).toEqual([[1, 'touch'], [0, 'api'], [1, 'touch']])
})

it('does not reopen from a delayed tap after swiping away and back to the same photo', () => {
  const page = gallery(<VProductGallery images={images} />)
  const original = page.image(page.part('swiper')!, 0)
  page.swipe(page.part('swiper')!, 1)
  const adjacent = page.image(page.part('swiper')!, 0)
  page.swipe(page.part('swiper')!, 0)
  page.dispatch(original)
  page.dispatch(adjacent)
  expect(page.modal('swiper')).toBeUndefined()
  page.dispatch(page.image(page.part('swiper')!, 0))
  expect(text(page.modal('caption')!)).toBe('Front')
})

it('clamps controlled values and lets the owner decline both gestures and navigation requests', () => {
  const onChange = vi.fn()
  const render = (current: number) => <VProductGallery images={images} current={current} previewText="Zoom" onChange={onChange} />
  const page = gallery(render(99))
  expect(page.counter()).toBe('2 / 2')
  page.swipe(page.part('swiper')!, 0)
  expect(page.part('swiper')!.p?.value).toMatchObject({ current: 1 })
  expect(text(page.part('preview')!)).toBe('Zoom')
  page.dispatch(page.part('preview')!)
  page.dispatch(page.modal('prev')!)
  expect(text(page.modal('counter')!)).toBe('2 / 2')
  page.root.render(render(-1))
  const fullscreen = page.modal('swiper')!
  expect(fullscreen.p?.value).toMatchObject({ current: 0 })
  page.swipe(fullscreen, 1, '')
  page.swipe(fullscreen, 1)
  expect(text(page.modal('counter')!)).toBe('1 / 2')
  page.dispatch(page.modal('close')!)
  expect(page.counter()).toBe('1 / 2')
  expect(onChange.mock.calls).toEqual([[0, 'touch'], [0, 'api'], [1, 'touch']])
})

it('resets only on ordered ID changes, retiring both surviving image taps and unlabelled swipes', () => {
  const onChange = vi.fn()
  const render = (photos: readonly ProductGalleryImage[]) => <VProductGallery images={photos} defaultCurrent={1} onChange={onChange} />
  const page = gallery(render(images))
  const swiper = page.part('swiper')!
  expect(page.counter()).toBe('2 / 2')
  page.swipe(swiper, 0)
  page.root.render(render([{ ...front, src: '/new.jpg' }, back]))
  expect(page.counter()).toBe('1 / 2')
  const button = page.part('preview')!
  const photo = page.image(page.part('swiper')!, 0)
  page.root.render(render([back, front]))
  page.dispatch(button)
  page.dispatch(photo)
  page.swipe(swiper, 0)
  expect(page.modal('swiper')).toBeUndefined()
  expect(page.counter()).toBe('2 / 2')
  page.dispatch(page.part('preview')!)
  const retired = page.modal('swiper')!
  page.root.render(render(images))
  page.swipe(retired, 0)
  expect(page.modal('swiper')).toBeUndefined()
  expect(page.counter()).toBe('2 / 2')
  page.root.render(render([]))
  expect(page.nodes()).toEqual([])
  expect(onChange).toHaveBeenCalledExactlyOnceWith(0, 'touch')
})

it('isolates taps from the parent and closes a disabled preview without disabling swipes', () => {
  const parent = vi.fn()
  const render = (preview: boolean) => <View onTap={parent}><VProductGallery images={images} preview={preview} /></View>
  const page = gallery(render(true))
  page.dispatch(page.part('preview')!)
  page.dispatch(page.modal('next')!)
  page.root.render(render(false))
  expect(page.part('preview')).toBeUndefined()
  expect(page.counter()).toBe('2 / 2')
  page.dispatch(page.image(page.part('swiper')!, 1))
  page.swipe(page.part('swiper')!, 0)
  expect(page.counter()).toBe('1 / 2')
  const inactive = page.image(page.part('swiper')!, 0)
  page.root.render(render(true))
  page.dispatch(inactive)
  expect(page.modal('swiper')).toBeUndefined()
  expect(parent).not.toHaveBeenCalled()
})

it('opens a failed image for retry and shows a fresh request on return', () => {
  const page = gallery(<VProductGallery images={[front]} />)
  const original = page.image(page.part('swiper')!, 0)
  page.dispatch(original, 'error')
  expect(page.counter()).toBe('1 / 1')
  page.dispatch(page.part('slide')!.cn![0])
  const failed = page.image(page.modal('swiper')!, 0)
  page.dispatch(failed, 'error')
  page.dispatch(page.modal('retry')!)
  const retry = page.image(page.modal('swiper')!, 0)
  expect(retry.p?.value).toMatchObject({ src: front.src })
  page.dispatch(retry, 'load')
  page.dispatch(page.modal('close')!)
  page.dispatch(original, 'error')
  expect(page.image(page.part('swiper')!, 0).p?.value).toMatchObject({ src: front.src })
})

it('rejects duplicate or blank identities and blank sources before preview', () => {
  expect(() => act(() => { mount(<VProductGallery images={[front, front]} />) })).toThrow(/unique/)
  expect(() => act(() => { mount(<VProductGallery images={[{ ...front, id: ' ' }]} />) })).toThrow(/IDs/)
  expect(() => act(() => { mount(<VProductGallery images={[front, { ...back, src: ' ' }]} />) })).toThrow(/source/)
})

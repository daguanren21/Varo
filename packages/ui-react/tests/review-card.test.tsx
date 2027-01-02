// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { VReviewCardProps } from '../src'
import { act } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { VReviewCard } from '../src'
import { mount } from './host'

const review: VReviewCardProps = { reviewId: 'first', author: 'Lin', body: '轻\n𠮷好' }

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

function checkHosts(node: SerializedHostNode, depth = 0) {
  expect(depth).toBeLessThanOrEqual(3)
  expect(['view', 'text', 'button', '#text']).toContain(node.nn)
  node.cn?.forEach(child => checkHosts(child, depth + 1))
}

function label(button: SerializedHostNode) {
  return button.cn!.find(child => text(child))!
}

function card(initial: Partial<VReviewCardProps> = {}) {
  const render = (props: Partial<VReviewCardProps>) => <VReviewCard {...review} {...props} />
  const page = mount(render(initial))
  function find(name: string, nodes: readonly SerializedHostNode[] = page.nodes()): SerializedHostNode | undefined {
    for (const node of nodes) {
      if (node.cl?.split(' ').includes(`varo-review-card__${name}`)) { return node }
      const child = node.cn && find(name, node.cn)
      if (child) { return child }
    }
  }
  const body = () => text(find('body')!)
  const toggle = () => find('toggle')!
  const helpful = () => find('helpful')!
  return { ...page, find, body, toggle, helpful, update: (props: Partial<VReviewCardProps>) => page.root.render(render(props)) }
}

describe('WeChat React review card', () => {
  it('previews 120 code points without splitting a character or dropping line breaks', () => {
    const prefix = `${'好'.repeat(118)}\n𠮷`
    const page = card({ body: prefix })
    expect(page.body()).toBe(prefix)
    expect(page.find('toggle')).toBeUndefined()
    expect(page.find('rating')).toBeUndefined()
    expect(page.find('helpful')).toBeUndefined()

    const body = `${prefix}尾`
    page.update({ body, rating: 4.5, createdAt: 'Yesterday', helpfulCount: 0, id: 'entry', style: 'color:red', className: 'featured' })
    const root = page.nodes()[0]
    checkHosts(root)
    expect(root.cl?.split(' ')).toEqual(expect.arrayContaining(['varo-review-card', 'featured']))
    expect(root.p?.id).toBe('entry')
    expect(root.st).toContain('color:red')
    expect(text(page.find('author')!)).toBe('Lin')
    expect(text(page.find('rating')!)).toContain('4.5')
    expect(text(root)).toContain('Yesterday')
    for (const action of [page.toggle(), page.helpful()]) {
      expect(action.nn).toBe('button')
      expect(action.cl?.split(' ')).toContain('varo-button')
    }
    expect(page.body()).toBe(`${prefix}…`)
    expect(text(page.toggle())).toBe('展开全文')
    page.dispatch(label(page.toggle()))
    expect(page.body()).toBe(body)
    expect(text(page.toggle())).toBe('收起全文')
    page.dispatch(label(page.toggle()))
    expect(page.body()).toBe(`${prefix}…`)
    page.update({ rating: 0 })
    expect(page.find('rating')).toBeUndefined()
    expect(page.find('toggle')).toBeUndefined()
    expect(page.body()).toBe(review.body)
  })

  it('keeps disclosure through vote updates but resets on a new review or edited body', () => {
    const props = { previewLength: 3, expandText: 'More', collapseText: 'Less' }
    const page = card(props)
    expect(text(page.toggle())).toBe('More')
    expect(page.body()).toBe('轻\n𠮷…')
    page.dispatch(label(page.toggle()))
    page.update({ ...props, helpfulCount: 7 })
    expect(text(page.toggle())).toBe('Less')
    expect(page.body()).toBe(review.body)
    const next = { ...props, reviewId: 'second', helpfulCount: 7 }
    page.update(next)
    expect(page.body()).toBe('轻\n𠮷…')
    page.dispatch(label(page.toggle()))
    expect(page.body()).toBe(review.body)
    page.update({ ...next, body: '轻\n𠮷新内容' })
    expect(page.body()).toBe('轻\n𠮷…')
    page.dispatch(label(page.toggle()))
    expect(page.body()).toBe('轻\n𠮷新内容')
  })

  it('requests the review ID without changing the count or marking a declined vote', () => {
    const onHelpful = vi.fn()
    const page = card({ helpfulCount: 0 })
    expect(text(page.helpful())).toBe('有帮助 0')
    expect(page.helpful().p?.disabled).toBe(true)
    page.update({ helpfulByViewer: true })
    expect(text(page.helpful())).toContain('已标记有帮助')
    expect(page.helpful().p?.disabled).toBe(true)
    page.update({ onHelpful })
    page.dispatch(label(page.helpful()))
    expect(onHelpful).toHaveBeenCalledExactlyOnceWith('first')
    page.update({ helpfulCount: 0, onHelpful })
    page.dispatch(label(page.helpful()))
    expect(text(page.helpful())).toBe('有帮助 0')
    page.dispatch(label(page.helpful()))
    expect(onHelpful.mock.calls).toEqual([['first'], ['first'], ['first']])
    page.update({ helpfulCount: 1, helpfulByViewer: true, onHelpful })
    expect(text(page.helpful())).toBe('已标记有帮助 1')
    page.dispatch(label(page.helpful()))
    expect(onHelpful).toHaveBeenCalledTimes(3)
  })

  it('does not redirect nested taps to a different review with identical content', () => {
    const onHelpful = vi.fn()
    const props = { previewLength: 3, onHelpful }
    const page = card(props)
    const oldToggle = page.toggle()
    const oldVote = page.helpful()
    page.update({ ...props, reviewId: 'second' })
    page.dispatch(label(oldToggle))
    page.dispatch(label(oldVote))
    expect(page.body()).toBe('轻\n𠮷…')
    page.dispatch(oldToggle)
    page.dispatch(oldVote)
    expect(page.body()).toBe('轻\n𠮷…')
    expect(onHelpful).not.toHaveBeenCalled()
    page.dispatch(label(page.toggle()))
    expect(page.body()).toBe(review.body)
    expect(onHelpful).not.toHaveBeenCalled()
    page.dispatch(label(page.helpful()))
    expect(onHelpful).toHaveBeenCalledExactlyOnceWith('second')
  })

  it.each([
    { state: 'disabled', lock: { disabled: true }, caption: 'Vote 0' },
    { state: 'loading', lock: { loading: true, loadingText: 'Sending' }, caption: 'Sending' },
    { state: 'marked', lock: { helpfulByViewer: true, markedText: 'Voted' }, caption: 'Voted 0' },
    { state: 'missing handler', lock: { onHelpful: undefined }, caption: 'Vote 0' },
  ])('locks only voting and retires old targets across $state transitions', ({ lock, caption }) => {
    const onHelpful = vi.fn()
    const props = { previewLength: 3, helpfulText: 'Vote', helpfulCount: 0, onHelpful }
    const page = card(props)
    const enabled = page.helpful()
    page.update({ ...props, ...lock })
    const blocked = page.helpful()
    expect(blocked.p?.disabled).toBe(true)
    expect(text(blocked)).toBe(caption)
    page.dispatch(blocked)
    page.dispatch(label(blocked))
    page.dispatch(label(page.toggle()))
    expect(page.body()).toBe(review.body)
    page.update(props)
    for (const stale of [enabled, blocked]) {
      page.dispatch(stale)
      page.dispatch(label(stale))
    }
    expect(onHelpful).not.toHaveBeenCalled()
    expect(text(page.helpful())).toBe('Vote 0')
    page.dispatch(label(page.helpful()))
    expect(onHelpful).toHaveBeenCalledExactlyOnceWith('first')
  })

  it('accepts the maximum rating and safe integer count and preview limits', () => {
    const page = card({ rating: 5, helpfulCount: Number.MAX_SAFE_INTEGER, previewLength: Number.MAX_SAFE_INTEGER })
    expect(text(page.find('rating')!)).toContain('5')
    expect(text(page.helpful())).toBe(`有帮助 ${Number.MAX_SAFE_INTEGER}`)
    expect(page.body()).toBe(review.body)
  })

  it('rejects blank IDs, invalid ratings, counts and preview lengths', () => {
    for (const reviewId of ['', '  ']) {
      expect(() => act(() => { card({ reviewId }) })).toThrow(/reviewId/i)
    }
    for (const rating of [-0.1, 5.1, Number.NaN, Infinity]) {
      expect(() => act(() => { card({ rating }) })).toThrow(/rating/i)
    }
    for (const helpfulCount of [-1, 1.5, Number.MAX_SAFE_INTEGER + 1, Number.NaN]) {
      expect(() => act(() => { card({ helpfulCount }) })).toThrow(/helpfulCount/i)
    }
    for (const previewLength of [-1, 0, 1.5, Number.MAX_SAFE_INTEGER + 1, Number.NaN]) {
      expect(() => act(() => { card({ previewLength }) })).toThrow(/previewLength/i)
    }
  })
})

// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import { Text, View } from '@weapp-vite/react'
import { describe, expect, it, vi } from 'vitest'
import { VToast, VToastRegion } from '../src'
import { mount } from './host'

function depth(node: SerializedHostNode): number {
  return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0
}

describe('WeChat React toast', () => {
  it('morphs a pending notification in place and removes the indicator for text', () => {
    const page = mount(<VToast visible type="loading" position="top" message="Saving" />)
    const [pending] = page.nodes()
    expect(pending.cl).toContain('varo-toast--top')
    expect(pending.cn![0].cn![0].cl).toContain('varo-toast__spinner')
    for (const type of ['success', 'warning', 'danger'] as const) {
      page.root.render(<VToast visible type={type} title={type} message="Saved locally" position="bottom" />)
      const [toast] = page.nodes()
      expect(toast.sid).toBe(pending.sid)
      expect(toast.cl).toContain(`varo-toast--${type}`)
      expect(toast.cl).toContain('varo-toast--bottom')
      const [icon, body] = toast.cn!
      expect(icon.cl).toContain('varo-toast__icon')
      expect(icon.cn).toBeUndefined()
      expect(body.cn![0].cn![0].v).toBe(type)
      expect(body.cn![1].v).toBe('Saved locally')
    }
    page.root.render(<VToast visible message={0} title="" actionText="" />)
    const [plain] = page.nodes()
    expect(plain.cl).toContain('varo-toast--text')
    expect(plain.cl).toContain('varo-toast--middle')
    expect(plain.cn).toHaveLength(1)
    expect(plain.cn![0].cn![0].v).toBe('0')
  })

  it('stacks inline in caller order, preserving zero and empty children within the host depth limit', () => {
    const emptyText = ''
    const page = mount(
      <VToastRegion inline position="bottom" id="queue" className="queue" style="gap:4px">
        <VToast visible type="loading" title={0} message="pending" id="first" className="notice" style={{ opacity: 0.8 }}>
          <Text>Saving</Text>
        </VToast>
        <VToast visible={false} message="hidden" />
        <VToast visible message="fallback">{0}</VToast>
        <VToast visible message="fallback">{emptyText}</VToast>
      </VToastRegion>,
    )
    const [region] = page.nodes()
    expect(region.cl).toContain('varo-inline-true')
    expect(region.cl).toContain('varo-position-bottom')
    expect(region.cl).toContain('queue')
    expect(region.p?.id).toBe('queue')
    expect(region.st).toBe('gap:4px')
    expect(depth(region)).toBeLessThanOrEqual(4)
    expect(region.cn).toHaveLength(3)
    const [loading, zero, empty] = region.cn!
    expect(loading.p?.id).toBe('first')
    expect(loading.cl).toContain('notice')
    expect(loading.st).toBe('opacity:0.8')
    expect(loading.cn![1].cn!.map(node => node.cn![0].v)).toEqual(['0', 'Saving'])
    expect(zero.cn![0].cn![0].v).toBe('0')
    expect(empty.cn![0].cn).toBeUndefined()
  })

  it('isolates panel, action and close taps and stays visible when the owner refuses dismissal', () => {
    const outside = vi.fn()
    const action = vi.fn()
    const change = vi.fn()
    const close = vi.fn()
    const page = mount(
      <View onTap={outside}>
        <VToast visible title="Saved" actionText="Undo" closeable onAction={action} onVisibleChange={change} onClose={close} />
      </View>,
    )
    const [body, undo, dismiss] = page.nodes()[0].cn![0].cn!
    page.dispatch(body.cn![0])
    expect(action).not.toHaveBeenCalled()
    expect(undo.cn![0].v).toBe('Undo')
    page.dispatch(undo)
    expect(action).toHaveBeenCalledExactlyOnceWith()
    expect(change).not.toHaveBeenCalled()
    expect(close).not.toHaveBeenCalled()
    page.dispatch(dismiss)
    expect(change).toHaveBeenCalledExactlyOnceWith(false)
    expect(close).toHaveBeenCalledExactlyOnceWith()
    expect(change).toHaveBeenCalledBefore(close)
    page.dispatch(page.nodes()[0].cn![0].cn![1])
    expect(action).toHaveBeenCalledTimes(2)
    expect(outside).not.toHaveBeenCalled()
    page.dispatch(page.nodes()[0])
    expect(outside).toHaveBeenCalledTimes(1)
  })

  it('removes actions while hidden and ignores late taps on dismissed controls', () => {
    const props = { actionText: 'Retry', closeable: true, onAction: vi.fn(), onVisibleChange: vi.fn(), onClose: vi.fn() }
    const page = mount(<VToast {...props} />)
    expect(page.nodes()).toEqual([])
    page.root.render(<VToast {...props} visible />)
    const [, retry, dismiss] = page.nodes()[0].cn!
    page.root.render(<VToast {...props} visible={false} />)
    expect(page.nodes()).toEqual([])
    page.dispatch(retry)
    page.dispatch(dismiss)
    expect(props.onAction).not.toHaveBeenCalled()
    expect(props.onVisibleChange).not.toHaveBeenCalled()
    expect(props.onClose).not.toHaveBeenCalled()
  })
})

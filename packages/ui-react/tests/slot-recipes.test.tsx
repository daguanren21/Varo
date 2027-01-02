// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import { describe, expect, it, vi } from 'vitest'
import { VBadge, VButton, VCard, VInput } from '../src'
import { mount } from './host'

function findPart(root: SerializedHostNode, name: string): SerializedHostNode | undefined {
  if (root.cl?.split(' ').includes(name)) { return root }
  for (const child of root.cn ?? []) {
    const match = findPart(child, name)
    if (match) { return match }
  }
}

describe('WeChat React slot classes', () => {
  it('does not remount stateful card or badge descendants when an override is added or removed', () => {
    const view = (styled: boolean) => (
      <VCard classNames={styled ? { content: 'styled-card' } : undefined}>
        <VBadge classNames={styled ? { content: 'styled-badge' } : undefined}>
          <VInput />
        </VBadge>
      </VCard>
    )
    const page = mount(view(false))
    const field = () => findPart(page.nodes()[0], 'varo-input__control')!
    const id = field().sid
    page.dispatch(field(), 'input', 'Unsubmitted')
    for (const styled of [true, false]) {
      page.root.render(view(styled))
      expect(field().sid).toBe(id)
      expect(field().p?.value).toBe('Unsubmitted')
    }
  })

  it('changes button state without losing the label or enabling a locked tap', () => {
    const click = vi.fn()
    const view = (loading: boolean) => (
      <VButton loading={loading} className="px-6" classNames={{ root: 'px-1', label: 'caption', loadingIcon: 'busy' }} onClick={click}>
        Save
      </VButton>
    )
    const page = mount(view(true))
    const button = () => page.nodes()[0]
    expect(button().cl?.split(' ')).toContain('px-6')
    expect(button().cl).not.toContain('px-1')
    expect(findPart(button(), 'busy')?.cl).toContain('varo-button__loading-icon')
    page.dispatch(button())
    expect(click).not.toHaveBeenCalled()
    page.root.render(view(false))
    expect(findPart(button(), 'busy')).toBeUndefined()
    const label = findPart(button(), 'caption')!
    expect(label.cn?.[0].v).toBe('Save')
    page.dispatch(label)
    expect(click).toHaveBeenCalledOnce()
  })

  it('keeps the native field value and scoped classes through an appearance change', () => {
    const page = mount(<VInput variant="filled" classNames={{ body: 'frame', control: 'field' }} />)
    const root = () => page.nodes()[0]
    expect(findPart(root(), 'frame')?.cl).toContain('varo-input__body')
    const input = findPart(root(), 'field')!
    expect(input.cl).toContain('varo-input__control')
    page.dispatch(input, 'input', 'Draft')
    page.root.render(<VInput variant="underline" classNames={{ control: 'updated' }} />)
    expect(findPart(root(), 'updated')?.p?.value).toBe('Draft')
    expect(findPart(root(), 'frame')).toBeUndefined()
    expect(findPart(root(), 'field')).toBeUndefined()
  })

  it('isolates card content from headers and preserves the bounded badge count inside it', () => {
    const page = mount(
      <VCard size="lg" title="Trip" footer="Actions" classNames={{ title: 'heading', content: 'details', footer: 'actions' }}>
        <VBadge content={105} max={99} size="sm" classNames={{ root: 'pill', content: 'count' }} />
      </VCard>,
    )
    const [card] = page.nodes()
    const content = findPart(card, 'details')!
    expect(findPart(card, 'heading')?.cn?.[0].v).toBe('Trip')
    expect(findPart(card, 'actions')?.cn?.[0].v).toBe('Actions')
    expect(findPart(content, 'actions')).toBeUndefined()
    expect(findPart(content, 'heading')).toBeUndefined()
    expect(findPart(findPart(content, 'pill')!, 'count')?.cn?.[0].v).toBe('99+')
  })
})

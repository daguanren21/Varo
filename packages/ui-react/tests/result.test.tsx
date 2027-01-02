// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { ResultAction, ResultStatus, VResultProps } from '../src'
import { Text, View } from '@weapp-vite/react'
import { act } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { VButton, VIcon, VResult } from '../src'
import { mount } from './host'

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

function depth(node: SerializedHostNode): number {
  return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0
}

const slots = ['primary', 'secondary'] as const

function result(initial: Partial<VResultProps> = {}) {
  const parent = vi.fn()
  const primary = { text: '查看清单', onClick: vi.fn() } satisfies ResultAction
  const secondary = { text: '继续添加', onClick: vi.fn() } satisfies ResultAction
  const render = (props: Partial<VResultProps>) => (
    <View onTap={parent}>
      <VResult title="已保存" resultId="private-entry-42" primary={primary} secondary={secondary} {...props} />
    </View>
  )
  const page = mount(render(initial))
  const row = () => page.nodes()[0].cn![0]
  const part = (name: string, node = row()) => node.cn!.find(child => child.cl?.split(' ').includes(`varo-result__${name}`))!
  const button = (slot: typeof slots[number]) => part(slot, part('actions'))
  function queued() {
    const targets = slots.map(button)
    return () => {
      for (const target of targets) {
        page.dispatch(target)
        page.dispatch(target.cn![0])
      }
    }
  }
  const update = (props: Partial<VResultProps>) => page.root.render(render(props))
  return { ...page, parent, primary, secondary, row, part, button, queued, update }
}

describe('WeChat React result', () => {
  it('defaults to a static info result and keeps business identity out of the host tree', () => {
    const page = result({ id: 'feedback', className: ['trip', { saved: true }], style: 'width:280px', primary: undefined, secondary: undefined })
    expect(page.row()).toMatchObject({ p: { id: 'feedback' }, st: 'width:280px' })
    expect(page.row().cl?.split(' ')).toEqual(expect.arrayContaining(['varo-result', 'varo-status-info', 'trip', 'saved']))
    expect(text(page.row())).toBe('已保存')
    expect(page.part('actions')).toBeUndefined()
    expect(JSON.stringify(page.nodes())).not.toContain('private-entry-42')
    page.dispatch(page.part('title'))
    page.dispatch(page.part('icon').cn![0])
    expect(page.parent).not.toHaveBeenCalled()
  })

  it.each(['info', 'success', 'warning', 'error'] as const)('shows the matching SVG icon for %s', (status) => {
    const page = result({ status })
    const reference = mount(<VIcon name={status === 'error' ? 'danger' : status} />)
    const mask = (node: SerializedHostNode) => node.st?.split('data:image/svg+xml,')[1]
    const icon = page.part('icon').cn![0]
    expect(page.row().cl).toContain(`varo-status-${status}`)
    expect(mask(icon)).toBeTruthy()
    expect(mask(icon)).toBe(mask(reference.nodes()[0]))
  })

  it('replaces the default icon and keeps zero and interactive content between title and description', () => {
    const page = result({ icon: <Text>清单</Text>, children: 0, description: '仅保存在本地', primary: undefined, secondary: undefined })
    expect(text(page.row())).toBe('清单已保存0仅保存在本地')
    expect(JSON.stringify(page.part('icon'))).not.toContain('data:image/svg+xml,')
    const detail = vi.fn()
    page.update({ busy: true, children: <VButton onClick={detail}>查看详情</VButton> })
    expect(page.part('content').nn).toBe('view')
    expect(depth(page.row())).toBeLessThanOrEqual(4)
    page.dispatch(page.part('content').cn![0].cn![0])
    expect(detail).toHaveBeenCalledTimes(1)
    expect(page.primary.onClick).not.toHaveBeenCalled()
    expect(page.secondary.onClick).not.toHaveBeenCalled()
    expect(page.parent).not.toHaveBeenCalled()
  })

  it('keeps long multiline content and button labels intact within the default depth including raw text', () => {
    const long = `本地清单\n${'unbroken'.repeat(30)}`
    const page = result({
      title: long,
      description: long,
      children: long,
      busy: true,
      primary: { text: long, onClick: vi.fn() },
      secondary: { text: long, onClick: vi.fn() },
    })
    expect(depth(page.row())).toBeLessThanOrEqual(4)
    for (const field of ['title', 'content', 'description']) { expect(text(page.part(field))).toBe(long) }
    for (const slot of slots) { expect(text(page.button(slot))).toBe(long) }
  })

  it('dispatches only the requested action without a host argument or a parent tap', () => {
    const page = result()
    for (const slot of slots) { expect(page.button(slot).nn).toBe('button') }
    page.dispatch(page.button('primary').cn![0])
    expect(page.primary.onClick.mock.calls).toEqual([[]])
    expect(page.secondary.onClick).not.toHaveBeenCalled()
    page.dispatch(page.button('secondary'))
    page.dispatch(page.part('actions'))
    page.dispatch(page.row())
    expect(page.primary.onClick.mock.calls).toEqual([[]])
    expect(page.secondary.onClick.mock.calls).toEqual([[]])
    expect(page.parent).not.toHaveBeenCalled()
  })

  it.each(['busy', 'disabled'] as const)('discards taps queued before and during %s, even after unlock', (lock) => {
    const page = result()
    const before = page.queued()
    page.update({ [lock]: true })
    if (lock === 'busy') { expect(text(page.part('busy'))).toContain('处理中') }
    for (const slot of slots) { expect(page.button(slot).p?.disabled).toBe(true) }
    const during = page.queued()
    before()
    during()
    page.update({})
    before()
    during()
    expect(page.part('busy')).toBeUndefined()
    for (const slot of slots) {
      expect(page[slot].onClick).not.toHaveBeenCalled()
      page.dispatch(page.button(slot))
      expect(page[slot].onClick).toHaveBeenCalledTimes(1)
    }
    expect(page.parent).not.toHaveBeenCalled()
  })

  for (const slot of slots) {
    const other = slot === 'primary' ? 'secondary' : 'primary'
    it.each(['hidden', 'disabled', 'renamed'] as const)(`retires only the ${slot} target when %s`, (change) => {
      const page = result()
      const old = page.button(slot)
      const live = page.button(other)
      const action = page[slot]
      page.update({ [slot]: change === 'hidden' ? undefined : { ...action, disabled: change === 'disabled', text: change === 'renamed' ? '修改' : action.text } })
      if (change === 'hidden') { expect(page.button(slot)).toBeUndefined() }
      if (change === 'disabled') {
        expect(page.button(slot).p?.disabled).toBe(true)
        page.dispatch(page.button(slot).cn![0])
      }
      page.dispatch(old)
      page.dispatch(live.cn![0])
      page.update({})
      page.dispatch(old.cn![0])
      expect(action.onClick).not.toHaveBeenCalled()
      expect(page[other].onClick.mock.calls).toEqual([[]])
      expect(page.parent).not.toHaveBeenCalled()
    })
  }

  it.each([
    { resultId: 'another-entry' },
    { status: 'warning' as const },
    { title: '另一个结果' },
    { description: '数据已更新' },
    { children: 0 },
    { icon: '清单' },
  ])('never retargets old button or label taps on replacement and restoration: %j', (change) => {
    const page = result()
    const before = page.queued()
    page.update(change)
    before()
    page.update({})
    before()
    expect(page.primary.onClick).not.toHaveBeenCalled()
    expect(page.secondary.onClick).not.toHaveBeenCalled()
    expect(page.parent).not.toHaveBeenCalled()
  })

  it.each([
    { title: ' \n' },
    { status: 'constructor' as ResultStatus },
    { status: 'danger' as ResultStatus },
    { primary: { text: ' ', onClick: vi.fn() } },
    { secondary: { text: '', onClick: vi.fn(), disabled: true } },
  ])('rejects invalid titles, statuses and action text even when locked: %j', (invalid) => {
    expect(() => act(() => { mount(<VResult title="已保存" busy {...invalid} />) })).toThrow(/title|status|text/i)
  })
})

// @vitest-environment jsdom

import type { AgentMemoryEntry, MemoryAction } from './components/agent-ui/agent-memory-panel.types'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import AgentMemoryRow from './components/agent-ui/agent-memory-row.vue'
import AgentMemoryPanel from './components/agent-ui/AgentMemoryPanel.vue'
import VButton from './components/ui/v-button.vue'

enableAutoUnmount(afterEach)

const style: AgentMemoryEntry = { id: 'style', revision: 'a', title: '回答风格', text: '先说结论', paused: false }
const date: AgentMemoryEntry = { id: 'date', revision: 'b', title: '日期格式', text: '使用年月日', paused: true }
const entries = [style, date]

function mountPanel() {
  const wrapper = mount(AgentMemoryPanel, { props: { entries } })
  const button = (label: string) => wrapper.get<HTMLButtonElement>(`button[aria-label="${label}"]`)
  const field = (title = style.title) => wrapper.get<HTMLTextAreaElement>(`textarea[aria-label="记忆内容 ${title}"]`)
  // Replay a captured native detail at the panel boundary, even after the row has unmounted.
  const queued = (id: string) => {
    const row = wrapper.findAllComponents(AgentMemoryRow).find(item => item.props('row')?.id === id)!
    const key = row.props('row')!.key
    const deliver = row.vm.$.vnode.props!.onAction as (action: MemoryAction) => void
    return (kind: MemoryAction['kind'], text = '') => deliver(kind === 'input' ? { key, kind, text } : { key, kind })
  }
  return { wrapper, button, field, queued }
}

describe('native AgentMemoryPanel', () => {
  it('handles initial empty properties and binds queued clicks to the first populated row', async () => {
    const { wrapper } = mountPanel()
    const items = wrapper.findAllComponents(AgentMemoryRow).map(item => item.props('row')!)
    const row = mount(AgentMemoryRow, { props: { row: null } })
    expect(row.find('button').exists()).toBe(false)
    await row.setProps({ row: items[0] })
    const delayed = row.getComponent(VButton).vm.$.vnode.props!.onClick as () => void
    await row.get('button').trigger('click')
    await row.setProps({ row: items[1] })
    delayed()
    expect(row.emitted('action')).toEqual([[{ key: items[0].key, kind: 'edit' }]])
    await wrapper.setProps({ entries: [] })
    expect(wrapper.get('[role="status"]').text()).toBe('暂无长期记忆')
    await wrapper.setProps({ entries: [{ ...style, revision: '' }] })
    expect(wrapper.get('[role="alert"]').text()).toBe('记忆标识或版本无效')
    expect(wrapper.find('button').exists()).toBe(false)
  })

  it('locks disabled and read-only controls and exposes only bounded pause and resume intents', async () => {
    const { wrapper, button, queued } = mountPanel()
    const stale = queued('style')
    const privateEntry = { ...date, readonly: true, source: '内部元数据' }
    await wrapper.setProps({ entries: [privateEntry, style], disabled: true })
    expect(wrapper.text()).not.toContain(privateEntry.source)
    expect(wrapper.text()).toContain('记忆管理已停用')
    expect(wrapper.get('[aria-label="日期格式"]').text()).toContain('只读')
    expect(wrapper.get('[aria-label="日期格式"]').find('button').exists()).toBe(false)
    expect(button('暂停 回答风格').element.disabled).toBe(true)
    queued('style')('pause')
    await wrapper.setProps({ disabled: false, readonly: true })
    expect(wrapper.find('button').exists()).toBe(false)
    await wrapper.setProps({ readonly: false })
    stale('pause')
    queued('style')('resume')
    expect(wrapper.emitted('intent')).toBeUndefined()
    await button('暂停 回答风格').trigger('click')
    expect(wrapper.get('[aria-label="回答风格"]').text()).toContain('使用中')
    await wrapper.setProps({ entries: [{ ...style, paused: true, revision: 'c' }] })
    expect(wrapper.text()).toContain('已暂停')
    await button('恢复 回答风格').trigger('click')
    expect(wrapper.emitted('intent')).toEqual([
      [{ kind: 'pause', id: 'style', revision: 'a' }],
      [{ kind: 'resume', id: 'style', revision: 'c' }],
    ])
  })

  it('validates, locks and retries a raw draft without sending unrelated fields or stale saves', async () => {
    const { wrapper, button, field, queued } = mountPanel()
    await button('编辑 回答风格').trigger('click')
    expect(field().element.value).toBe(style.text)
    expect(button('保存 回答风格').element.disabled).toBe(true)
    await field().setValue('  ')
    expect(wrapper.text()).toContain('记忆内容不能为空')
    queued('style')('save')
    await field().setValue('长'.repeat(281))
    expect(wrapper.text()).toContain('最多输入 280 个字符')
    queued('style')('save')
    expect(wrapper.emitted('intent')).toBeUndefined()
    await field().setValue('  分点说明  ')
    const submitted = queued('style')
    await button('保存 回答风格').trigger('click')
    submitted('save')
    await wrapper.setProps({ entries: [{ ...style, saving: true }, date] })
    expect(wrapper.get('[role="status"]').text()).toBe('正在保存')
    expect(field().element.disabled).toBe(true)
    expect(button('恢复 日期格式').element.disabled).toBe(false)
    const locked = queued('style')
    locked('save')
    await wrapper.setProps({ entries: [date, { ...style, error: '保存失败' }] })
    locked('input', '过期输入')
    submitted('save')
    expect(wrapper.get('[role="alert"]').text()).toBe('保存失败')
    expect(field().element.value).toBe('  分点说明  ')
    const edit = { kind: 'edit', id: 'style', revision: 'a', text: '分点说明' }
    expect(wrapper.emitted('intent')).toEqual([[edit]])
    await button('重试保存 回答风格').trigger('click')
    expect(wrapper.emitted('intent')).toEqual([[edit], [edit]])
    await wrapper.setProps({ entries: [{ ...style, revision: 'c', text: '分点回答' }, date] })
    expect(wrapper.find('textarea').exists()).toBe(false)
    expect(wrapper.text()).toContain('分点回答')
  })

  it('keeps drafts with their entries through reordering but drops them on replacement or removal', async () => {
    const { wrapper, button, field, queued } = mountPanel()
    await button('编辑 回答风格').trigger('click')
    await field().setValue('风格草稿')
    const stale = queued('style')
    await button('编辑 日期格式').trigger('click')
    expect(field(date.title).element.value).toBe(date.text)
    await field(date.title).setValue('日期草稿')
    await wrapper.setProps({ entries: [date, style] })
    expect(field().element.value).toBe('风格草稿')
    expect(field(date.title).element.value).toBe('日期草稿')
    await wrapper.setProps({ entries: [{ ...style, revision: 'c' }] })
    expect(wrapper.find('textarea').exists()).toBe(false)
    await wrapper.setProps({ entries })
    await button('编辑 日期格式').trigger('click')
    expect(field(date.title).element.value).toBe(date.text)
    await button('编辑 回答风格').trigger('click')
    await field().setValue('简短')
    stale('input', '过期内容')
    stale('save')
    expect(wrapper.emitted('intent')).toBeUndefined()
    await button('保存 回答风格').trigger('click')
    expect(wrapper.emitted('intent')).toEqual([[{ kind: 'edit', id: 'style', revision: 'a', text: '简短' }]])
  })

  it('requires fresh consent after cancellation and failure, consuming each confirmation only once', async () => {
    const { wrapper, button, queued } = mountPanel()
    queued('style')('confirm')
    await button('删除 回答风格').trigger('click')
    const cancelled = queued('style')
    await button('取消删除 回答风格').trigger('click')
    await button('删除 回答风格').trigger('click')
    cancelled('confirm')
    expect(wrapper.emitted('intent')).toBeUndefined()
    const consumed = queued('style')
    await button('确认删除 回答风格').trigger('click')
    consumed('confirm')
    expect(wrapper.text()).toContain(style.text)
    await wrapper.setProps({ entries: [{ ...style, error: '删除失败' }] })
    await button('删除 回答风格').trigger('click')
    consumed('confirm')
    const remove = { kind: 'delete', id: 'style', revision: 'a' }
    expect(wrapper.emitted('intent')).toEqual([[remove]])
    await button('确认删除 回答风格').trigger('click')
    expect(wrapper.emitted('intent')).toEqual([[remove], [remove]])
  })

  it.each([
    { entries: [{ ...style, revision: 'c' }] },
    { entries: [{ ...style, id: 'new' }] },
    { entries: [{ ...style, readonly: true }] },
    { entries: [{ ...style, saving: true }] },
    { disabled: true },
    { readonly: true },
  ])('rejects stale deletion after a host change or panel teardown: %j', async (change) => {
    const { wrapper, button, queued } = mountPanel()
    await button('删除 回答风格').trigger('click')
    const stale = queued('style')
    await wrapper.setProps(change)
    stale('confirm')
    expect(wrapper.find('[aria-label="确认删除 回答风格"]').exists()).toBe(false)
    await wrapper.setProps({ entries, disabled: false, readonly: false })
    await button('删除 回答风格').trigger('click')
    stale('confirm')
    expect(wrapper.emitted('intent')).toBeUndefined()
    const pending = queued('style')
    wrapper.unmount()
    pending('confirm')
    expect(wrapper.emitted('intent')).toBeUndefined()
  })
})

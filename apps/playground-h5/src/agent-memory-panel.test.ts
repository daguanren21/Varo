// @vitest-environment jsdom

import type { AgentMemoryEntry } from './components/agent-ui/agent-memory-panel.types'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import AgentMemoryPanel from './components/agent-ui/AgentMemoryPanel.vue'
import { VButton } from './components/ui/button'
import { VInput } from './components/ui/input'

enableAutoUnmount(afterEach)

const style: AgentMemoryEntry = { id: 'style', revision: 'a', title: '回答风格', text: '先说结论', paused: false }
const date: AgentMemoryEntry = { id: 'date', revision: 'b', title: '日期格式', text: '使用年月日', paused: true }
const entries = [style, date]

function mountPanel() {
  const wrapper = mount(AgentMemoryPanel, { props: { entries }, attachTo: document.body })
  const button = (label: string) => wrapper.get<HTMLButtonElement>(`button[aria-label="${label}"]`)
  const field = (title = style.title) => wrapper.get<HTMLTextAreaElement>(`textarea[aria-label="记忆内容 ${title}"]`)
  const queued = (label: string) => wrapper.findAllComponents(VButton)
    .find(item => item.attributes('aria-label') === label)!
    .vm
    .$
    .vnode
    .props!
    .onClick as () => void
  return { wrapper, button, field, queued }
}

describe('H5 AgentMemoryPanel', () => {
  it('distinguishes empty, invalid, disabled and read-only lists and never exposes extra data', async () => {
    const { wrapper, button } = mountPanel()
    await wrapper.setProps({ entries: [] })
    expect(wrapper.get('[role="status"]').text()).toBe('暂无长期记忆')
    await wrapper.setProps({ entries: [style, { ...date, id: style.id }] })
    expect(wrapper.get('[role="alert"]').text()).toBe('记忆标识或版本无效')
    expect(wrapper.find('button').exists()).toBe(false)
    const privateEntry = { ...date, readonly: true, source: '内部元数据' }
    await wrapper.setProps({ entries: [privateEntry, style], disabled: true })
    expect(wrapper.text()).not.toContain(privateEntry.source)
    expect(wrapper.text()).toContain('记忆管理已停用')
    expect(wrapper.get('[aria-label="日期格式"]').text()).toContain('已暂停')
    expect(wrapper.get('[aria-label="日期格式"]').text()).toContain('只读')
    expect(wrapper.get('[aria-label="日期格式"]').find('button').exists()).toBe(false)
    expect(button('编辑 回答风格').element.disabled).toBe(true)
    await wrapper.setProps({ disabled: false, readonly: true })
    expect(wrapper.find('button').exists()).toBe(false)
    expect(wrapper.text()).toContain(style.text)
  })

  it('requests pause and resume for the displayed revision without changing host state', async () => {
    const { wrapper, button, queued } = mountPanel()
    const late = queued('暂停 回答风格')
    await button('暂停 回答风格').trigger('click')
    late()
    expect(wrapper.get('[aria-label="回答风格"]').text()).toContain('使用中')
    const previous = button('暂停 回答风格').element
    await wrapper.setProps({ entries: [{ ...style, paused: true, revision: 'c' }] })
    previous.click()
    late()
    await button('恢复 回答风格').trigger('click')
    expect(wrapper.emitted('intent')).toEqual([
      [{ kind: 'pause', id: 'style', revision: 'a' }],
      [{ kind: 'resume', id: 'style', revision: 'c' }],
    ])
  })

  it('validates edits, keeps the untrimmed draft on rejection and waits for a new revision', async () => {
    const { wrapper, button, field, queued } = mountPanel()
    await button('编辑 回答风格').trigger('click')
    expect(document.activeElement).toBe(field().element)
    expect(field().element.value).toBe(style.text)
    await field().setValue(` ${style.text} `)
    expect(button('保存 回答风格').element.disabled).toBe(true)
    await field().setValue('   ')
    expect(wrapper.text()).toContain('记忆内容不能为空')
    queued('保存 回答风格')()
    await field().setValue('长'.repeat(281))
    expect(wrapper.text()).toContain('最多输入 280 个字符')
    queued('保存 回答风格')()
    expect(wrapper.emitted('intent')).toBeUndefined()

    await field().setValue('  分点说明  ')
    const late = queued('保存 回答风格')
    await button('保存 回答风格').trigger('click')
    late()
    await wrapper.setProps({ entries: [{ ...style, saving: true }, date] })
    expect(wrapper.get('[role="status"]').text()).toBe('正在保存')
    expect(field().element.disabled).toBe(true)
    expect(button('恢复 日期格式').element.disabled).toBe(false)
    const locked = queued('保存 回答风格')
    locked()
    await wrapper.setProps({ entries: [date, { ...style, error: '保存失败' }] })
    late()
    locked()
    expect(wrapper.get('[role="alert"]').text()).toBe('保存失败')
    expect(field().element.value).toBe('  分点说明  ')
    const edit = { kind: 'edit', id: 'style', revision: 'a', text: '分点说明' }
    expect(wrapper.emitted('intent')).toEqual([[edit]])
    await button('重试保存 回答风格').trigger('click')
    expect(wrapper.emitted('intent')).toEqual([[edit], [edit]])
    await wrapper.setProps({ entries: [{ ...style, revision: 'c', text: '分点回答' }, date] })
    expect(wrapper.find('textarea').exists()).toBe(false)
    expect(wrapper.text()).toContain('分点回答')
    expect(style.text).toBe('先说结论')
  })

  it('isolates concurrent drafts, discards removed editors and ignores their queued input and saves', async () => {
    const { wrapper, button, field, queued } = mountPanel()
    await button('编辑 回答风格').trigger('click')
    await field().setValue('未提交的风格')
    const staleInput = wrapper.getComponent(VInput).vm.$.vnode.props!['onUpdate:value'] as (value: string) => void
    const staleSave = queued('保存 回答风格')
    await button('编辑 日期格式').trigger('click')
    expect(field(date.title).element.value).toBe(date.text)
    await field(date.title).setValue('年在前')
    await wrapper.setProps({ entries: [date] })
    await wrapper.setProps({ entries: [date, style] })
    await button('编辑 回答风格').trigger('click')
    await field().setValue('简短')
    staleInput('已失效')
    staleSave()
    expect(field(date.title).element.value).toBe('年在前')
    expect(field().element.value).toBe('简短')
    expect(wrapper.emitted('intent')).toBeUndefined()
    await field().trigger('keydown', { key: 'Escape' })
    expect(document.activeElement).toBe(button('编辑 回答风格').element)
    await button('保存 日期格式').trigger('click')
    expect(wrapper.emitted('intent')).toEqual([[{ kind: 'edit', id: 'date', revision: 'b', text: '年在前' }]])
  })

  it('focuses the safe exit and requires a fresh confirmation on cancellation and rejection', async () => {
    const { wrapper, button, queued } = mountPanel()
    await button('删除 回答风格').trigger('click')
    const cancelled = queued('确认删除 回答风格')
    expect(document.activeElement).toBe(button('取消删除 回答风格').element)
    await button('取消删除 回答风格').trigger('keydown', { key: 'Escape' })
    expect(document.activeElement).toBe(button('删除 回答风格').element)
    await button('删除 回答风格').trigger('click')
    cancelled()
    expect(wrapper.emitted('intent')).toBeUndefined()
    const consumed = queued('确认删除 回答风格')
    await button('确认删除 回答风格').trigger('click')
    consumed()
    expect(wrapper.text()).toContain(style.text)
    await wrapper.setProps({ entries: [{ ...style, error: '删除失败' }] })
    await button('删除 回答风格').trigger('click')
    consumed()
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
  ])('invalidates pending deletion and queued taps when eligibility changes: %j', async (change) => {
    const { wrapper, button, queued } = mountPanel()
    await button('删除 回答风格').trigger('click')
    const stale = queued('确认删除 回答风格')
    await wrapper.setProps(change)
    stale()
    expect(wrapper.find('[aria-label="确认删除 回答风格"]').exists()).toBe(false)
    await wrapper.setProps({ entries, disabled: false, readonly: false })
    await button('删除 回答风格').trigger('click')
    stale()
    expect(wrapper.emitted('intent')).toBeUndefined()
    const pending = queued('确认删除 回答风格')
    wrapper.unmount()
    pending()
    expect(wrapper.emitted('intent')).toBeUndefined()
  })
})

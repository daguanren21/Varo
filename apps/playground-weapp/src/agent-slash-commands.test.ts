// @vitest-environment jsdom

import type { AgentSlashCommand } from './components/agent-ui/agent-slash-commands.types'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import AgentSlashEditor from './components/agent-ui/agent-slash-editor.vue'
import AgentSlashCommands from './components/agent-ui/AgentSlashCommands.vue'
import VButton from './components/ui/v-button.vue'

enableAutoUnmount(afterEach)

const commands: readonly AgentSlashCommand[] = [
  { id: 'summary', label: '总结', description: '提炼要点', template: '把 {内容} 总结成 {字数} 字' },
  { id: 'pause', label: '暂停', disabled: true },
  { id: 'clear', label: '清空' },
  { id: 'plan', label: '计划', template: '列出计划' },
]

function mountCommands(modelValue = '/') {
  return mount(AgentSlashCommands, { props: { modelValue, commands } })
}

describe('AgentSlashCommands on Weapp', () => {
  it('keeps an accepted slash template closed until the user reopens the menu', async () => {
    const wrapper = mountCommands('/alias')
    await wrapper.setProps({ commands: [{ id: 'alias', label: '别名', template: '/plan' }, ...commands] })
    await wrapper.get('[data-command-id="alias"] button').trigger('click')
    expect(wrapper.emitted('update:modelValue')).toEqual([['/plan']])
    await wrapper.setProps({ modelValue: '/plan' })
    expect(wrapper.find('[data-command-menu]').exists()).toBe(false)
    await wrapper.get('textarea').trigger('confirm')
    expect(wrapper.emitted('submit')).toBeUndefined()
    await wrapper.get('[aria-label="显示快捷命令"]').trigger('click')
    expect(wrapper.get('[data-command-id="plan"]').text()).toContain('计划')
  })

  it('filters a controlled query, requires a tap and never submits on selection or native confirmation', async () => {
    const wrapper = mountCommands('备注 /')
    const input = wrapper.get('textarea')
    expect(wrapper.find('[data-command-menu]').exists()).toBe(false)
    await input.trigger('input', { detail: { value: '/PL' } })
    expect(wrapper.emitted('update:modelValue')).toEqual([['/PL']])
    expect(wrapper.find('[data-command-menu]').exists()).toBe(false)
    await wrapper.setProps({ modelValue: '  /PL' })
    await input.trigger('confirm')
    expect(wrapper.emitted('submit')).toBeUndefined()
    expect(wrapper.emitted('command')).toBeUndefined()
    expect(wrapper.findAll('[data-command-id]')).toHaveLength(1)
    await wrapper.get('[data-command-id="plan"] button').trigger('click')
    expect(wrapper.emitted('command')).toEqual([['plan']])
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['列出计划'])
    await wrapper.setProps({ modelValue: '/' })
    expect(wrapper.get<HTMLButtonElement>('[data-command-id="pause"] button').element.disabled).toBe(true)
    await wrapper.get('[data-command-id="clear"] button').trigger('click')
    expect(wrapper.emitted('command')).toEqual([['plan'], ['clear']])
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([''])
    expect(wrapper.emitted('submit')).toBeUndefined()
  })

  it('requires nonblank parameters and keeps native editing available while sending is blocked', async () => {
    const wrapper = mountCommands('/要点')
    await wrapper.setProps({ submitDisabled: true })
    const input = wrapper.get('textarea')
    await wrapper.get('[data-command-id="summary"] button').trigger('click')
    const insert = wrapper.get<HTMLButtonElement>('button[aria-label="插入草稿"]')
    await wrapper.get('input[aria-label="内容"]').setValue('  设计文档  ')
    const count = wrapper.get('input[aria-label="字数"]')
    await count.setValue('  ')
    await input.trigger('confirm')
    expect(insert.element.disabled).toBe(true)
    expect(wrapper.emitted('command')).toBeUndefined()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    await count.setValue('100')
    await count.trigger('confirm')
    expect(insert.element.disabled).toBe(false)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    await insert.trigger('click')
    expect(wrapper.emitted('update:modelValue')).toEqual([['把 设计文档 总结成 100 字']])
    expect(wrapper.emitted('command')).toEqual([['summary']])
    expect(input.element.value).toBe('/要点')
    await wrapper.setProps({ modelValue: '  编辑后的草稿  ' })
    expect(input.element.disabled).toBe(false)
    await input.trigger('input', { detail: { value: '继续编辑' } })
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['继续编辑'])
    await input.trigger('confirm')
    expect(wrapper.get<HTMLButtonElement>('button[aria-label="发送消息"]').element.disabled).toBe(true)
    expect(wrapper.emitted('submit')).toBeUndefined()
    await wrapper.setProps({ submitDisabled: false })
    await input.trigger('confirm')
    expect(wrapper.emitted('submit')).toEqual([['编辑后的草稿']])
  })

  it('ignores late input and insert events after reopening the same parameter form', async () => {
    const wrapper = mountCommands('/summary')
    await wrapper.get('[data-command-id="summary"] button').trigger('click')
    const prior = wrapper.getComponent(AgentSlashEditor)
    const session = prior.props('session')
    const handlers = prior.vm.$.vnode.props!
    await wrapper.get('button[aria-label="取消填写"]').trigger('click')
    await wrapper.get('button[aria-label="显示快捷命令"]').trigger('click')
    await wrapper.get('[data-command-id="summary"] button').trigger('click')
    await wrapper.get('input[aria-label="内容"]').setValue('新文档')
    await wrapper.get('input[aria-label="字数"]').setValue('30')
    handlers.onEdit({ session, name: '内容', value: '旧文档' })
    handlers.onInsert(session)
    expect(wrapper.emitted('command')).toBeUndefined()
    await wrapper.get('button[aria-label="插入草稿"]').trigger('click')
    expect(wrapper.emitted('update:modelValue')).toEqual([['把 新文档 总结成 30 字']])
  })

  it('discards obsolete fields, rejects a queued selection and blocks empty or dismissed slash queries', async () => {
    const wrapper = mountCommands()
    const input = wrapper.get('textarea')
    const plan = wrapper.findAllComponents(VButton).find(button => button.props('ariaLabel')?.startsWith('/plan'))!
    const queuedTap = plan.vm.$.vnode.props!.onClick as () => void
    await wrapper.get('[data-command-id="summary"] button').trigger('click')
    await wrapper.get('input[aria-label="内容"]').setValue('旧内容')
    await wrapper.setProps({ commands: [{ ...commands[0], disabled: true }, { ...commands[3], template: '新的计划' }] })
    queuedTap()
    expect(wrapper.find('[data-command-fields]').exists()).toBe(false)
    await wrapper.setProps({ commands })
    await wrapper.get('[data-command-id="summary"] button').trigger('click')
    expect(wrapper.get<HTMLInputElement>('input[aria-label="内容"]').element.value).toBe('')
    await wrapper.get('button[aria-label="取消填写"]').trigger('click')
    expect(wrapper.find('[data-command-menu]').exists()).toBe(false)
    await input.trigger('confirm')
    await wrapper.get('button[aria-label="显示快捷命令"]').trigger('click')
    await wrapper.setProps({ commands: [] })
    expect(wrapper.get('[role="status"]').text()).toContain('没有匹配')
    await input.trigger('confirm')
    await wrapper.setProps({ commands, disabled: true })
    queuedTap()
    expect(input.element.disabled).toBe(true)
    expect(wrapper.find('[data-command-menu]').exists()).toBe(false)
    await wrapper.setProps({ disabled: false, busy: true })
    expect(input.element.disabled).toBe(true)
    expect(wrapper.emitted('command')).toBeUndefined()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('submit')).toBeUndefined()
  })
})

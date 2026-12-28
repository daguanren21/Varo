// @vitest-environment jsdom

import type { VueWrapper } from '@vue/test-utils'
import type { AgentSideQuestionProps } from './components/blocks/agent-side-question.types'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Demo from './blocks-lab/agent-side-question/index.vue'
import AgentComposer from './components/agent-ui/AgentComposer.vue'
import AgentAssistantSheet from './components/blocks/agent-assistant-sheet.vue'
import AgentSideQuestion from './components/blocks/agent-side-question.vue'
import VButton from './components/ui/v-button.vue'

enableAutoUnmount(afterEach)
afterEach(() => { vi.useRealTimers() })

const props: AgentSideQuestionProps = { open: true, mainTaskStatus: 'running', draft: '  合计  ', messages: [] }
const quote = { id: 'line', label: '金额', text: '12、20' }
const send = 'button[aria-label="发送消息"]'
const open = 'button[aria-label="打开独立提问"]'
const close = 'button[aria-label="关闭独立提问"]'
const log = '[aria-label="独立会话"]'

function delayedTap(wrapper: VueWrapper, label: string) {
  const button = wrapper.findAllComponents(VButton).find(item => item.props('ariaLabel') === label)!
  return button.vm.$.vnode.props!.onClick as () => void
}

describe('native Agent Side Question', () => {
  it('keeps the drawer and draft controlled across task changes without forwarding assistant capabilities', async () => {
    const forbidden = vi.fn()
    const response = { id: 'answer', content: '主会话回答' }
    const wrapper = mount(AgentSideQuestion, {
      props: { ...props, open: false, quote: null },
      attrs: { onInsert: forbidden, onApprove: forbidden, onReject: forbidden, selectedResponse: response, history: [{ id: 'main', title: '主会话记录' }] },
    })
    await wrapper.get(open).trigger('click')
    expect(wrapper.emitted('intent')).toEqual([[{ type: 'open' }]])
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    await wrapper.setProps({ open: true })
    const sheet = wrapper.getComponent(AgentAssistantSheet)
    sheet.vm.$emit('approve', 'main')
    sheet.vm.$emit('reject', 'main')
    sheet.vm.$emit('insert', response)
    expect(forbidden).not.toHaveBeenCalled()
    expect(wrapper.text()).not.toMatch(/插入到草稿|主会话记录|新建会话|审批/)
    expect(wrapper.text()).toContain('主任务运行中 · 独立提问不写入主会话')
    const editor = wrapper.get<HTMLTextAreaElement>('textarea')
    await editor.setValue('尚未接受的编辑')
    expect(wrapper.emitted('update:draft')).toEqual([['尚未接受的编辑']])
    await wrapper.setProps({ mainTaskStatus: 'completed', mainTaskLabel: '核对结束' })
    expect(wrapper.text()).toContain('主任务已完成 · 独立提问不写入主会话')
    expect(wrapper.text()).toContain('核对结束')
    await wrapper.setProps({ mainTaskStatus: 'failed' })
    expect(wrapper.text()).toContain('主任务失败 · 独立提问不写入主会话')
    expect(wrapper.get('textarea').element).toBe(editor.element)
    await wrapper.get(send).trigger('click')
    await wrapper.get(close).trigger('click')
    expect(wrapper.emitted('intent')).toEqual([[{ type: 'open' }], [{ type: 'submit', prompt: '合计' }], [{ type: 'close' }]])
    expect(wrapper.props('draft')).toBe(props.draft)
    expect(wrapper.find('[role="dialog"]').exists()).toBe(true)
  })

  it('invalidates old quote, turn and disabled actions and sends only the current explicit fields', async () => {
    const onIntent = vi.fn()
    const wrapper = mount(AgentSideQuestion, { props: { ...props, quote, onIntent } })
    const remove = delayedTap(wrapper, '移除引用')
    const submit = wrapper.getComponent(AgentComposer).vm.$.vnode.props!.onSubmit as (text: string) => void
    const updated = { ...quote, text: '23、30', source: 'private document' }
    await wrapper.setProps({ quote: updated })
    remove()
    submit('合计')
    expect(wrapper.emitted('intent')).toBeUndefined()
    await wrapper.get(send).trigger('click')
    await wrapper.get('[aria-label="移除引用"]').trigger('click')
    expect(wrapper.emitted('intent')).toEqual([
      [{ type: 'submit', prompt: '合计', quote: { ...quote, text: updated.text } }],
      [{ type: 'remove-quote', id: 'line' }],
    ])
    const reset = delayedTap(wrapper, '重置独立提问')
    await wrapper.setProps({ quote: null, busy: true })
    const stop = delayedTap(wrapper, '停止回答')
    await wrapper.setProps({ busy: false, messages: [{ id: 'next', role: 'user', content: '下一个问题' }] })
    reset()
    await wrapper.setProps({ busy: true })
    stop()
    const stopCurrent = delayedTap(wrapper, '停止回答')
    await wrapper.setProps({ disabled: true })
    stopCurrent()
    await wrapper.setProps({ disabled: false, busy: false, draft: '' })
    wrapper.getComponent(AgentComposer).vm.$emit('submit', '合计')
    expect(wrapper.get<HTMLButtonElement>(send).element.disabled).toBe(true)
    expect(wrapper.emitted('intent')).toHaveLength(2)
    const resetCurrent = delayedTap(wrapper, '重置独立提问')
    await wrapper.setProps({ open: false })
    await wrapper.setProps({ open: true })
    resetCurrent()
    const unmounted = delayedTap(wrapper, '重置独立提问')
    wrapper.unmount()
    unmounted()
    expect(onIntent).toHaveBeenCalledTimes(2)
  })

  it('drops a late edit after resetting just the draft', async () => {
    const wrapper = mount(AgentSideQuestion, { props })
    const edit = wrapper.getComponent(AgentComposer).vm.$.vnode.props!['onUpdate:modelValue'] as (text: string) => void
    await wrapper.get('[aria-label="重置独立提问"]').trigger('click')
    await wrapper.setProps({ draft: '' })
    edit('重置前的输入')
    expect(wrapper.emitted('intent')).toEqual([[{ type: 'reset' }]])
    expect(wrapper.emitted('update:draft')).toBeUndefined()
    await wrapper.get('textarea').setValue('新问题')
    expect(wrapper.emitted('update:draft')).toEqual([['新问题']])
  })

  it('continues the main calculation while the side thread uses a quote once, then resets only that thread', async () => {
    vi.useFakeTimers()
    const demo = mount(Demo)
    await demo.get('[aria-label="引用退款明细"]').trigger('click')
    await demo.get(send).trigger('click')
    await vi.advanceTimersByTimeAsync(1200)
    expect(demo.get('[role="dialog"]').text()).toContain('已核对 1 / 6 笔退款')
    expect(demo.get('[role="dialog"]').text()).toContain('正在回答独立提问')
    await vi.advanceTimersByTimeAsync(1200)
    expect(demo.get(log).text()).toContain('平均每笔 ¥31.00，共 6 笔。')
    await demo.get('textarea').setValue('现在还有金额吗？')
    await demo.get(send).trigger('click')
    await vi.advanceTimersByTimeAsync(2400)
    expect(demo.get(log).text()).toContain('未收到金额')
    await demo.get('textarea').setValue('保存这个问题')
    await demo.get(close).trigger('click')
    expect(demo.get('[data-side="count"]').text()).toContain('4 条消息')
    await demo.get(open).trigger('click')
    await vi.advanceTimersByTimeAsync(2400)
    expect(demo.get('[role="dialog"]').text()).toContain('主任务已完成')
    expect(demo.get<HTMLTextAreaElement>('textarea').element.value).toBe('保存这个问题')
    const main = demo.get('[data-side="main"]')
    expect(main.text()).toContain('6 笔退款合计 ¥186。')
    expect(main.text()).not.toMatch(/平均每笔|现在还有金额吗|未收到金额/)
    const before = main.text()
    await demo.get('[aria-label="重置独立提问"]').trigger('click')
    expect(demo.get(log).text()).not.toContain('平均每笔')
    expect(demo.get<HTMLTextAreaElement>('textarea').element.value).toBe('')
    expect(main.text()).toBe(before)
  })

  it('cancels a pending side reply without interrupting the main task', async () => {
    vi.useFakeTimers()
    const demo = mount(Demo)
    await demo.get('[aria-label="引用退款明细"]').trigger('click')
    await demo.get(send).trigger('click')
    await demo.get('[aria-label="停止回答"]').trigger('click')
    await vi.advanceTimersByTimeAsync(8000)
    expect(demo.get(log).text()).toContain('已停止回答。')
    expect(demo.get(log).text()).not.toContain('¥31.00')
    expect(demo.get('[data-side="main"]').text()).toContain('6 笔退款合计 ¥186。')
  })
})

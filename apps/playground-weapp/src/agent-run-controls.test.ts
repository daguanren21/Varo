// @vitest-environment jsdom

import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { agentQueueItems } from './components/agent-ui/agent-run-controls.types'
import AgentMessageQueue from './components/agent-ui/AgentMessageQueue.vue'
import AgentRunControls from './components/agent-ui/AgentRunControls.vue'
import VButton from './components/ui/v-button.vue'

enableAutoUnmount(afterEach)

describe('native AgentMessageQueue', () => {
  it('renders only display text and rejects stale cancellations after replacement, disabling or removal', async () => {
    const text = `一条长消息\n${'x'.repeat(300)}`
    const items = agentQueueItems([
      { id: 'q1', createdAt: 1, content: { id: 'message-id', content: [
        { type: 'text', content: text },
        { type: 'image', source: { type: 'url', value: 'https://example.com/private' } },
      ] } },
      { id: 'q2', createdAt: 2, content: text },
    ])
    const wrapper = mount(AgentMessageQueue, { props: { items } })
    expect(wrapper.get('[role="status"]').text()).toBe('待发送 2 条')
    expect(wrapper.get('[role="listitem"]').text()).toContain(text)
    expect(wrapper.text()).not.toContain('https://')
    expect(wrapper.findAll('button').map(button => button.attributes('aria-label'))).toEqual(['取消排队：第 1 条消息', '取消排队：第 2 条消息'])
    const cancelFirst = wrapper.findAllComponents(VButton)[0]!.vm.$.vnode.props!.onClick as () => void
    await wrapper.get('button[aria-label="取消排队：第 1 条消息"]').trigger('click')
    expect(wrapper.findAll('[role="listitem"]')).toHaveLength(2)
    await wrapper.setProps({ items: [{ ...items[0]!, disabled: true }, items[1]!] })
    expect(wrapper.get<HTMLButtonElement>('button').element.disabled).toBe(true)
    cancelFirst()
    await wrapper.setProps({ items, disabled: true })
    cancelFirst()
    await wrapper.setProps({ items: [items[1]!], disabled: false })
    cancelFirst()
    expect(wrapper.get('[role="status"]').text()).toBe('待发送 1 条')
    await wrapper.get('button[aria-label="取消排队：第 1 条消息"]').trigger('click')
    await wrapper.setProps({ items: [] })
    cancelFirst()
    expect(wrapper.emitted('cancel')).toEqual([['q1'], ['q2']])
    expect(wrapper.find('[aria-label="消息队列"]').exists()).toBe(false)
  })
})

describe('native AgentRunControls', () => {
  it('does not infer send permissions from running and rejects delayed actions when grants or run state change', async () => {
    const wrapper = mount(AgentRunControls, { props: { running: true } })
    const names = () => wrapper.findAll('button').map(button => button.attributes('aria-label'))
    function capture(label: string) {
      const button = wrapper.findAllComponents(VButton).find(item => item.props('ariaLabel') === label)!
      return button.vm.$.vnode.props!.onClick as () => void
    }
    expect(names()).toEqual(['停止生成'])
    const stop = capture('停止生成')
    await wrapper.get('button').trigger('click')
    await wrapper.setProps({ canQueue: true, canInterrupt: true, retryable: true })
    expect(names()).toEqual(['停止生成', '加入队列', '中断并发送'])
    const queue = capture('加入队列')
    const interrupt = capture('中断并发送')
    await wrapper.get('button[aria-label="加入队列"]').trigger('click')
    await wrapper.get('button[aria-label="中断并发送"]').trigger('click')
    await wrapper.setProps({ disabled: true })
    expect(wrapper.findAll('button').every(button => button.element.disabled)).toBe(true)
    stop()
    queue()
    interrupt()
    await wrapper.setProps({ disabled: false, canInterrupt: false })
    expect(names()).toEqual(['停止生成', '加入队列'])
    interrupt()
    await wrapper.setProps({ canQueue: false })
    queue()
    await wrapper.setProps({ running: false, canQueue: true, canInterrupt: true })
    expect(names()).toEqual(['重试'])
    stop()
    queue()
    interrupt()
    const retry = capture('重试')
    await wrapper.get('button').trigger('click')
    await wrapper.setProps({ disabled: true })
    retry()
    await wrapper.setProps({ disabled: false, retryable: false })
    expect(names()).toEqual([])
    retry()
    await wrapper.setProps({ running: true, retryable: true })
    retry()
    for (const action of ['stop', 'retry', 'queue', 'interrupt']) {
      expect(wrapper.emitted(action)).toEqual([[]])
    }
  })
})

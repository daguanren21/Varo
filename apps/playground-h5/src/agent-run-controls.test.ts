// @vitest-environment jsdom

import { ChatClient, stream } from '@tanstack/ai-client'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { computeAccessibleName } from 'dom-accessibility-api'
import { afterEach, describe, expect, it } from 'vitest'
import { agentQueueItems } from './components/agent-ui/agent-run-controls.types'
import AgentMessageQueue from './components/agent-ui/AgentMessageQueue.vue'
import AgentRunControls from './components/agent-ui/AgentRunControls.vue'
import { VButton } from './components/ui/button'

enableAutoUnmount(afterEach)

describe('AgentMessageQueue', () => {
  it('projects only queue IDs and display text from an active ChatClient, including mixed and media-only messages', async () => {
    const client = new ChatClient({ threadId: 'queue', connection: stream(async function* () {}) })
    const requests = [
      client.sendMessage('当前问题'),
      client.sendMessage('下一条'),
      client.sendMessage({ id: 'message-id', content: '说明', metadata: { private: 'not for display' } }),
      client.sendMessage({ content: [
        { type: 'text', content: '第一段' },
        { type: 'image', source: { type: 'url', value: 'https://example.com/private' } },
        { type: 'text', content: '第二段', metadata: { private: 'hidden' } },
      ] }),
      client.sendMessage({ content: [{ type: 'image', source: { type: 'url', value: 'https://example.com/secret' } }] }),
    ]
    try {
      const { queue } = client.getSnapshot()
      const items = agentQueueItems(queue)
      expect(items).toEqual([
        { id: queue[0]!.id, text: '下一条' },
        { id: queue[1]!.id, text: '说明' },
        { id: queue[2]!.id, text: '第一段\n第二段' },
        { id: queue[3]!.id, text: '无文本消息' },
      ])
      client.cancelQueued(items[1]!.id)
      expect(agentQueueItems(client.getSnapshot().queue)).toEqual([items[0], items[2], items[3]])
    }
    finally {
      client.stop()
      await Promise.all(requests)
      client.dispose()
    }
  })

  it('distinguishes identical text, preserves long plain text and rejects a removed or disabled cancellation', async () => {
    const text = `<img src="private">${'x'.repeat(300)}`
    const first = { id: 'q1', text }
    const second = { id: 'q2', text }
    const wrapper = mount(AgentMessageQueue, { props: { items: [first, second] } })
    expect(wrapper.get('[role="status"]').text()).toBe('待发送 2 条')
    expect(wrapper.get('li').text()).toContain(text)
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.findAll('button').map(button => computeAccessibleName(button.element))).toEqual(['取消排队：第 1 条消息', '取消排队：第 2 条消息'])
    const cancelFirst = wrapper.findAllComponents(VButton)[0]!.vm.$.vnode.props!.onClick as () => void
    await wrapper.get('button[aria-label="取消排队：第 2 条消息"]').trigger('click')
    expect(wrapper.findAll('li')).toHaveLength(2)
    await wrapper.setProps({ items: [{ ...first, disabled: true }, second] })
    expect(wrapper.get<HTMLButtonElement>('button').element.disabled).toBe(true)
    cancelFirst()
    await wrapper.setProps({ items: [first], disabled: true })
    cancelFirst()
    await wrapper.setProps({ items: [second], disabled: false })
    cancelFirst()
    expect(wrapper.emitted('cancel')).toEqual([['q2']])
    await wrapper.setProps({ items: [] })
    expect(wrapper.find('[aria-label="消息队列"]').exists()).toBe(false)
  })
})

describe('AgentRunControls', () => {
  it('keeps stop independent of send grants and rechecks every action on delivery', async () => {
    const wrapper = mount(AgentRunControls, { props: { running: true, canQueue: true, canInterrupt: true, retryable: true } })
    const names = () => wrapper.findAll('button').map(button => computeAccessibleName(button.element))
    function capture(name: string) {
      const button = wrapper.findAllComponents(VButton).find(item => computeAccessibleName(item.element) === name)!
      return button.vm.$.vnode.props!.onClick as () => void
    }
    expect(names()).toEqual(['停止生成', '加入队列', '中断并发送'])
    const stop = capture('停止生成')
    const queue = capture('加入队列')
    const interrupt = capture('中断并发送')
    await wrapper.get('button[aria-label="加入队列"]').trigger('click')
    await wrapper.get('button[aria-label="中断并发送"]').trigger('click')
    await wrapper.setProps({ disabled: true })
    expect(wrapper.findAll('button').every(button => button.element.disabled)).toBe(true)
    stop()
    queue()
    interrupt()
    await wrapper.setProps({ disabled: false, canQueue: false })
    expect(names()).toEqual(['停止生成', '中断并发送'])
    queue()
    await wrapper.setProps({ canInterrupt: false })
    expect(names()).toEqual(['停止生成'])
    interrupt()
    await wrapper.get('button').trigger('click')
    await wrapper.setProps({ running: false, canQueue: true, canInterrupt: true })
    expect(names()).toEqual(['重试'])
    stop()
    queue()
    interrupt()
    const retry = capture('重试')
    await wrapper.get('button').trigger('click')
    await wrapper.setProps({ retryable: false })
    expect(names()).toEqual([])
    retry()
    await wrapper.setProps({ running: true, retryable: true })
    retry()
    for (const action of ['stop', 'retry', 'queue', 'interrupt']) {
      expect(wrapper.emitted(action)).toEqual([[]])
    }
  })
})

// @vitest-environment jsdom

import type { GenUISurface } from '@tanstack/ai-client'
import type { AgentGenerativeUIDocument, AgentGenerativeUIProps } from './components/agent-ui/agent-generative-ui.types'
import { runInNewContext } from 'node:vm'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { isAgentGenerativeUIDocument } from './components/agent-ui/agent-generative-ui.types'
import AgentGenerativeUI from './components/agent-ui/AgentGenerativeUI.vue'
import { VButton } from './components/ui/button'
import AgentGenerativeDemo from './features/AgentGenerativeDemo.vue'

enableAutoUnmount(afterEach)

const choice = { type: 'choice', id: 'format', label: '显示格式', options: [{ id: 'short', label: '精简' }, { id: 'long', label: '完整' }] } as const
const action = { type: 'action', id: 'show', label: '预览', name: 'preview' } as const
const data: AgentGenerativeUIDocument = {
  revision: 'v1',
  parts: [{ type: 'text', id: 'note', text: '本周汇总' }, { type: 'metric', id: 'ratio', label: '完成率', value: '87.5%' }, choice, action],
}
const ready: GenUISurface<unknown, { secret: string }> = {
  id: 'report',
  status: 'ready',
  document: data,
  issues: [{ message: '内部诊断' }],
  extra: { secret: '私有数据' },
}
const enabled: AgentGenerativeUIProps = { surface: ready, selected: { format: 'short' }, allowedActions: ['preview'] }

function render(props: AgentGenerativeUIProps = enabled) {
  const onIntent = vi.fn()
  const wrapper = mount(AgentGenerativeUI, { props: { ...props, onIntent } })
  const button = (label: string) => wrapper.get<HTMLButtonElement>(`button[aria-label="${label}"]`)
  const queued = (label: string) => wrapper.findAllComponents(VButton).find(item => item.attributes('aria-label') === label)!.vm.$.vnode.props!.onClick as () => void
  return { wrapper, button, queued, onIntent }
}

describe('H5 AgentGenerativeUI', () => {
  it('waits for controlled values, denies actions by default and emits only current identifiers', async () => {
    const { wrapper, button, queued } = render({ surface: ready, selected: { format: 'short' } })
    expect(wrapper.text()).toContain('本周汇总')
    expect(wrapper.text()).toContain('87.5%')
    expect(wrapper.html()).not.toMatch(/内部诊断|私有数据/)
    expect(button('预览').element.disabled).toBe(true)
    queued('预览')()
    await button('精简').trigger('click')
    expect(wrapper.emitted('intent')).toBeUndefined()
    await button('完整').trigger('click')
    expect(button('完整').attributes('aria-pressed')).toBe('false')
    await wrapper.setProps({ selected: { format: 'long' }, allowedActions: ['preview'] })
    expect(button('完整').attributes('aria-pressed')).toBe('true')
    expect(button('精简').attributes('aria-pressed')).toBe('false')
    await button('预览').trigger('click')
    expect(wrapper.emitted('intent')).toEqual([
      [{ surfaceId: 'report', revision: 'v1', partId: 'format', kind: 'choice', value: 'long' }],
      [{ surfaceId: 'report', revision: 'v1', partId: 'show', kind: 'action', name: 'preview' }],
    ])
  })

  it('never turns a press on a choice into an action for a replacement document', async () => {
    const { wrapper, button } = render({ ...enabled, allowedActions: ['long'] })
    const old = button('完整').element
    const replacement = { ...action, id: choice.id, name: 'long' }
    await wrapper.setProps({ surface: { ...ready, document: { revision: 'v2', parts: [replacement] } } })
    old.click()
    expect(wrapper.emitted('intent')).toBeUndefined()
    await button('预览').trigger('click')
    expect(wrapper.emitted('intent')).toEqual([[{ kind: 'action', surfaceId: 'report', revision: 'v2', partId: 'format', name: 'long' }]])
  })

  it('accepts JSON delivered from another realm without trusting its actions', async () => {
    const document: unknown = runInNewContext('JSON.parse(payload)', { payload: JSON.stringify(data) })
    const { button, onIntent } = render({ surface: { ...ready, document } })
    expect(button('预览').element.disabled).toBe(true)
    await button('完整').trigger('click')
    expect(onIntent).toHaveBeenCalledWith({ surfaceId: 'report', revision: 'v1', partId: 'format', kind: 'choice', value: 'long' })
  })

  it('rejects the whole document before exposing even an otherwise valid control', async () => {
    const { wrapper, queued } = render()
    const late = queued('预览')
    const unsafe = (part: unknown) => ({ revision: 'v2', parts: [action, part] })
    const text = (value: string) => unsafe({ type: 'text', id: 'note', text: value })
    const getter = Object.defineProperty({ type: 'text', id: 'secret' }, 'text', { enumerable: true, get() { throw new Error('must not be read') } })
    const sparse: unknown[] = []
    sparse[1] = choice.options[0]
    const invalid = [
      undefined,
      null,
      'unparsed',
      {},
      { ...data, revision: '' },
      Object.assign(Object.create({ extra: true }), data),
      { ...data, parts: Object.setPrototypeOf([...data.parts], { ...Array.prototype }) },
      { ...data, props: {} },
      { ...data, parts: [] },
      { ...data, parts: Array.from({ length: 13 }, (_, id) => ({ ...action, id: `item${id}` })) },
      unsafe(getter),
      unsafe({ type: 'image', id: 'pic', src: 'https://example.invalid' }),
      unsafe(action),
      unsafe({ ...choice, options: [] }),
      unsafe({ ...choice, options: sparse }),
      unsafe({ ...choice, options: Array.from({ length: 7 }, (_, id) => ({ id: `o${id}`, label: '选择' })) }),
      unsafe({ ...choice, options: [choice.options[0], choice.options[0]] }),
      unsafe({ ...choice, id: 'short' }),
      unsafe({ ...choice, options: [{ id: 'link', label: '点击', href: 'https://example.invalid' }] }),
      unsafe({ type: 'metric', id: 'value', label: '总数', value: 2 }),
      unsafe({ ...choice, label: 'x'.repeat(49) }),
      unsafe({ ...choice, id: '__proto__' }),
      unsafe({ ...choice, id: 'x'.repeat(65) }),
      unsafe({ ...action, id: 'cmd', name: 'javascript:run()' }),
      unsafe({ ...action, id: 'cmd', onClick: 'run' }),
      text(' '),
      text('x'.repeat(257)),
      text('https://example.invalid'),
      text('example.invalid'),
      text('//localhost'),
      text('<img src=x>'),
      text('alert(1)'),
      text('```script```'),
      text('{{ private }}'),
    ]
    for (const input of invalid) {
      expect(isAgentGenerativeUIDocument(input)).toBe(false)
      await wrapper.setProps({ surface: { ...ready, document: input } })
      expect(wrapper.get('[role="alert"]').text()).toBe('界面内容不受支持')
      expect(wrapper.find('button, img, a, script').exists()).toBe(false)
      late()
    }
    expect(wrapper.emitted('intent')).toBeUndefined()
  })

  it('redacts provider failures and never exposes partial, last-good or cancelled content', async () => {
    const { wrapper, queued } = render()
    const late = queued('完整')
    for (const [status, message] of [['streaming', '正在生成界面'], ['error', '界面生成失败'], ['cancelled', '已停止生成']] as const) {
      await wrapper.setProps({ surface: { ...ready, status } })
      expect(wrapper.text()).toBe(message)
      expect(wrapper.find('button').exists()).toBe(false)
      late()
    }
    await wrapper.setProps({ surface: null })
    expect(wrapper.text()).toBe('暂无生成内容')
    await wrapper.setProps({ surface: ready })
    late()
    expect(wrapper.emitted('intent')).toBeUndefined()
  })

  it.each([
    { surface: { ...ready, id: 'replacement' } },
    { surface: { ...ready, document: { ...data, revision: 'v2' } } },
    { surface: { ...ready, document: { ...data, parts: [action, choice] } } },
    { selected: { format: 'long' } },
    { allowedActions: [] },
    { disabled: true },
  ])('invalidates queued clicks across replacement and restoration: %#', async (change) => {
    const { wrapper, queued, button, onIntent } = render()
    const lateAction = queued('预览')
    const lateChoice = queued('完整')
    await wrapper.setProps(change)
    lateAction()
    lateChoice()
    await wrapper.setProps({ ...enabled, disabled: false })
    lateAction()
    lateChoice()
    expect(wrapper.emitted('intent')).toBeUndefined()
    await button('预览').trigger('click')
    expect(wrapper.emitted('intent')).toEqual([[{ kind: 'action', surfaceId: 'report', revision: 'v1', partId: 'show', name: 'preview' }]])
    const afterDispose = queued('预览')
    wrapper.unmount()
    afterDispose()
    expect(onIntent).toHaveBeenCalledTimes(1)
  })

  it('renders local SDK activities, clears previous receipts on replacement and rejects an invalid activity', async () => {
    const wrapper = mount(AgentGenerativeDemo)
    const click = (label: string) => wrapper.get(`button[aria-label="${label}"]`).trigger('click')
    await click('明细版')
    expect(wrapper.get('[data-generative="receipt"]').text()).toBe('当前格式：明细版')
    await click('预览日报')
    expect(wrapper.text()).toContain('周一明细：订单 ¥300，退款 ¥48，实收 ¥252。')
    await click('换一份日报')
    expect(wrapper.text()).toContain('正在生成界面')
    expect(wrapper.text()).not.toContain('¥252')
    await click('完成生成')
    expect(wrapper.text()).toContain('周二实收')
    expect(wrapper.text()).toContain('¥320')
    expect(wrapper.text()).toContain('当前格式：精简版')
    await click('载入无效内容')
    expect(wrapper.get('[role="alert"]').text()).toBe('界面内容不受支持')
    expect(wrapper.find('[aria-label="预览日报"]').exists()).toBe(false)
  })
})

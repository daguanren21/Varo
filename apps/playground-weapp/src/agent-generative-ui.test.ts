// @vitest-environment jsdom

import type { AgentGenerativeUIProps } from './components/agent-ui/agent-generative-ui.types'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createReportPreview, reportActions } from '../../fixtures/agent-generative'
import AgentGenerativeDemo from './agent-studio/generative/index.vue'
import AgentGenerativeControl from './components/agent-ui/agent-generative-control.vue'
import AgentGenerativeUI from './components/agent-ui/AgentGenerativeUI.vue'
import VButton from './components/ui/v-button.vue'

enableAutoUnmount(afterEach)

const { surface, selected } = createReportPreview()
const enabled: AgentGenerativeUIProps = { surface, selected, allowedActions: reportActions }

function render(props: AgentGenerativeUIProps = enabled) {
  const onIntent = vi.fn()
  const wrapper = mount(AgentGenerativeUI, { props: { ...props, onIntent } })
  const button = (label: string) => wrapper.get<HTMLButtonElement>(`button[aria-label="${label}"]`)
  const control = (label: string) => wrapper.findAllComponents(AgentGenerativeControl).find(item => item.props('control')?.label === label)!
  function queued(label: string) {
    const item = control(label)
    const key = item.props('control')!.key
    const deliver = item.vm.$.vnode.props!.onActivate as (key: string) => void
    return () => deliver(key)
  }
  return { wrapper, button, control, queued, onIntent }
}

describe('native AgentGenerativeUI', () => {
  it('waits for a surface and controlled values, and requires a host action grant', async () => {
    const { wrapper, button, queued } = render({ surface: null })
    expect(wrapper.text()).toBe('暂无生成内容')
    expect(wrapper.find('button').exists()).toBe(false)
    await wrapper.setProps({ surface, selected })
    expect(wrapper.text()).toContain('周一实收')
    expect(wrapper.text()).toContain('¥252')
    expect(button('预览日报').element.disabled).toBe(true)
    queued('预览日报')()
    await button('精简版').trigger('click')
    expect(wrapper.emitted('intent')).toBeUndefined()
    await button('明细版').trigger('click')
    expect(button('明细版').attributes('aria-pressed')).toBe('false')
    await wrapper.setProps({ selected: { format: 'detail' }, allowedActions: reportActions })
    expect(button('明细版').attributes('aria-pressed')).toBe('true')
    expect(button('精简版').attributes('aria-pressed')).toBe('false')
    await button('预览日报').trigger('click')
    expect(wrapper.emitted('intent')).toEqual([
      [{ kind: 'choice', surfaceId: 'daily-report', revision: 'r0', partId: 'format', value: 'detail' }],
      [{ kind: 'action', surfaceId: 'daily-report', revision: 'r0', partId: 'show', name: 'preview' }],
    ])
  })

  it('binds the first populated control, never a different option at the same native index', async () => {
    const { control } = render()
    const first = control('明细版').props('control')!
    const replacement = control('预览日报').props('control')!
    const child = mount(AgentGenerativeControl, { props: { control: null } })
    expect(child.find('button').exists()).toBe(false)
    await child.setProps({ control: first })
    const click = child.getComponent(VButton).vm.$.vnode.props!.onClick as () => void
    await child.get('button').trigger('click')
    await child.setProps({ control: replacement })
    click()
    await child.setProps({ control: null })
    click()
    expect(child.emitted('activate')).toEqual([[first.key]])
  })

  it('redacts issues and malformed content even if the adapter retains a good document', async () => {
    const { wrapper, queued } = render()
    const late = queued('预览日报')
    const diagnostic = { issues: [{ message: '敏感诊断' }], extra: { secret: '私有数据' } }
    for (const [status, message] of [['streaming', '正在生成界面'], ['error', '界面生成失败'], ['cancelled', '已停止生成']] as const) {
      await wrapper.setProps({ surface: { ...surface, ...diagnostic, status } })
      expect(wrapper.text()).toBe(message)
      expect(wrapper.find('button').exists()).toBe(false)
      late()
    }
    const action = { type: 'action', id: 'show', name: 'preview', label: '预览日报' }
    for (const part of [
      action,
      { ...action, id: 'extra', props: { disabled: false } },
      { type: 'html', id: 'html', html: '<img>' },
      { type: 'text', id: 'note', text: 'https://example.invalid' },
      { type: 'text', id: 'note', text: 'x'.repeat(257) },
      { type: 'choice', id: 'format', label: '格式', options: [{ id: 'show', label: '重复' }] },
    ]) {
      await wrapper.setProps({ surface: { ...surface, ...diagnostic, document: { revision: 'unsafe', parts: [action, part] } } })
      expect(wrapper.text()).toBe('界面内容不受支持')
      expect(wrapper.find('button, img, a').exists()).toBe(false)
      late()
    }
    await wrapper.setProps({ surface })
    late()
    expect(wrapper.emitted('intent')).toBeUndefined()
  })

  it.each([
    { surface: { ...surface, id: 'replacement' } },
    { surface: createReportPreview(1).surface },
    { surface: null },
    { disabled: true },
    { allowedActions: ['other'] },
    { selected: { format: 'detail' } },
  ])('drops delayed child events during and after a host change: %#', async (change) => {
    const { wrapper, button, queued, onIntent } = render()
    const lateAction = queued('预览日报')
    const lateChoice = queued('明细版')
    await wrapper.setProps(change)
    lateAction()
    lateChoice()
    await wrapper.setProps({ ...enabled, disabled: false })
    lateAction()
    lateChoice()
    expect(wrapper.emitted('intent')).toBeUndefined()
    await button('预览日报').trigger('click')
    expect(wrapper.emitted('intent')).toEqual([[{ kind: 'action', surfaceId: 'daily-report', revision: 'r0', partId: 'show', name: 'preview' }]])
    const afterDispose = queued('预览日报')
    wrapper.unmount()
    afterDispose()
    expect(onIntent).toHaveBeenCalledTimes(1)
  })

  it('keeps the host preview local, discards it on cancellation and recovers from invalid content', async () => {
    const wrapper = mount(AgentGenerativeDemo)
    const click = (label: string) => wrapper.get(`button[aria-label="${label}"]`).trigger('click')
    await click('明细版')
    await click('预览日报')
    expect(wrapper.text()).toContain('周一明细：订单 ¥300，退款 ¥48，实收 ¥252。')
    await click('换一份日报')
    expect(wrapper.text()).toContain('正在生成界面')
    expect(wrapper.text()).not.toContain('¥252')
    await click('停止生成')
    expect(wrapper.text()).toContain('已停止生成')
    await click('换一份日报')
    await click('模拟失败')
    expect(wrapper.get('[role="alert"]').text()).toBe('界面生成失败')
    await click('换一份日报')
    await click('完成生成')
    expect(wrapper.text()).toContain('周二实收')
    expect(wrapper.text()).toContain('当前格式：精简版')
    await click('载入无效内容')
    expect(wrapper.get('[role="alert"]').text()).toBe('界面内容不受支持')
    expect(wrapper.find('[aria-label="预览日报"]').exists()).toBe(false)
    await click('换一份日报')
    await click('完成生成')
    expect(wrapper.text()).toContain('当前格式：精简版')
  })
})

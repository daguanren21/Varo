// @vitest-environment jsdom

import type { AgentContextSegment } from './components/agent-ui/agent-context-meter.types'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import AgentContextMeter from './components/agent-ui/AgentContextMeter.vue'
import VButton from './components/ui/v-button.vue'

enableAutoUnmount(afterEach)

const segments: readonly AgentContextSegment[] = [
  { id: 'system', label: '系统提示词', tokens: 40 },
  { id: 'files', label: '<img src="file">', tokens: 55 },
]

function mountMeter() {
  const wrapper = mount(AgentContextMeter, { props: { segments } })
  const trigger = wrapper.get('button[aria-label^="上下文用量"]')
  const drawer = () => wrapper.get('[role="dialog"][aria-label="上下文用量明细"]')
  const compact = () => wrapper.get<HTMLButtonElement>('button[aria-label="压缩上下文"]')
  return { wrapper, trigger, drawer, compact }
}

describe('native AgentContextMeter', () => {
  it('shows actual categories in a bottom drawer and distinguishes absent, zero and positive limits', async () => {
    const { wrapper, trigger, drawer, compact } = mountMeter()
    expect(trigger.attributes('aria-label')).toBe('上下文用量 95 tokens')
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    await trigger.trigger('click')
    expect(drawer().attributes('data-placement')).toBe('bottom')
    expect(drawer().text()).toContain('上限未知')
    expect(drawer().text()).not.toMatch(/剩余|超出/)
    expect(drawer().text()).toContain('<img src="file">')
    expect(drawer().find('img').exists()).toBe(false)
    expect(drawer().find('[aria-label="压缩上下文"]').exists()).toBe(false)
    await wrapper.setProps({ limit: 0 })
    expect(trigger.text()).toContain('上限为 0')
    expect(wrapper.text()).not.toMatch(/上限未知|%|NaN|Infinity/)
    expect(drawer().text()).toContain('超出 95 tokens')
    await wrapper.setProps({ limit: 100, segments: [], compactable: true })
    expect(trigger.text()).toContain('0%')
    expect(drawer().text()).toContain('剩余 100 tokens')
    expect(drawer().text()).toContain('暂无分项')
    expect(compact().element.disabled).toBe(true)
    await wrapper.get('.varo-drawer__overlay').trigger('click')
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
  })

  it('updates warning bands and exact overage from the latest props', async () => {
    const { wrapper, trigger, drawer } = mountMeter()
    await wrapper.setProps({ limit: 100 })
    await trigger.trigger('click')
    expect(trigger.text()).toContain('95%')
    expect(drawer().text()).toContain('即将用尽')
    expect(drawer().text()).toContain('剩余 5 tokens')
    await wrapper.setProps({ warnAt: 0.95, dangerAt: 1 })
    expect(drawer().text()).toContain('接近上限')
    await wrapper.setProps({ limit: 95 })
    expect(drawer().text()).toContain('剩余 0 tokens')
    await wrapper.setProps({ limit: 50 })
    expect(trigger.text()).toContain('190%')
    expect(drawer().text()).toContain('超出 45 tokens')
  })

  it('emits only on an enabled request and allows closing and reopening during compaction', async () => {
    const { wrapper, trigger, drawer, compact } = mountMeter()
    await wrapper.setProps({ limit: 100, compactable: true, disabled: true })
    await trigger.trigger('click')
    const action = wrapper.findAllComponents(VButton).find(button => button.props('ariaLabel') === '压缩上下文')!
    expect(compact().element.disabled).toBe(true)
    action.vm.$emit('click', undefined)
    expect(wrapper.emitted('compact')).toBeUndefined()
    await wrapper.setProps({ disabled: false })
    await compact().trigger('click')
    expect(wrapper.emitted('compact')).toEqual([[]])
    expect(drawer().text()).toContain('已用 95 / 100 tokens')
    await wrapper.setProps({ compacting: true })
    action.vm.$emit('click', undefined)
    expect(compact().element.disabled).toBe(true)
    await drawer().get('[aria-label="关闭上下文用量明细"]').trigger('click')
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    await trigger.trigger('click')
    expect(drawer().text()).toContain('正在压缩上下文')
    expect(drawer().text()).toContain('系统提示词')
    await wrapper.setProps({ compacting: false, error: '未能压缩' })
    expect(drawer().get('[role="alert"]').text()).toBe('未能压缩')
    expect(wrapper.emitted('compact')).toEqual([[]])
    await compact().trigger('click')
    expect(wrapper.emitted('compact')).toEqual([[], []])
    await wrapper.setProps({ segments: [segments[0]!], error: '', compactable: false })
    expect(trigger.text()).toContain('40%')
    expect(drawer().text()).not.toContain('55 tokens')
    expect(drawer().find('[role="alert"]').exists()).toBe(false)
    expect(drawer().find('[aria-label="压缩上下文"]').exists()).toBe(false)
  })

  it('never discloses a partial total or enables compaction for invalid data', async () => {
    const { wrapper, trigger, drawer, compact } = mountMeter()
    await wrapper.setProps({ limit: 100, compactable: true })
    await trigger.trigger('click')
    for (const tokens of [Number.NaN, Infinity, -1, 0.1, Number.MAX_SAFE_INTEGER]) {
      await wrapper.setProps({ segments: [segments[0]!, { ...segments[1]!, tokens }] })
      expect(drawer().get('[role="alert"]').text()).toContain('用量无效')
      expect(wrapper.text()).not.toMatch(/NaN|Infinity|%|剩余|已用/)
      expect(compact().element.disabled).toBe(true)
    }
    await wrapper.setProps({ segments: [segments[0]!, segments[0]!] })
    expect(drawer().text()).not.toContain('系统提示词')
    await wrapper.setProps({ segments, limit: Infinity })
    expect(drawer().get('[role="alert"]').text()).toContain('上限无效')
    expect(trigger.text()).not.toContain('%')
    await wrapper.setProps({ limit: 100, dangerAt: Number.NaN })
    expect(drawer().get('[role="alert"]').text()).toContain('阈值无效')
    expect(drawer().text()).toContain('剩余 5 tokens')
    expect(compact().element.disabled).toBe(true)
    expect(wrapper.emitted('compact')).toBeUndefined()
  })
})

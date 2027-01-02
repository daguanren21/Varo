// @vitest-environment jsdom

import type { AgentContextSegment } from './components/agent-ui/agent-context-meter.types'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { computeAccessibleName } from 'dom-accessibility-api'
import { afterEach, describe, expect, it } from 'vitest'
import AgentContextMeter from './components/agent-ui/AgentContextMeter.vue'
import { VButton } from './components/ui/button'

enableAutoUnmount(afterEach)

const segments: readonly AgentContextSegment[] = [
  { id: 'system', label: '系统提示词', tokens: 32 },
  { id: 'history', label: '对话历史', tokens: 48 },
]

function mountMeter() {
  const wrapper = mount(AgentContextMeter, { attachTo: document.body, props: { segments } })
  const trigger = wrapper.get<HTMLButtonElement>('button[aria-expanded]')
  const panel = () => wrapper.get('section[aria-label="上下文用量明细"]')
  const compact = () => wrapper.get<HTMLButtonElement>('button.agent-context-meter__compact')
  return { wrapper, trigger, panel, compact }
}

describe('AgentContextMeter', () => {
  it('distinguishes unknown capacity, a hard zero cap, and zero consumption', async () => {
    const { wrapper, trigger, panel, compact } = mountMeter()
    expect(computeAccessibleName(trigger.element)).toBe('上下文用量 80 tokens')
    expect(wrapper.text()).toContain('上限未知')
    expect(wrapper.find('section').exists()).toBe(false)
    await trigger.trigger('click')
    expect(trigger.attributes('aria-expanded')).toBe('true')
    expect(trigger.attributes('aria-controls')).toBe(panel().attributes('id'))
    expect(panel().text()).not.toMatch(/剩余|超出/)
    expect(panel().find('button').exists()).toBe(false)
    expect(panel().findAll('li').map(row => row.text())).toEqual([expect.stringMatching(/系统提示词\s*32 tokens/), expect.stringMatching(/对话历史\s*48 tokens/)])

    await wrapper.setProps({ limit: 0 })
    expect(trigger.text()).toContain('上限为 0')
    expect(wrapper.text()).not.toMatch(/%|上限未知|NaN|Infinity/)
    expect(panel().text()).toContain('超出 80 tokens')
    await wrapper.setProps({ limit: 100, segments: [], compactable: true })
    expect(trigger.text()).toContain('0%')
    expect(panel().text()).toContain('剩余 100 tokens')
    expect(panel().text()).toContain('暂无分项')
    expect(compact().element.disabled).toBe(true)
  })

  it('uses raw ratios for warnings, shows exact overage, and returns focus on Escape', async () => {
    const { wrapper, trigger, panel } = mountMeter()
    await wrapper.setProps({ limit: 100 })
    await trigger.trigger('click')
    expect(computeAccessibleName(trigger.element)).toBe('上下文用量 80%')
    expect(wrapper.text()).toContain('接近上限')
    expect(panel().text()).toContain('剩余 20 tokens')
    await wrapper.setProps({ limit: 10000, segments: [{ ...segments[0]!, tokens: 7999 }] })
    expect(trigger.text()).toContain('80%')
    expect(wrapper.text()).not.toContain('接近上限')
    await wrapper.setProps({ segments, limit: 100, warnAt: 0.5, dangerAt: 0.8 })
    expect(wrapper.text()).toContain('即将用尽')
    await wrapper.setProps({ limit: 80 })
    expect(wrapper.text()).toContain('已达上限')
    expect(panel().text()).toContain('剩余 0 tokens')
    await wrapper.setProps({ limit: 64 })
    expect(trigger.text()).toContain('125%')
    expect(panel().text()).toContain('超出 16 tokens')
    await panel().trigger('keydown', { key: 'Escape' })
    expect(wrapper.find('section').exists()).toBe(false)
    expect(trigger.attributes('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(trigger.element)
  })

  it('requests compaction without changing counts and keeps the disclosure usable while busy', async () => {
    const { wrapper, trigger, panel, compact } = mountMeter()
    await wrapper.setProps({ limit: 100, compactable: true })
    await trigger.trigger('click')
    const action = wrapper.findAllComponents(VButton).find(button => button.classes().includes('agent-context-meter__compact'))!
    await compact().trigger('click')
    expect(wrapper.emitted('compact')).toEqual([[]])
    expect(panel().text()).toContain('已用 80 / 100 tokens')
    await wrapper.setProps({ compacting: true })
    expect(compact().element.disabled).toBe(true)
    action.vm.$emit('click', undefined)
    await trigger.trigger('click')
    expect(wrapper.text()).toContain('正在压缩上下文')
    await trigger.trigger('click')
    expect(panel().text()).toContain('对话历史')
    await wrapper.setProps({ compacting: false, disabled: true, error: '压缩未完成' })
    expect(wrapper.get('[role="alert"]').text()).toBe('压缩未完成')
    expect(compact().element.disabled).toBe(true)
    await compact().trigger('click')
    expect(wrapper.emitted('compact')).toEqual([[]])
    await wrapper.setProps({ disabled: false })
    await compact().trigger('click')
    expect(wrapper.emitted('compact')).toEqual([[], []])
    await wrapper.setProps({ segments: [segments[0]!], error: '', compactable: false })
    expect(trigger.text()).toContain('32%')
    expect(panel().text()).not.toContain('对话历史')
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(panel().find('button').exists()).toBe(false)
  })

  it('rejects unsafe totals, duplicate IDs, invalid limits and invalid thresholds without guessing', async () => {
    const { wrapper, trigger, panel, compact } = mountMeter()
    await wrapper.setProps({ compactable: true, limit: 100 })
    await trigger.trigger('click')
    for (const tokens of [Number.NaN, Infinity, -1, 1.5, Number.MAX_SAFE_INTEGER]) {
      await wrapper.setProps({ segments: [segments[0]!, { ...segments[1]!, tokens }] })
      expect(panel().get('[role="alert"]').text()).toContain('用量无效')
      expect(wrapper.text()).not.toMatch(/NaN|Infinity|%|剩余|已用/)
      expect(compact().element.disabled).toBe(true)
    }
    await wrapper.setProps({ segments: [segments[0]!, segments[0]!] })
    expect(panel().find('li').exists()).toBe(false)
    await wrapper.setProps({ segments, limit: -1 })
    expect(panel().get('[role="alert"]').text()).toContain('上限无效')
    expect(trigger.text()).not.toContain('%')
    await wrapper.setProps({ limit: 100, warnAt: 0.9, dangerAt: 0.7 })
    expect(panel().get('[role="alert"]').text()).toContain('阈值无效')
    expect(panel().text()).toContain('剩余 20 tokens')
    expect(compact().element.disabled).toBe(true)
    expect(wrapper.emitted('compact')).toBeUndefined()
  })
})

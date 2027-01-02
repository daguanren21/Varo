// @vitest-environment jsdom

import type { AgentDecision } from './components/agent-ui/agent-decision.types'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import AgentDecisionCard from './components/agent-ui/AgentDecisionCard.vue'
import { VButton } from './components/ui/button'
import { VInput } from './components/ui/input'

enableAutoUnmount(afterEach)

const decision: AgentDecision = {
  id: 'sections',
  title: '报告内容',
  status: 'pending',
  allowCustom: true,
  options: [{ id: 'a', label: '简介', recommended: true }, { id: 'b', label: '预算' }, { id: 'c', label: '合同', disabled: true }],
}

function mountCard(question: AgentDecision | readonly AgentDecision[]) {
  const wrapper = mount(AgentDecisionCard, { props: { decision: question } })
  return {
    wrapper,
    option: (label: string) => wrapper.get<HTMLButtonElement>(`button[aria-label^="${label}"]`),
    input: () => wrapper.get<HTMLInputElement>('input[aria-label="自定义回答"]'),
    submit: () => wrapper.get<HTMLButtonElement>('button.agent-decision__submit'),
  }
}

describe('H5 AgentDecisionCard', () => {
  it('keeps single and custom answers exclusive and preserves rejected drafts for correction', async () => {
    const { wrapper, option, input, submit } = mountCard(decision)
    expect(submit().element.disabled).toBe(true)
    expect(option('合同').element.disabled).toBe(true)
    await option('简介').trigger('click')
    await option('预算').trigger('click')
    expect(option('简介').attributes('aria-pressed')).toBe('false')
    await submit().trigger('click')
    expect(wrapper.emitted('answer')).toEqual([[{ decisionId: 'sections', answer: { kind: 'option', optionId: 'b' } }]])
    await input().setValue('  ')
    expect(option('预算').attributes('aria-pressed')).toBe('false')
    expect(submit().element.disabled).toBe(true)
    await input().setValue('  一页摘要  ')
    await wrapper.setProps({ decision: { ...decision, status: 'submitting' } })
    expect(input().element.disabled).toBe(true)
    expect(submit().element.disabled).toBe(true)
    await wrapper.setProps({ decision: { ...decision, status: 'error', error: '请重试' } })
    expect(wrapper.get('[role="alert"]').text()).toBe('请重试')
    expect(input().element.value).toBe('  一页摘要  ')
    await submit().trigger('click')
    expect(wrapper.emitted('answer')?.[1]).toEqual([{ decisionId: 'sections', answer: { kind: 'text', text: '一页摘要' } }])
  })

  it('waits for host acceptance, retains the accepted choices and ignores callbacks from the previous question', async () => {
    const first = { ...decision, multiple: true }
    const next = { ...decision, id: 'audience', title: '读者', options: [{ id: 'a', label: '团队' }] }
    const { wrapper, option, input, submit } = mountCard([first, next])
    expect(wrapper.text()).not.toContain('读者')
    const lateInput = wrapper.getComponent(VInput).vm.$.vnode.props!['onUpdate:value'] as (value: string) => void
    const lateSubmit = wrapper.findAllComponents(VButton).find(item => item.classes().includes('agent-decision__submit'))!.vm.$.vnode.props!.onClick as () => void
    await option('简介').trigger('click')
    await option('简介').trigger('click')
    expect(submit().element.disabled).toBe(true)
    await option('预算').trigger('click')
    await option('简介').trigger('click')
    expect(option('简介').attributes('aria-pressed')).toBe('true')
    expect(option('预算').attributes('aria-pressed')).toBe('true')
    expect(wrapper.emitted('answer')).toBeUndefined()
    await submit().trigger('click')
    const answer = { kind: 'options', optionIds: ['b', 'a'] } as const
    expect(wrapper.emitted('answer')).toEqual([[{ decisionId: 'sections', answer }]])
    expect(wrapper.text()).not.toContain('读者')
    const accepted: AgentDecision = { ...first, status: 'answered', answer }
    await wrapper.setProps({ decision: [accepted, next] })
    expect(wrapper.get('[role="status"]').text()).toContain('预算、简介')
    expect(wrapper.text()).toContain('读者')
    expect(submit().element.disabled).toBe(true)
    await input().setValue('作者')
    lateInput('迟到的草稿')
    lateSubmit()
    expect(wrapper.emitted('answer')).toHaveLength(1)
    await submit().trigger('click')
    expect(wrapper.emitted('answer')?.[1]).toEqual([{ decisionId: 'audience', answer: { kind: 'text', text: '作者' } }])
    await wrapper.setProps({ decision: [accepted, { ...next, answer: { kind: 'text', text: '作者' } }] })
    const results = wrapper.findAll('[role="status"]')
    expect(results[0].text()).toContain('预算、简介')
    expect(results[1].text()).toContain('作者')
    expect(wrapper.find('button').exists()).toBe(false)
  })

  it('rejects disabled, revoked and replaced drafts even on a queued submit', async () => {
    const multiple = { ...decision, multiple: true }
    const { wrapper, option, input, submit } = mountCard(multiple)
    const queued = wrapper.findAllComponents(VButton).find(item => item.classes().includes('agent-decision__submit'))!.vm.$.vnode.props!.onClick as () => void
    await option('简介').trigger('click')
    await option('预算').trigger('click')
    await wrapper.setProps({ disabled: true })
    queued()
    await wrapper.setProps({ disabled: false, decision: { ...multiple, options: multiple.options.slice(1) } })
    expect(submit().element.disabled).toBe(true)
    queued()
    await input().setValue('选项之外')
    await wrapper.setProps({ decision: { ...multiple, id: 'new' } })
    expect(input().element.value).toBe('')
    expect(submit().element.disabled).toBe(true)
    await option('简介').trigger('click')
    queued()
    expect(wrapper.emitted('answer')).toBeUndefined()
  })
})

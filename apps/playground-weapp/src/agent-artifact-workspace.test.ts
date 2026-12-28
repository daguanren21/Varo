// @vitest-environment jsdom

import type { AgentArtifactReviewTarget } from './components/agent-ui/agent-artifact-review.types'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createArtifactFiles } from '../../fixtures/agent-artifacts'
import AgentArtifactsDemo from './agent-studio/artifacts/index.vue'
import AgentArtifactReview from './components/agent-ui/AgentArtifactReview.vue'
import AgentArtifactWorkspace from './components/blocks/agent-artifact-workspace.vue'
import VButton from './components/ui/v-button.vue'
import VInput from './components/ui/v-input.vue'

enableAutoUnmount(afterEach)
const selected = { fileId: 'report', versionId: 'v2' }
const target: AgentArtifactReviewTarget = { ...selected, title: '日报 · V2', annotations: [], review: { status: 'pending' } }
const button = (label: string) => `button[aria-label="${label}"]`

describe('native Agent Artifact Workspace', () => {
  it('handles empty native properties, projects only local text and shows a unified wrapped diff with no review actions', async () => {
    const wrapper = mount(AgentArtifactWorkspace, { props: { files: null, selection: null } })
    expect(wrapper.text()).toContain('暂无产物')
    const literal = '<image src="https://example.invalid/test">'
    const file = createArtifactFiles()[0]
    const version = { ...file.versions[0], content: literal, previewUrl: 'https://example.invalid/image', diff: [{ type: 'add' as const, content: literal }] }
    const supplied = { ...file, previewUrl: version.previewUrl, versions: [version] }
    await wrapper.setProps({ files: [supplied] })
    expect(wrapper.get('.agent-artifact__body').text()).toBe(literal)
    expect(wrapper.find('image, a, web-view').exists()).toBe(false)
    await wrapper.get('.agent-artifact__open').trigger('click')
    expect(wrapper.text()).toContain(literal)
    expect(wrapper.find('image, a, web-view').exists()).toBe(false)
    wrapper.getComponent(AgentArtifactReview).vm.$emit('review', { ...selected, action: 'approve' })
    await wrapper.get(button('返回预览')).trigger('click')
    await wrapper.get(button('差异')).trigger('click')
    const diff = wrapper.get('.agent-file-diff')
    expect(diff.attributes('data-view')).toBe('unified')
    expect(diff.attributes('data-wrap')).toBe('true')
    expect(diff.text()).toContain(literal)
    expect(diff.find('image, a, .agent-file-diff__footer, .agent-file-diff__toolbar').exists()).toBe(false)
    await diff.get('.agent-file-diff__line').trigger('click')
    expect(wrapper.emitted('review')).toBeUndefined()
    expect(wrapper.emitted('select')).toBeUndefined()
  })

  it('does not retarget queued picker and editor taps to a different file at the same loop index', async () => {
    const files = createArtifactFiles()
    const wrapper = mount(AgentArtifactWorkspace, { props: { files, selection: selected } })
    const queued = (label: string) => wrapper.findAllComponents(VButton).find(item => item.props('ariaLabel') === label)!.vm.$.vnode.props!.onClick as () => void
    const oldVersion = queued('V1')
    const oldEdit = wrapper.getComponent(VInput).vm.$.vnode.props!['onUpdate:value'] as (text: string) => void
    await wrapper.get('textarea').setValue('报告草稿')
    await wrapper.get(button('通过版本')).trigger('click')
    const oldConfirm = queued('确认通过')
    await wrapper.get(button('net.ts')).trigger('click')
    const next = { fileId: 'net', versionId: 'v2' }
    expect(wrapper.emitted('select')).toEqual([[next]])
    expect(wrapper.get('.agent-artifact__body').text()).toContain('实收 ¥252')
    await wrapper.setProps({ selection: next })
    expect(wrapper.get<HTMLTextAreaElement>('textarea').element.value).toBe('')
    expect(wrapper.find(button('确认通过')).exists()).toBe(false)
    oldVersion()
    oldEdit('迟到的批注')
    expect(wrapper.emitted('select')).toHaveLength(1)
    await wrapper.get(button('通过版本')).trigger('click')
    oldConfirm()
    wrapper.getComponent(AgentArtifactReview).vm.$emit('review', { ...selected, action: 'approve' })
    expect(wrapper.emitted('review')).toBeUndefined()
    await wrapper.get(button('取消通过')).trigger('click')
    expect(wrapper.get<HTMLTextAreaElement>('textarea').element.value).toBe('')
    await wrapper.get(button('通过版本')).trigger('click')
    await wrapper.get(button('确认通过')).trigger('click')
    expect(wrapper.emitted('review')).toEqual([[{ ...next, action: 'approve' }]])
    expect(wrapper.text()).toContain('待评审')
    await wrapper.setProps({ files: [files[0]] })
    expect(wrapper.find('.agent-artifact-review').exists()).toBe(false)
    expect(wrapper.text()).toContain('版本不可用')
    await wrapper.get(button('日报.md')).trigger('click')
    expect(wrapper.emitted('select')?.[1]).toEqual([selected])
  })

  it('supports local selection and locks queued callbacks during submission or when disabled', async () => {
    const wrapper = mount(AgentArtifactWorkspace, { props: { files: createArtifactFiles() } })
    await wrapper.get(button('V1')).trigger('click')
    expect(wrapper.get('.agent-artifact__body').text()).toContain('实收 ¥300')
    expect(wrapper.emitted('select')).toEqual([[{ ...selected, versionId: 'v1' }]])
    const queued = wrapper.findAllComponents(VButton).find(item => item.props('ariaLabel') === 'net.ts')!.vm.$.vnode.props!.onClick as () => void
    for (const lock of [{ busy: true }, { busy: false, disabled: true }]) {
      await wrapper.setProps(lock)
      expect(wrapper.get<HTMLTextAreaElement>('textarea').element.disabled).toBe(true)
      queued()
      wrapper.getComponent(AgentArtifactReview).vm.$emit('review', { ...selected, versionId: 'v1', action: 'approve' })
    }
    expect(wrapper.emitted('select')).toHaveLength(1)
    expect(wrapper.emitted('review')).toBeUndefined()
    await wrapper.setProps({ files: [] })
    expect(wrapper.text()).toContain('暂无产物')
  })

  it('binds a standalone editor after initialization and invalidates confirmations on cancel, locks, removal and teardown', async () => {
    const onReview = vi.fn()
    const wrapper = mount(AgentArtifactReview, { props: { target: null, onReview } })
    expect(wrapper.find('textarea').exists()).toBe(false)
    await wrapper.setProps({ target })
    const queued = (label: string) => wrapper.findAllComponents(VButton).find(item => item.props('ariaLabel') === label)!.vm.$.vnode.props!.onClick as () => void
    await wrapper.get('textarea').setValue('  ')
    expect(wrapper.get<HTMLButtonElement>(button('要求修改')).element.disabled).toBe(true)
    queued('要求修改')()
    queued('添加批注')()
    await wrapper.get('textarea').setValue('  请核对金额  ')
    await wrapper.get(button('添加批注')).trigger('click')
    expect(wrapper.text()).toContain('此版本暂无批注')
    expect(wrapper.get<HTMLTextAreaElement>('textarea').element.value).toBe('')
    await wrapper.get('textarea').setValue('  补上退款  ')
    await wrapper.get(button('要求修改')).trigger('click')
    expect(onReview.mock.calls).toEqual([[{ ...selected, action: 'comment', text: '请核对金额' }], [{ ...selected, action: 'request-changes', reason: '补上退款' }]])
    await wrapper.get(button('通过版本')).trigger('click')
    const first = queued('确认通过')
    await wrapper.get(button('取消通过')).trigger('click')
    await wrapper.get(button('通过版本')).trigger('click')
    first()
    const second = queued('确认通过')
    await wrapper.setProps({ busy: true })
    second()
    await wrapper.setProps({ busy: false })
    expect(wrapper.find(button('确认通过')).exists()).toBe(false)
    await wrapper.setProps({ target: null })
    await wrapper.setProps({ target })
    expect(wrapper.get<HTMLTextAreaElement>('textarea').element.value).toBe('')
    await wrapper.get(button('通过版本')).trigger('click')
    const after = queued('确认通过')
    wrapper.unmount()
    after()
    expect(onReview).toHaveBeenCalledTimes(2)
  })

  it('keeps a changes request read-only without displaying an empty reason label', async () => {
    const reviewed: AgentArtifactReviewTarget = { ...target, review: { status: 'changes-requested', reason: '' } }
    const wrapper = mount(AgentArtifactReview, { props: { target: reviewed } })
    expect(wrapper.text()).toContain('需修改')
    expect(wrapper.text()).not.toContain('修改原因：')
    expect(wrapper.find('textarea, button').exists()).toBe(false)
    await wrapper.setProps({ target: { ...target, review: { status: 'changes-requested', reason: '补充退款' } } })
    expect(wrapper.text()).toContain('修改原因：补充退款')
  })

  it('stores comments and opposite decisions only on the reviewed file and version in the demo', async () => {
    const wrapper = mount(AgentArtifactsDemo)
    const tap = (label: string) => wrapper.get(button(label)).trigger('click')
    await wrapper.get('textarea').setValue('已对账')
    await tap('添加批注')
    expect(wrapper.text()).toContain('已对账')
    await tap('V1')
    expect(wrapper.text()).not.toContain('已对账')
    await wrapper.get('textarea').setValue('扣除退款')
    await tap('要求修改')
    expect(wrapper.text()).toContain('修改原因：扣除退款')
    await tap('V2')
    expect(wrapper.text()).toContain('已对账')
    await tap('通过版本')
    await tap('确认通过')
    expect(wrapper.text()).toContain('已通过')
    expect(wrapper.find('textarea').exists()).toBe(false)
    await tap('net.ts')
    expect(wrapper.text()).toContain('待评审')
    expect(wrapper.text()).not.toContain('已对账')
    await tap('日报.md')
    expect(wrapper.text()).toContain('已通过')
    await tap('V1')
    expect(wrapper.text()).toContain('需修改')
    expect(wrapper.text()).toContain('修改原因：扣除退款')
  })
})

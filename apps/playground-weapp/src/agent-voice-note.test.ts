// @vitest-environment jsdom

import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, KeepAlive, nextTick, shallowRef } from 'vue'
import AgentVoiceDemo from './blocks-lab/agent-voice/index.vue'
import AgentVoiceControls from './components/agent-ui/agent-voice-controls.vue'
import AgentVoiceNote from './components/agent-ui/AgentVoiceNote.vue'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})
enableAutoUnmount(afterEach)

function wechat() {
  vi.useFakeTimers()
  const manager = {
    start: vi.fn<WechatMiniprogram.RecorderManager['start']>(),
    stop: vi.fn<WechatMiniprogram.RecorderManager['stop']>(),
    onStart: vi.fn<WechatMiniprogram.RecorderManager['onStart']>(),
    onFrameRecorded: vi.fn<WechatMiniprogram.RecorderManager['onFrameRecorded']>(),
    onStop: vi.fn<WechatMiniprogram.RecorderManager['onStop']>(),
    onError: vi.fn<WechatMiniprogram.RecorderManager['onError']>(),
    onInterruptionBegin: vi.fn<WechatMiniprogram.RecorderManager['onInterruptionBegin']>(),
  }
  const getRecorderManager = vi.fn(() => manager)
  vi.stubGlobal('wx', { getRecorderManager })
  return {
    manager,
    getRecorderManager,
    started() { manager.onStart.mock.calls[0]![0]({ errMsg: 'start:ok' }) },
    interrupted() { manager.onInterruptionBegin.mock.calls[0]![0]({ errMsg: 'interruption' }) },
    failed(errMsg: string) { manager.onError.mock.calls[0]![0]({ errMsg }) },
    frame(...samples: number[]) {
      const frameBuffer = new Int16Array(samples).buffer
      manager.onFrameRecorded.mock.calls[0]![0]({ frameBuffer, isLastFrame: false })
    },
    stopped(tempFilePath = 'wxfile://tmp/take.pcm', duration = 1250) {
      manager.onStop.mock.calls[0]![0]({ tempFilePath, duration, fileSize: 40000 })
    },
  }
}

function mountNote(enabled = true) {
  const wrapper = mount(AgentVoiceNote, { props: { enabled } })
  const button = (label: string) => wrapper.get<HTMLButtonElement>(`button[aria-label="${label}"]`)
  return { wrapper, button, start: () => button('开始录音').trigger('click') }
}

describe('native AgentVoiceNote capture', () => {
  it('does not acquire a recorder on mount and requires both a supported host and opt-in', async () => {
    vi.stubGlobal('wx', undefined)
    const missing = mountNote()
    expect(missing.wrapper.text()).toContain('当前环境不支持录音')
    expect(missing.button('开始录音').element.disabled).toBe(true)
    const host = wechat()
    const note = mountNote(false)
    expect(note.button('开始录音').element.disabled).toBe(true)
    await note.wrapper.setProps({ enabled: true })
    expect(host.getRecorderManager).not.toHaveBeenCalled()
    await note.start()
    expect(host.manager.start).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      format: 'PCM',
      frameSize: expect.any(Number),
      duration: 60_000,
      numberOfChannels: 1,
      sampleRate: 16000,
    }))
  })

  it('requires a fresh tap after permissions are revoked and re-enabled', async () => {
    const host = wechat()
    const { wrapper, start } = mountNote()
    const controls = wrapper.getComponent(AgentVoiceControls)
    const id = controls.props('takeId')
    const queued = controls.vm.$.vnode.props!.onStart as (id: number) => void
    await wrapper.setProps({ enabled: false })
    await wrapper.setProps({ enabled: true })
    queued(id!)
    expect(host.getRecorderManager).not.toHaveBeenCalled()
    await start()
    expect(host.manager.start).toHaveBeenCalledOnce()
  })

  it('releases ownership after an empty terminal result without a user stop', async () => {
    const host = wechat()
    const { wrapper, start } = mountNote()
    await start()
    host.started()
    host.stopped('', 0)
    await nextTick()
    expect(wrapper.get('[role="alert"]').text()).toContain('重新录音')
    await start()
    expect(host.manager.start).toHaveBeenCalledTimes(2)
    expect(wrapper.emitted('send')).toBeUndefined()
  })

  it('uses signed PCM samples for volume and hands off only the reviewed local file once', async () => {
    const host = wechat()
    const { wrapper, start, button } = mountNote()
    await start()
    expect(button('结束录音').element.disabled).toBe(true)
    host.started()
    host.frame(0, 0)
    await nextTick()
    const bar = () => Number.parseFloat(wrapper.get<HTMLElement>('.agent-voice-note__wave > :last-child').element.style.height)
    const quiet = bar()
    host.frame(-8192, 8192)
    vi.advanceTimersByTime(1250)
    await nextTick()
    expect(bar()).toBeGreaterThan(quiet)
    expect(wrapper.get('[role="timer"]').text()).toContain('00:01')
    await button('结束录音').trigger('click')
    expect(host.manager.stop).toHaveBeenCalledOnce()
    expect(wrapper.find('textarea').exists()).toBe(false)
    host.stopped()
    await nextTick()
    expect(wrapper.emitted('send')).toBeUndefined()
    await wrapper.get('textarea').setValue('会议记录')
    const confirm = button('确认发送')
    await Promise.all([confirm.trigger('click'), confirm.trigger('click')])
    expect(wrapper.emitted('send')).toEqual([[{ tempFilePath: 'wxfile://tmp/take.pcm', duration: 1250, note: '会议记录' }]])
    expect(wrapper.find('textarea').exists()).toBe(false)
  })

  it('drains a cancelled permission request before allowing another owner and binds listeners only once', async () => {
    const host = wechat()
    const first = mountNote()
    const second = mountNote()
    await first.start()
    await first.button('取消录音').trigger('click')
    await second.start()
    expect(second.wrapper.get('[role="alert"]').text()).toContain('使用中')
    expect(host.manager.start).toHaveBeenCalledOnce()
    host.started()
    expect(host.manager.stop).toHaveBeenCalledOnce()
    host.stopped()
    await second.start()
    host.started()
    host.stopped('wxfile://tmp/stale.pcm')
    host.stopped('wxfile://tmp/previous-long.pcm', 60_000)
    await nextTick()
    expect(first.wrapper.find('textarea').exists()).toBe(false)
    expect(second.wrapper.text()).toContain('录音中')
    expect(host.manager.onStart).toHaveBeenCalledOnce()
    expect(host.manager.onFrameRecorded).toHaveBeenCalledOnce()
    expect(host.manager.onStop).toHaveBeenCalledOnce()
    expect(host.manager.onError).toHaveBeenCalledOnce()
    vi.advanceTimersByTime(1250)
    await second.button('结束录音').trigger('click')
    host.stopped('wxfile://tmp/take.pcm')
    host.stopped('wxfile://tmp/unrelated.pcm', 30_000)
    await nextTick()
    expect(second.wrapper.find('textarea').exists()).toBe(false)
    host.stopped('wxfile://tmp/current.pcm')
    await nextTick()
    await second.button('确认发送').trigger('click')
    expect(first.wrapper.emitted('send')).toBeUndefined()
    expect(second.wrapper.emitted('send')).toEqual([[{ tempFilePath: 'wxfile://tmp/current.pcm', duration: 1250, note: '' }]])
  })

  it('accepts audio captured while WeChat flushes the encoder after a stop request', async () => {
    const host = wechat()
    const { wrapper, start, button } = mountNote()
    await start()
    host.started()
    vi.advanceTimersByTime(1291)
    await nextTick()
    await button('结束录音').trigger('click')
    vi.advanceTimersByTime(392)
    host.stopped('wxfile://tmp/flush.pcm', 1659)
    await nextTick()
    expect(wrapper.emitted('send')).toBeUndefined()
    await button('确认发送').trigger('click')
    expect(wrapper.emitted('send')).toEqual([[{ tempFilePath: 'wxfile://tmp/flush.pcm', duration: 1659, note: '' }]])
  })

  it('does not review an unmatched stop or keep the next owner locked out', async () => {
    const host = wechat()
    const { wrapper, start, button } = mountNote()
    await start()
    host.started()
    vi.advanceTimersByTime(1500)
    await nextTick()
    await button('结束录音').trigger('click')
    host.stopped('wxfile://tmp/old.pcm', 30_000)
    vi.advanceTimersByTime(5000)
    await nextTick()
    expect(wrapper.get('[role="alert"]').text()).toContain('录音失败')
    expect(wrapper.find('textarea').exists()).toBe(false)
    await start()
    expect(host.manager.start).toHaveBeenCalledTimes(2)
    expect(wrapper.emitted('send')).toBeUndefined()
  })

  it('releases an interrupted start without a terminal event and stops a late orphan grant', async () => {
    const host = wechat()
    const { wrapper, start } = mountNote()
    await start()
    host.interrupted()
    await nextTick()
    expect(wrapper.get('[role="alert"]').text()).toContain('中断')
    vi.advanceTimersByTime(5000)
    host.started()
    expect(host.manager.stop).toHaveBeenCalledOnce()
    host.stopped()
    await start()
    expect(host.manager.start).toHaveBeenCalledTimes(2)
    host.started()
    await nextTick()
    expect(wrapper.text()).toContain('录音中')
    expect(wrapper.emitted('send')).toBeUndefined()
  })

  it('clears failed and interrupted captures without exposing private errors or creating a review', async () => {
    const host = wechat()
    const { wrapper, start, button } = mountNote()
    await start()
    host.failed('record:fail auth deny private detail')
    await nextTick()
    expect(wrapper.get('[role="alert"]').text()).toContain('麦克风权限')
    expect(wrapper.text()).not.toContain('private detail')
    await start()
    host.started()
    host.interrupted()
    host.stopped()
    await nextTick()
    expect(host.manager.stop).toHaveBeenCalledOnce()
    expect(wrapper.get('[role="alert"]').text()).toContain('中断')
    await start()
    host.started()
    await nextTick()
    await button('结束录音').trigger('click')
    host.stopped('')
    await nextTick()
    expect(wrapper.get('[role="alert"]').text()).toContain('重新录音')
    expect(wrapper.find('textarea').exists()).toBe(false)
    expect(wrapper.emitted('send')).toBeUndefined()
  })

  it.each(['cancel', 'disable', 'unmount'])('stops on %s and ignores late frames and file results', async (action) => {
    const host = wechat()
    const { wrapper, start, button } = mountNote()
    await start()
    host.started()
    await nextTick()
    if (action === 'cancel') { await button('取消录音').trigger('click') }
    else if (action === 'disable') { await wrapper.setProps({ enabled: false }) }
    else { wrapper.unmount() }
    host.frame(32000, -32000)
    host.stopped()
    vi.advanceTimersByTime(60_000)
    await nextTick()
    expect(host.manager.stop).toHaveBeenCalledOnce()
    expect(wrapper.emitted('send')).toBeUndefined()
    if (action !== 'unmount') { expect(wrapper.find('textarea').exists()).toBe(false) }
  })

  it('drops a capture on deactivation and does not resurrect it when the page returns', async () => {
    const host = wechat()
    const visible = shallowRef(true)
    const wrapper = mount({
      render: () => h(KeepAlive, null, { default: () => visible.value ? h(AgentVoiceNote, { enabled: true }) : null }),
    })
    await wrapper.get('button[aria-label="开始录音"]').trigger('click')
    host.started()
    visible.value = false
    await nextTick()
    expect(host.manager.stop).toHaveBeenCalledOnce()
    host.stopped()
    visible.value = true
    await nextTick()
    expect(wrapper.find('textarea').exists()).toBe(false)
    expect(wrapper.get('button').text()).toContain('开始录音')
  })

  it('auto-stops at the limit and rejects a stale editor confirmation after discard', async () => {
    const host = wechat()
    const { wrapper, start, button } = mountNote()
    await start()
    host.started()
    vi.advanceTimersByTime(60_000)
    expect(host.manager.stop).toHaveBeenCalledOnce()
    host.stopped('wxfile://tmp/first.pcm', 60_000)
    await nextTick()
    const editor = wrapper.getComponent(AgentVoiceControls)
    const id = editor.props('takeId')!
    const queued = editor.vm.$.vnode.props!.onConfirm as (review: { id: number, note: string }) => void
    await button('丢弃录音').trigger('click')
    await start()
    host.started()
    await nextTick()
    vi.advanceTimersByTime(1250)
    await button('结束录音').trigger('click')
    host.stopped('wxfile://tmp/second.pcm')
    await nextTick()
    queued({ id, note: '不应发送' })
    expect(wrapper.emitted('send')).toBeUndefined()
    await button('确认发送').trigger('click')
    expect(wrapper.emitted('send')).toEqual([[{ tempFilePath: 'wxfile://tmp/second.pcm', duration: 1250, note: '' }]])
  })

  it('shows only the confirmed file name, duration and edited text in the local demo receipt', async () => {
    const host = wechat()
    const demo = mount(AgentVoiceDemo)
    await demo.get('button[aria-label="开始录音"]').trigger('click')
    host.started()
    await nextTick()
    vi.advanceTimersByTime(2420)
    await demo.get('button[aria-label="结束录音"]').trigger('click')
    host.stopped('wxfile://tmp/actual.pcm', 2420)
    await nextTick()
    await demo.get('textarea').setValue('稍后整理')
    expect(demo.find('[data-voice="receipt"]').exists()).toBe(false)
    await demo.get('button[aria-label="确认发送"]').trigger('click')
    const receipt = demo.get('[data-voice="receipt"]').text()
    expect(receipt).toContain('2.42 秒，临时文件 actual.pcm')
    expect(receipt).toContain('稍后整理')
    expect(receipt).not.toContain('wxfile://')
  })
})

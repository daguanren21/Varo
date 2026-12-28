// @vitest-environment jsdom

import type { AgentVoiceNotePayload } from './components/agent-ui/agent-voice-note.types'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import AgentVoiceNote from './components/agent-ui/AgentVoiceNote.vue'
import { VButton } from './components/ui/button'
import AgentVoiceDemo from './features/AgentVoiceDemo.vue'

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
enableAutoUnmount(afterEach)

function browser() {
  vi.useFakeTimers()
  const track = { stop: vi.fn() }
  const stream = { getTracks: () => [track] }
  const getUserMedia = vi.fn(async () => stream)
  const close = vi.fn(async () => {})
  const sample = vi.fn((data: Float32Array) => { data.fill(0.25) })
  const encoders: Encoder[] = []
  class Encoder {
    state = 'inactive'
    mimeType = 'audio/webm'
    ondataavailable: ((event: { data: Blob }) => void) | null = null
    onstop: (() => void) | null = null
    onerror: (() => void) | null = null
    start() { this.state = 'recording'; encoders.push(this) }
    stop = vi.fn(() => { this.state = 'inactive' })
    flush(data: Blob) {
      this.ondataavailable?.({ data })
      this.onstop?.()
    }
  }
  class Context {
    state = 'running'
    close = close
    createAnalyser() { return { getFloatTimeDomainData: sample } }
    createMediaStreamSource() { return { connect: vi.fn() } }
  }
  vi.stubGlobal('isSecureContext', true)
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } })
  vi.stubGlobal('MediaRecorder', Encoder)
  vi.stubGlobal('AudioContext', Context)
  return { track, getUserMedia, stream, encoders, close, sample }
}

async function mountNote(enabled = true) {
  const wrapper = mount(AgentVoiceNote, { props: { enabled } })
  await nextTick()
  const button = (label: string) => wrapper.get<HTMLButtonElement>(`button[aria-label="${label}"]`)
  async function start() {
    await button('开始录音').trigger('click')
    await nextTick()
  }
  return { wrapper, button, start }
}

const audio = new Blob(['voice'], { type: 'audio/webm' })

describe('AgentVoiceNote browser capture', () => {
  it('requires a secure context, explicit opt-in and a user action before requesting audio', async () => {
    const host = browser()
    vi.stubGlobal('isSecureContext', false)
    const unsupported = await mountNote()
    expect(unsupported.wrapper.text()).toContain('当前环境不支持录音')
    expect(unsupported.button('开始录音').element.disabled).toBe(true)
    await unsupported.start()
    vi.stubGlobal('isSecureContext', true)
    const note = await mountNote(false)
    expect(note.button('开始录音').element.disabled).toBe(true)
    await note.wrapper.setProps({ enabled: true })
    expect(host.getUserMedia).not.toHaveBeenCalled()
    await note.start()
    expect(host.getUserMedia).toHaveBeenCalledExactlyOnceWith({ audio: true })
  })

  it('measures live audio, releases the mic before encoding finishes and sends the actual reviewed blob once', async () => {
    const host = browser()
    const { wrapper, button, start } = await mountNote()
    await start()
    const bar = () => Number.parseFloat(wrapper.get<HTMLElement>('.agent-voice-note__wave > :last-child').element.style.height)
    const quiet = bar()
    vi.advanceTimersByTime(1250)
    await nextTick()
    expect(bar()).toBeGreaterThan(quiet)
    expect(wrapper.get('[role="timer"]').text()).toContain('00:01')
    await button('结束录音').trigger('click')
    expect(host.track.stop).toHaveBeenCalledOnce()
    expect(host.close).toHaveBeenCalledOnce()
    expect(wrapper.find('[aria-label="确认发送"]').exists()).toBe(false)
    host.encoders[0]!.flush(audio)
    await nextTick()
    expect(wrapper.emitted('send')).toBeUndefined()
    await wrapper.get('textarea').setValue('会议记录')
    const confirm = button('确认发送')
    await Promise.all([confirm.trigger('click'), confirm.trigger('click')])
    const sent = wrapper.emitted<[AgentVoiceNotePayload]>('send')
    expect(sent).toEqual([[{ blob: audio, duration: 1250, note: '会议记录' }]])
    expect(sent![0]![0].blob).toBe(audio)
    expect(wrapper.find('textarea').exists()).toBe(false)
  })

  it('discards a late permission grant without touching the replacement recording', async () => {
    const host = browser()
    let grant!: (stream: typeof host.stream) => void
    host.getUserMedia.mockReturnValueOnce(new Promise<typeof host.stream>((resolve) => { grant = resolve }))
    const { wrapper, button, start } = await mountNote()
    await start()
    await button('取消录音').trigger('click')
    expect(host.close).toHaveBeenCalledOnce()
    await start()
    const lateTrack = { stop: vi.fn() }
    grant({ getTracks: () => [lateTrack] })
    await nextTick()
    expect(lateTrack.stop).toHaveBeenCalledOnce()
    expect(host.track.stop).not.toHaveBeenCalled()
    expect(host.encoders).toHaveLength(1)
    expect(wrapper.text()).toContain('录音中')
    expect(wrapper.emitted('send')).toBeUndefined()
  })

  it('reports denied permission and empty output without emitting or auto-retrying', async () => {
    const host = browser()
    host.getUserMedia.mockRejectedValueOnce(new DOMException('private device detail', 'NotAllowedError'))
    const { wrapper, start, button } = await mountNote()
    await start()
    expect(wrapper.get('[role="alert"]').text()).toContain('麦克风权限')
    expect(wrapper.text()).not.toContain('private device detail')
    expect(host.close).toHaveBeenCalledOnce()
    expect(host.getUserMedia).toHaveBeenCalledOnce()
    await start()
    vi.advanceTimersByTime(500)
    await button('结束录音').trigger('click')
    host.encoders[0]!.flush(new Blob([]))
    await nextTick()
    expect(wrapper.get('[role="alert"]').text()).toContain('重新录音')
    expect(wrapper.emitted('send')).toBeUndefined()
  })

  it.each(['cancel', 'disable', 'hide', 'unmount'])('releases input on %s and ignores late encoder events', async (action) => {
    const host = browser()
    const { wrapper, button, start } = await mountNote()
    await start()
    const encoder = host.encoders[0]!
    const lateData = encoder.ondataavailable!
    const lateStop = encoder.onstop!
    if (action === 'cancel') { await button('取消录音').trigger('click') }
    else if (action === 'disable') { await wrapper.setProps({ enabled: false }) }
    else if (action === 'hide') { window.dispatchEvent(new Event('pagehide')) }
    else { wrapper.unmount() }
    lateData({ data: audio })
    lateStop()
    vi.advanceTimersByTime(60_000)
    await nextTick()
    expect(host.track.stop).toHaveBeenCalledOnce()
    expect(host.close).toHaveBeenCalledOnce()
    expect(encoder.stop).toHaveBeenCalledOnce()
    expect(host.sample).not.toHaveBeenCalled()
    expect(wrapper.emitted('send')).toBeUndefined()
    if (action !== 'unmount') { expect(wrapper.find('textarea').exists()).toBe(false) }
  })

  it('discards the full blob when a blocked timer misses the recording deadline', async () => {
    const host = browser()
    const { wrapper, start } = await mountNote()
    await start()
    vi.spyOn(performance, 'now').mockReturnValue(61_000)
    vi.advanceTimersByTime(60_000)
    host.encoders[0]!.flush(audio)
    await nextTick()
    expect(host.track.stop).toHaveBeenCalledOnce()
    expect(wrapper.get('[role="alert"]').text()).toContain('超过时长限制')
    expect(wrapper.find('[aria-label="确认发送"]').exists()).toBe(false)
    expect(wrapper.emitted('send')).toBeUndefined()
  })

  it('stops at the limit and rejects a discarded take’s queued confirmation during a new review', async () => {
    const host = browser()
    const { wrapper, button, start } = await mountNote()
    await start()
    vi.advanceTimersByTime(60_000)
    expect(host.encoders[0]!.stop).toHaveBeenCalledOnce()
    host.encoders[0]!.flush(audio)
    await nextTick()
    const seconds = Number.parseFloat(wrapper.get('[role="timer"]').text())
    expect(seconds).toBeGreaterThan(59)
    expect(seconds).toBeLessThanOrEqual(60)
    const old = wrapper.findAllComponents(VButton).find(item => item.text() === '确认发送')!
    const queued = old.vm.$.vnode.props!.onClick as () => void
    await button('丢弃录音').trigger('click')
    await start()
    vi.advanceTimersByTime(750)
    await button('结束录音').trigger('click')
    host.encoders[1]!.flush(audio)
    await nextTick()
    queued()
    expect(wrapper.emitted('send')).toBeUndefined()
    await button('确认发送').trigger('click')
    expect(wrapper.emitted('send')).toEqual([[{ blob: audio, duration: 750, note: '' }]])
  })

  it('only shows a local demo receipt after confirmation', async () => {
    const host = browser()
    const demo = mount(AgentVoiceDemo)
    await nextTick()
    await demo.get('button[aria-label="开始录音"]').trigger('click')
    await nextTick()
    vi.advanceTimersByTime(2000)
    await demo.get('button[aria-label="结束录音"]').trigger('click')
    host.encoders[0]!.flush(audio)
    await nextTick()
    expect(demo.find('[data-voice="receipt"]').exists()).toBe(false)
    await demo.get('button[aria-label="确认发送"]').trigger('click')
    expect(demo.get('[data-voice="receipt"]').text()).toContain(`2 秒，${audio.size} 字节`)
  })
})

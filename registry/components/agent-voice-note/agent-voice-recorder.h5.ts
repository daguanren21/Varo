import type { VoiceObserver } from './agent-voice-note.types'
import { voiceDenied, voiceEmpty, voiceFailed, voiceLimit, voiceRms } from './agent-voice-note.types'

export interface VoiceRecording {
  readonly blob: Blob
  readonly duration: number
}

export const voiceUnavailable = '当前环境不支持录音。请在支持录音的浏览器中通过 HTTPS 或 localhost 打开。'

export function voiceAvailable() {
  return typeof window !== 'undefined' && window.isSecureContext
    && typeof navigator.mediaDevices?.getUserMedia === 'function'
    && typeof MediaRecorder === 'function' && typeof AudioContext === 'function'
}

const sampleInterval = 125

export function createVoiceRecorder(observer: VoiceObserver) {
  let sink: VoiceObserver | undefined = observer
  let context: AudioContext | undefined
  let stream: MediaStream | undefined
  let recorder: MediaRecorder | undefined
  let interval: ReturnType<typeof setInterval> | undefined
  let deadline: ReturnType<typeof setTimeout> | undefined
  let startedAt = 0
  let duration: number | undefined
  const chunks: Blob[] = []

  function releaseInput() {
    clearInterval(interval)
    clearTimeout(deadline)
    if (stream) {
      for (const track of stream.getTracks()) {
        track.onended = null
        track.stop()
      }
      stream = undefined
    }
    if (context) {
      if (context.state !== 'closed') { void context.close() }
      context = undefined
    }
  }

  function cancel() {
    sink = undefined
    const media = recorder
    recorder = undefined
    if (media) { media.ondataavailable = media.onstop = media.onerror = null }
    releaseInput()
    chunks.length = 0
    if (media && duration == null && media.state !== 'inactive') { media.stop() }
  }

  function fail(message: string) {
    const current = sink
    cancel()
    current?.failed(message)
  }

  function stop() {
    if (!sink || !recorder || duration != null) { return }
    const elapsed = performance.now() - startedAt
    if (elapsed > voiceLimit) {
      fail('录音超过时长限制，已丢弃，请重新录音。')
      return
    }
    duration = Math.round(elapsed)
    sink.stopping()
    try {
      recorder.stop()
      // Release the microphone now, not when the encoder eventually flushes.
      releaseInput()
    }
    catch { fail(voiceFailed) }
  }

  async function start() {
    if (!voiceAvailable()) { fail(voiceUnavailable); return }
    try {
      context = new AudioContext()
      if (context.state === 'suspended') { await context.resume() }
      if (!sink) { return }
      const input = await navigator.mediaDevices.getUserMedia({ audio: true })
      // An outstanding permission prompt cannot be dismissed programmatically.
      if (!sink) {
        for (const track of input.getTracks()) { track.stop() }
        return
      }
      stream = input
      for (const track of input.getTracks()) { track.onended = () => fail(voiceFailed) }
      const analyser = context.createAnalyser()
      analyser.fftSize = 1024
      const samples = new Float32Array(analyser.fftSize)
      context.createMediaStreamSource(input).connect(analyser)
      const media = new MediaRecorder(input)
      recorder = media
      media.onerror = () => fail(voiceFailed)
      media.ondataavailable = ({ data }) => {
        if (sink && data.size) { chunks.push(data) }
      }
      media.onstop = () => {
        if (!sink) { return }
        if (duration == null) { fail(voiceFailed); return }
        if (duration <= 0 || !chunks.length) { fail(voiceEmpty); return }
        const blob = chunks.length === 1 ? chunks[0]! : new Blob(chunks, { type: media.mimeType })
        const current = sink
        cancel()
        current.review({ blob, duration })
      }
      startedAt = performance.now()
      media.start()
      // Leave one metering tick for normal scheduling jitter. A blocked event loop can still overrun.
      deadline = setTimeout(stop, voiceLimit - sampleInterval)
      interval = setInterval(() => {
        if (!sink || duration != null) { return }
        analyser.getFloatTimeDomainData(samples)
        sink.volume(voiceRms(samples, 1))
        sink.elapsed(Math.min(voiceLimit, performance.now() - startedAt))
      }, sampleInterval)
      sink.started()
    }
    catch (error) {
      fail(error instanceof DOMException && (error.name === 'NotAllowedError' || error.name === 'SecurityError') ? voiceDenied : voiceFailed)
    }
  }

  return { start, stop, cancel }
}

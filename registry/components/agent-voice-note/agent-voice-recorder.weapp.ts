import type { VoiceObserver } from './agent-voice-note.types'
import { voiceDenied, voiceEmpty, voiceFailed, voiceLimit, voiceRms } from './agent-voice-note.types'

export interface VoiceRecording {
  readonly tempFilePath: string
  readonly duration: number
}

// Only the WeChat APIs used here; consuming the source needs no extra types package.
interface RecorderManager {
  start: (options: { format: 'PCM', duration: number, frameSize: number, sampleRate: 16000, numberOfChannels: 1 }) => void
  stop: () => void
  onStart: (callback: () => void) => void
  onStop: (callback: (result: VoiceRecording & { fileSize: number }) => void) => void
  onFrameRecorded: (callback: (result: { frameBuffer: ArrayBuffer }) => void) => void
  onError: (callback: (error: { errMsg: string }) => void) => void
  onInterruptionBegin: (callback: () => void) => void
}
declare const wx: { getRecorderManager?: () => RecorderManager } | undefined

export const voiceUnavailable = '当前环境不支持录音。请在支持录音和 PCM 分帧的微信小程序中打开。'

export function voiceAvailable() {
  return typeof wx !== 'undefined' && typeof wx?.getRecorderManager === 'function'
}

const clockInterval = 250

interface Take {
  phase: 'starting' | 'recording' | 'stopping'
  startedAt: number
  stoppedAt?: number
  sink?: VoiceObserver
  timer?: ReturnType<typeof setInterval>
  drainTimer?: ReturnType<typeof setTimeout>
}
interface Owner {
  manager: RecorderManager
  take?: Take
  lastFile?: string
  interruptedStart?: boolean
}

// The singleton has no off* methods or event IDs. Attach listeners once and
// do not hand it to another take until the previous terminal event arrives.
const owners = new WeakMap<RecorderManager, Owner>()

function release(owner: Owner) {
  const take = owner.take
  if (!take) { return }
  clearInterval(take.timer)
  clearTimeout(take.drainTimer)
  owner.take = undefined
  const sink = take.sink
  take.sink = undefined
  return sink
}

function awaitTerminal(owner: Owner, take: Take) {
  take.drainTimer ??= setTimeout(() => {
    if (owner.take !== take) { return }
    owner.interruptedStart = take.phase === 'starting'
    release(owner)?.failed(voiceFailed)
  }, 5000)
}

function stopRecording(owner: Owner) {
  const take = owner.take
  if (take?.phase !== 'recording') { return }
  take.phase = 'stopping'
  take.stoppedAt = Date.now()
  clearInterval(take.timer)
  take.sink?.stopping()
  awaitTerminal(owner, take)
  try { owner.manager.stop() }
  catch { release(owner)?.failed(voiceFailed) }
}

function bindRecorder(manager: RecorderManager) {
  const existing = owners.get(manager)
  if (existing) { return existing }
  const owner: Owner = { manager }
  manager.onStart(() => {
    const take = owner.take
    if (!take && owner.interruptedStart) {
      owner.interruptedStart = false
      manager.stop()
      return
    }
    if (take?.phase !== 'starting') { return }
    owner.interruptedStart = false
    take.phase = 'recording'
    take.startedAt = Date.now()
    // A cancelled permission request may still result in a real microphone start.
    if (!take.sink) { stopRecording(owner); return }
    take.timer = setInterval(() => {
      if (take.phase !== 'recording') { return }
      const elapsed = Date.now() - take.startedAt
      if (elapsed >= voiceLimit) { stopRecording(owner) }
      else { take.sink?.elapsed(Math.max(0, elapsed)) }
    }, clockInterval)
    take.sink.started()
  })
  manager.onFrameRecorded(({ frameBuffer }) => {
    const take = owner.take
    if (take?.phase !== 'recording' || !take.sink || frameBuffer.byteLength < 2) { return }
    const samples = new Int16Array(frameBuffer, 0, Math.floor(frameBuffer.byteLength / 2))
    take.sink.volume(voiceRms(samples, 32768))
  })
  manager.onStop(({ tempFilePath, duration, fileSize }) => {
    const take = owner.take
    if (!take || take.phase === 'starting') { return }
    // The native encoder can keep recording between stop() and onStop. Bound
    // that flush window, rather than treating the button tap as the file end.
    const now = Date.now()
    const elapsed = (take.stoppedAt ?? now) - take.startedAt
    const earliest = Math.min(voiceLimit, elapsed) - clockInterval
    const latest = Math.min(now - take.startedAt, elapsed + 1000) + clockInterval
    const outsideWindow = duration > 0 && (duration < earliest || duration > latest)
    if (tempFilePath && (tempFilePath === owner.lastFile || (take.sink && outsideWindow))) { return }
    if (tempFilePath) { owner.lastFile = tempFilePath }
    const sink = release(owner)
    if (!sink) { return }
    if (!tempFilePath || !(fileSize > 0) || !Number.isFinite(duration) || duration <= 0) { sink.failed(voiceEmpty); return }
    if (duration > voiceLimit || (take.phase === 'recording' && elapsed + clockInterval < voiceLimit)) {
      sink.failed(voiceFailed)
      return
    }
    sink.review({ tempFilePath, duration })
  })
  manager.onError(({ errMsg }) => {
    release(owner)?.failed(/auth|permission|denied|deny|权限/i.test(errMsg) ? voiceDenied : voiceFailed)
  })
  manager.onInterruptionBegin(() => {
    const take = owner.take
    if (!take?.sink) { return }
    const sink = take.sink
    take.sink = undefined
    // Keep a cancelled start bound until its late grant is stopped, but an
    // interrupted host may never deliver a start, stop or error callback.
    if (take.phase === 'starting') { awaitTerminal(owner, take) }
    else { stopRecording(owner) }
    sink.failed('录音被系统中断，请稍后重新录音。')
  })
  owners.set(manager, owner)
  return owner
}

export function createVoiceRecorder(observer: VoiceObserver) {
  let owner: Owner | undefined
  const take: Take = { phase: 'starting', startedAt: 0, sink: observer }

  function start() {
    try {
      if (typeof wx === 'undefined' || typeof wx?.getRecorderManager !== 'function') { observer.failed(voiceUnavailable); return }
      const manager = wx.getRecorderManager()
      if (!manager || typeof manager.start !== 'function' || typeof manager.stop !== 'function'
        || typeof manager.onStart !== 'function' || typeof manager.onFrameRecorded !== 'function'
        || typeof manager.onStop !== 'function' || typeof manager.onError !== 'function'
        || typeof manager.onInterruptionBegin !== 'function') {
        observer.failed(voiceUnavailable)
        return
      }
      owner = bindRecorder(manager)
    }
    catch { observer.failed(voiceUnavailable); return }
    if (owner.take) { observer.failed('录音设备正在使用中，请稍后再试。'); return }
    owner.take = take
    try {
      owner.manager.start({ format: 'PCM', sampleRate: 16000, numberOfChannels: 1, frameSize: 4, duration: voiceLimit })
    }
    catch { release(owner)?.failed(voiceFailed) }
  }

  function stop() {
    if (owner?.take === take) { stopRecording(owner) }
  }

  function cancel() {
    take.sink = undefined
    stop()
  }

  return { start, stop, cancel }
}

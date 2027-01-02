import type { VoiceRecording } from './agent-voice-recorder'

/** The installed target supplies the audio handle. Duration is in milliseconds. */
export type AgentVoiceNotePayload = VoiceRecording & { readonly note: string }

export interface VoiceRecorder {
  start: () => void | Promise<void>
  stop: () => void
  cancel: () => void
}

export interface VoiceObserver {
  started: () => void
  elapsed: (duration: number) => void
  volume: (level: number) => void
  stopping: () => void
  review: (recording: VoiceRecording) => void
  failed: (message: string) => void
}

export const voiceLimit = 60_000
export const voiceDenied = '麦克风权限被拒绝，请在设置中允许录音后重试。'
export const voiceFailed = '录音失败，请检查麦克风后重试。'
export const voiceEmpty = '未录到声音数据，请重新录音。'
export const voiceStatus = {
  idle: '准备录音',
  starting: '正在请求麦克风权限',
  recording: '录音中',
  stopping: '正在结束录音',
  review: '录音完成，待确认',
}

export function voiceClock(duration: number) {
  const seconds = Math.floor(duration / 1000)
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}

export function voiceRms(samples: Int16Array | Float32Array, scale: number) {
  let sum = 0
  for (const sample of samples) { sum += sample * sample }
  return samples.length ? Math.sqrt(sum / samples.length) / scale : 0
}

export const quietWave = Array.from({ length: 24 }, (_, id) => ({ id, style: 'height:4%' }))

/** Keep a short history of measured levels. Square-root scaling makes quiet speech visible. */
export function appendVoiceLevel(wave: typeof quietWave, level: number) {
  const height = Math.max(4, Math.round(100 * Math.sqrt(Math.min(1, level))))
  const next = wave.slice(1)
  next.push({ id: wave[0]!.id, style: `height:${height}%` })
  return next
}

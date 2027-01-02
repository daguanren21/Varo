<script setup lang="ts">
import type { AgentVoiceNotePayload, VoiceRecorder } from './agent-voice-note.types'
import type { VoiceRecording } from './agent-voice-recorder'
import { computed, onActivated, onBeforeUnmount, onDeactivated, shallowRef, watch } from 'wevu'
import AgentVoiceControls from './agent-voice-controls.vue'
import { appendVoiceLevel, quietWave, voiceClock, voiceLimit, voiceStatus } from './agent-voice-note.types'
import { createVoiceRecorder, voiceAvailable, voiceUnavailable } from './agent-voice-recorder'

defineOptions({ properties: { enabled: { type: Boolean, value: false } } })
const props = withDefaults(defineProps<{ enabled?: boolean }>(), { enabled: false })
const emit = defineEmits<{ send: [payload: AgentVoiceNotePayload] }>()
const supported = voiceAvailable()
const phase = shallowRef<keyof typeof voiceStatus>('idle')
const error = shallowRef('')
const elapsed = shallowRef(0)
const wave = shallowRef(quietWave)
const takes = shallowRef([{ id: 1 }])
const status = computed(() => !supported ? voiceUnavailable : !props.enabled ? '应用尚未开启录音。' : voiceStatus[phase.value])
const timer = computed(() => phase.value === 'review' ? `${elapsed.value / 1000} 秒` : `${voiceClock(elapsed.value)} / ${voiceClock(voiceLimit)}`)
const startDisabled = computed(() => !supported || !props.enabled)
let recorder: VoiceRecorder | undefined
let recording: VoiceRecording | undefined
let visible = true

function reset() {
  recorder?.cancel()
  recorder = undefined
  recording = undefined
  elapsed.value = 0
  wave.value = quietWave
  error.value = ''
  phase.value = 'idle'
  takes.value = [{ id: takes.value[0]!.id + 1 }]
}

function eligible(id: number) {
  return visible && props.enabled && supported && takes.value[0]!.id === id
}

function start(id: number) {
  if (!eligible(id) || phase.value !== 'idle') { return }
  error.value = ''
  phase.value = 'starting'
  recorder = createVoiceRecorder({
    started() { phase.value = 'recording' },
    elapsed(value) { elapsed.value = value },
    volume(level) { wave.value = appendVoiceLevel(wave.value, level) },
    stopping() { phase.value = 'stopping' },
    review(clip) {
      recorder = undefined
      recording = clip
      elapsed.value = clip.duration
      phase.value = 'review'
    },
    failed(message) {
      recorder = undefined
      reset()
      error.value = message
    },
  })
  void recorder.start()
}

function stop(id: number) {
  if (eligible(id) && phase.value === 'recording') { recorder?.stop() }
}
function discard(id: number) {
  if (eligible(id) && phase.value !== 'idle') { reset() }
}
function send({ id, note }: { id: number, note: string }) {
  if (!eligible(id) || !recording) { return }
  const payload = { ...recording, note }
  reset()
  emit('send', payload)
}

function hide() {
  visible = false
  reset()
}
watch(() => props.enabled, (enabled) => {
  if (!enabled) { reset() }
}, { flush: 'sync' })
onActivated(() => { visible = true })
onDeactivated(hide)
onBeforeUnmount(hide)
</script>

<template>
  <view class="agent-voice-note grid min-w-0 grid-cols-1 gap-4 rounded-2xl border border-solid border-[var(--varo-agent-border)] bg-[var(--varo-agent-surface)] p-4 text-sm text-[var(--varo-agent-foreground)]" aria-label="语音便签" :data-phase="phase">
    <view class="flex flex-wrap items-center justify-between gap-2">
      <text role="status" class="font-semibold leading-6">
        {{ status }}
      </text>
      <text v-if="supported && enabled" class="tabular-nums text-[var(--varo-agent-text)]" role="timer">
        {{ timer }}
      </text>
    </view>
    <text v-if="error" role="alert" class="leading-6 text-[var(--varo-ui-danger-text)]">
      {{ error }}
    </text>
    <view v-if="phase !== 'idle'" aria-hidden="true" class="agent-voice-note__wave flex h-16 items-center gap-1 rounded-xl bg-[var(--varo-agent-primary-soft)] px-3">
      <view v-for="bar in wave" :key="bar.id" :style="bar.style" class="max-h-12 min-w-0 flex-1 rounded-full bg-[var(--varo-agent-primary)]" />
    </view>
    <AgentVoiceControls
      v-for="take in takes" :key="take.id"
      :take-id="take.id" :phase="phase" :start-disabled="startDisabled"
      @start="start" @stop="stop" @confirm="send" @discard="discard"
    />
  </view>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>

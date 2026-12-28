<script setup lang="ts">
import type { AgentVoiceNotePayload, VoiceRecorder } from './agent-voice-note.types'
import type { VoiceRecording } from './agent-voice-recorder'
import { computed, onActivated, onBeforeUnmount, onDeactivated, onMounted, shallowRef, watch } from 'vue'
import { VButton } from '../ui/button'
import { VTextarea } from '../ui/textarea'
import { appendVoiceLevel, quietWave, voiceClock, voiceLimit, voiceStatus } from './agent-voice-note.types'
import { createVoiceRecorder, voiceAvailable, voiceUnavailable } from './agent-voice-recorder'

const props = withDefaults(defineProps<{ enabled?: boolean }>(), { enabled: false })
const emit = defineEmits<{ send: [payload: AgentVoiceNotePayload] }>()
const supported = shallowRef(false)
const phase = shallowRef<keyof typeof voiceStatus>('idle')
const error = shallowRef('')
const elapsed = shallowRef(0)
const wave = shallowRef(quietWave)
const note = shallowRef('')
// Bind queued UI events to the take that produced the controls.
const takes = shallowRef([{ id: 1 }])
const status = computed(() => !supported.value ? voiceUnavailable : !props.enabled ? '应用尚未开启录音。' : voiceStatus[phase.value])
const timer = computed(() => phase.value === 'review' ? `${elapsed.value / 1000} 秒` : `${voiceClock(elapsed.value)} / ${voiceClock(voiceLimit)}`)
let recorder: VoiceRecorder | undefined
let recording: VoiceRecording | undefined
let visible = false

function reset() {
  recorder?.cancel()
  recorder = undefined
  recording = undefined
  note.value = ''
  elapsed.value = 0
  wave.value = quietWave
  error.value = ''
  phase.value = 'idle'
  takes.value = [{ id: takes.value[0]!.id + 1 }]
}

function eligible(id: number) {
  return visible && !document.hidden && props.enabled && supported.value && takes.value[0]!.id === id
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
function edit(id: number, value: string) {
  if (eligible(id) && recording) { note.value = value }
}
function send(id: number) {
  if (!eligible(id) || !recording) { return }
  const payload = { ...recording, note: note.value }
  reset()
  emit('send', payload)
}

function hide() {
  visible = false
  reset()
}
function show() { visible = true }
function visibilityChanged() {
  if (document.hidden) { reset() }
}
watch(() => props.enabled, (enabled) => {
  if (!enabled) { reset() }
}, { flush: 'sync' })
onMounted(() => {
  supported.value = voiceAvailable()
  show()
  document.addEventListener('visibilitychange', visibilityChanged)
  window.addEventListener('pagehide', hide)
  window.addEventListener('pageshow', show)
})
onDeactivated(hide)
onActivated(show)
onBeforeUnmount(() => {
  hide()
  document.removeEventListener('visibilitychange', visibilityChanged)
  window.removeEventListener('pagehide', hide)
  window.removeEventListener('pageshow', show)
})
</script>

<template>
  <section class="agent-voice-note grid min-w-0 grid-cols-1 gap-4 rounded-2xl border border-solid border-[var(--varo-agent-border)] bg-[var(--varo-agent-surface)] p-4 text-sm text-[var(--varo-agent-foreground)]" aria-label="语音便签" :data-phase="phase">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <span role="status" class="font-semibold leading-6">{{ status }}</span>
      <span v-if="supported && enabled" class="tabular-nums text-[var(--varo-agent-text)]" role="timer">{{ timer }}</span>
    </div>
    <p v-if="error" role="alert" class="m-0 leading-6 text-[var(--varo-ui-danger-text)]">
      {{ error }}
    </p>
    <div v-if="phase !== 'idle'" aria-hidden="true" class="agent-voice-note__wave flex h-16 items-center gap-1 rounded-xl bg-[var(--varo-agent-primary-soft)] px-3">
      <span v-for="bar in wave" :key="bar.id" :style="bar.style" class="max-h-12 min-w-0 flex-1 rounded-full bg-[var(--varo-agent-primary)]" />
    </div>
    <template v-for="take in takes" :key="take.id">
      <VButton v-if="phase === 'idle'" block size="lg" :disabled="!supported || !enabled" aria-label="开始录音" @click="start(take.id)">
        开始录音
      </VButton>
      <template v-else-if="phase === 'review'">
        <div class="grid min-w-0 grid-cols-1 gap-2">
          <span class="text-[var(--varo-agent-text)]">附加说明（选填）</span>
          <VTextarea :value="note" :rows="2" aria-label="附加说明（选填）" placeholder="写下这段录音的要点" @update:value="edit(take.id, $event)" />
        </div>
        <div class="grid grid-cols-2 gap-2">
          <VButton block variant="outline" size="lg" aria-label="丢弃录音" @click="discard(take.id)">
            丢弃录音
          </VButton>
          <VButton block size="lg" aria-label="确认发送" @click="send(take.id)">
            确认发送
          </VButton>
        </div>
      </template>
      <div v-else class="grid grid-cols-2 gap-2">
        <VButton block variant="outline" size="lg" aria-label="取消录音" @click="discard(take.id)">
          取消录音
        </VButton>
        <VButton block size="lg" :disabled="phase !== 'recording'" aria-label="结束录音" @click="stop(take.id)">
          结束录音
        </VButton>
      </div>
    </template>
  </section>
</template>

<style>
/* Registry styles: generated from the dependency closure. */
@import '../../styles/varo.css';
@import '../../styles/varo-button.css';
@import '../../styles/varo-icon.css';
@import '../../styles/varo-input.css';
@import '../../styles/varo-agent.css';
</style>

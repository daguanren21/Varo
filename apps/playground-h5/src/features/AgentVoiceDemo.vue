<script setup lang="ts">
import type { AgentVoiceNotePayload } from '../components/agent-ui/agent-voice-note.types'
import { shallowRef } from 'vue'
import AgentVoiceNote from '../components/agent-ui/AgentVoiceNote.vue'

const receipt = shallowRef<{ duration: number, bytes: number, note: string }>()

function receive({ blob, duration, note }: AgentVoiceNotePayload) {
  receipt.value = { duration, bytes: blob.size, note }
}
</script>

<template>
  <main class="mx-auto box-border grid min-h-screen w-full max-w-2xl min-w-0 content-start gap-5 bg-[var(--varo-ui-bg)] px-4 pt-5 pb-[calc(env(safe-area-inset-bottom)+32px)] text-[var(--varo-ui-text)]" aria-label="本地语音便签">
    <header class="grid min-w-0 gap-2">
      <h1 class="m-0 text-2xl font-semibold">
        语音便签
      </h1>
      <p class="m-0 text-sm leading-6 text-[var(--varo-ui-text-regular)]">
        每段最长 60 秒，录完可补充文字。确认后只发送到本页，不上传、不转写。
      </p>
    </header>
    <AgentVoiceNote :enabled="true" @send="receive" />
    <section v-if="receipt" class="grid min-w-0 gap-2 rounded-xl bg-[var(--varo-agent-success-soft)] p-4 text-sm" role="status" data-voice="receipt">
      <strong>已发送到本页</strong>
      <span class="tabular-nums">{{ receipt.duration / 1000 }} 秒，{{ receipt.bytes }} 字节</span>
      <p v-if="receipt.note" class="m-0 whitespace-pre-wrap break-all leading-6">
        {{ receipt.note }}
      </p>
    </section>
  </main>
</template>

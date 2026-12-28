<script setup lang="ts">
import type { AgentVoiceNotePayload } from '../../components/agent-ui/agent-voice-note.types'
import { shallowRef } from 'wevu'
import AgentVoiceNote from '../../components/agent-ui/AgentVoiceNote.vue'

const receipt = shallowRef<{ duration: number, file: string, note: string } | null>(null)

function receive({ tempFilePath, duration, note }: AgentVoiceNotePayload) {
  receipt.value = { duration, file: tempFilePath.slice(tempFilePath.lastIndexOf('/') + 1), note }
}
</script>

<template>
  <view class="mx-auto box-border grid min-h-screen w-full max-w-2xl min-w-0 content-start gap-5 bg-[var(--varo-ui-bg)] px-4 pt-5 pb-[calc(env(safe-area-inset-bottom)+32px)] text-[var(--varo-ui-text)]" aria-label="本地语音便签">
    <view class="grid min-w-0 gap-2">
      <text class="m-0 text-2xl font-semibold">
        语音便签
      </text>
      <text class="m-0 text-sm leading-6 text-[var(--varo-ui-text-regular)]">
        每段最长 60 秒，录完可补充文字。确认后只发送到本页，不上传、不转写。
      </text>
    </view>
    <AgentVoiceNote :enabled="true" @send="receive" />
    <view v-if="receipt" class="grid min-w-0 gap-2 rounded-xl bg-[var(--varo-agent-success-soft)] p-4 text-sm" role="status" data-voice="receipt">
      <text class="font-semibold">
        已发送到本页
      </text>
      <text class="break-all tabular-nums">
        {{ receipt.duration / 1000 }} 秒，临时文件 {{ receipt.file }}
      </text>
      <text v-if="receipt.note" class="whitespace-pre-wrap break-all leading-6">
        {{ receipt.note }}
      </text>
    </view>
  </view>
</template>

<json lang="jsonc">
{ "$schema": "https://vite.icebreaker.top/page.json", "navigationBarTitleText": "语音便签", "usingComponents": {} }
</json>

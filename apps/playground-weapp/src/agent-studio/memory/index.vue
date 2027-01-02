<script setup lang="ts">
import type { AgentMemoryEntry, AgentMemoryIntent } from '../../components/agent-ui/agent-memory-panel.types'
import { shallowRef } from 'wevu'
import AgentMemoryPanel from '../../components/agent-ui/AgentMemoryPanel.vue'

const entries = shallowRef<AgentMemoryEntry[]>([
  { id: 'style', revision: 'v1', title: '回答风格', text: '先给出结论，再分点说明理由。', paused: false },
  { id: 'date', revision: 'v1', title: '日期格式', text: '日期按年、月、日的顺序展示。', paused: true },
])
const feedback = shallowRef('')
let revision = 1

function apply(intent: AgentMemoryIntent) {
  const entry = entries.value.find(item => item.id === intent.id && item.revision === intent.revision)
  if (!entry || entry.readonly || entry.saving) { return }
  if (intent.kind === 'delete') {
    entries.value = entries.value.filter(item => item !== entry)
    feedback.value = `已删除「${entry.title}」`
    return
  }
  const next = { ...entry, revision: `v${++revision}` }
  if (intent.kind === 'edit') { next.text = intent.text }
  else { next.paused = intent.kind === 'pause' }
  entries.value = entries.value.map(item => item === entry ? next : item)
  const result = intent.kind === 'edit' ? '已保存' : next.paused ? '已暂停' : '已恢复'
  feedback.value = `${result}「${entry.title}」`
}
</script>

<template>
  <view class="mx-auto box-border grid min-h-screen w-full max-w-2xl min-w-0 grid-cols-1 content-start gap-4 bg-[var(--varo-ui-bg)] px-4 pt-5 pb-[calc(env(safe-area-inset-bottom)+32px)] text-[var(--varo-ui-text)]">
    <view class="grid min-w-0 gap-2">
      <view class="flex flex-wrap items-center justify-between gap-2">
        <text class="text-2xl font-semibold">
          长期记忆
        </text>
        <text class="text-xs text-[var(--varo-ui-text-regular)]">
          仅本页生效 · 不会上传
        </text>
      </view>
      <text class="text-sm leading-6 text-[var(--varo-ui-text-regular)]">
        暂停使用某条偏好会保留内容，之后可以恢复。
      </text>
      <text v-if="feedback" class="text-sm font-semibold text-[var(--varo-ui-primary-text)]" role="status">
        {{ feedback }}
      </text>
    </view>
    <AgentMemoryPanel :entries="entries" @intent="apply" />
  </view>
</template>

<json lang="jsonc">
{ "$schema": "https://vite.icebreaker.top/page.json", "navigationBarTitleText": "Agent Memory", "usingComponents": {} }
</json>

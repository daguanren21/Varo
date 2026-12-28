<script setup lang="ts">
import type { ChatClientSnapshot } from '@tanstack/ai-client'
import { computed, onUnload, onUnmounted, shallowRef } from 'wevu'
import { createWritingClient, writingCommands, writingContext, writingControls, writingNotes } from '../../../../fixtures/agent-console'
import { agentQueueItems } from '../../components/agent-ui/agent-run-controls.types'
import AgentContextMeter from '../../components/agent-ui/AgentContextMeter.vue'
import AgentEventRenderer from '../../components/agent-ui/AgentEventRenderer.vue'
import AgentMessageQueue from '../../components/agent-ui/AgentMessageQueue.vue'
import AgentRunControls from '../../components/agent-ui/AgentRunControls.vue'
import AgentSlashCommands from '../../components/agent-ui/AgentSlashCommands.vue'
import { agentCanResolveApproval, agentSnapshotProjection } from '../../components/agent-ui/presentation'
import VButton from '../../components/ui/v-button.vue'

const draft = shallowRef('')
const compacted = shallowRef(false)
const notes = computed(() => compacted.value ? writingNotes[0]! : writingNotes.join(''))
const segments = computed(() => writingContext(notes.value, draft.value))
const { client, send, stop, retry, cancel, decide, retryInterrupts, cancelInterrupts } = createWritingClient(() => notes.value, { agentCanResolveApproval, agentSnapshotProjection })
const snapshot = shallowRef<ChatClientSnapshot>(client.getSnapshot())
const unsubscribe = client.subscribeSnapshot(() => { snapshot.value = client.getSnapshot() })
const controls = computed(() => writingControls(snapshot.value))
const canSend = computed(() => controls.value.running && Boolean(draft.value.trim()) && !draft.value.trimStart().startsWith('/'))
const queue = computed(() => snapshot.value.queue)
const items = computed(() => agentQueueItems(queue.value))
const shortcuts = computed(() => !controls.value.pending && !draft.value)
let disposed = false

function submit(text: string, mode?: 'queue' | 'interrupt') {
  if (!disposed && text.trim() === draft.value.trim() && send(text, mode)) { draft.value = '' }
}
function dispose() {
  if (disposed) { return }
  disposed = true
  unsubscribe()
  client.stop()
  client.detach()
  client.dispose()
}
onUnload(dispose)
onUnmounted(dispose)
</script>

<template>
  <view class="mx-auto box-border grid min-h-screen w-full max-w-2xl min-w-0 content-start gap-5 bg-[var(--varo-ui-bg)] px-4 pt-5 pb-[calc(env(safe-area-inset-bottom)+32px)] text-[var(--varo-ui-text)]" aria-label="本地写作工作台">
    <view class="grid min-w-0 gap-2">
      <view class="flex items-center justify-between gap-3">
        <text class="m-0 text-2xl font-semibold">
          写作工作台
        </text>
        <text class="text-sm text-[var(--varo-ui-text-regular)]" role="status" data-console="status">
          {{ controls.status }}
        </text>
      </view>
      <text class="m-0 text-sm leading-6 text-[var(--varo-ui-text-regular)]">
        本地演示，不连接模型。每字按 1 token 计。
      </text>
    </view>
    <view class="grid min-w-0 gap-3 rounded-2xl border border-solid border-[var(--varo-agent-border)] bg-[var(--varo-agent-surface)] p-4" aria-label="本次写作资料">
      <AgentContextMeter :segments="segments" :limit="100" :compactable="!compacted" :disabled="controls.running || controls.pending" @compact="compacted = true" />
      <text class="m-0 text-sm leading-6" data-console="notes">
        {{ notes }}
      </text>
      <VButton v-if="compacted" size="sm" variant="text" :disabled="controls.running || controls.pending" @click="compacted = false">
        恢复完整资料
      </VButton>
    </view>
    <view class="grid min-w-0 gap-3" aria-label="编写消息">
      <view v-if="shortcuts" class="flex flex-wrap gap-2">
        <VButton size="sm" variant="outline" @click="draft = '本周简报'">
          试写简报
        </VButton>
        <VButton size="sm" variant="outline" @click="draft = '/'">
          快捷命令
        </VButton>
      </view>
      <AgentSlashCommands :model-value="draft" :commands="writingCommands" :disabled="controls.pending" :submit-disabled="controls.running" @update:modelValue="draft = $event" @submit="submit" />
      <AgentRunControls :running="controls.running" :retryable="controls.retryable" :can-queue="canSend" :can-interrupt="canSend" @stop="stop" @retry="retry" @queue="submit(draft, 'queue')" @interrupt="submit(draft, 'interrupt')" />
      <AgentMessageQueue :items="items" @cancel="cancel" />
      <text v-if="controls.running" class="m-0 text-xs leading-5 text-[var(--varo-ui-text-regular)]">
        输入下一条消息可排队或中断并发送。停止生成会清空队列。
      </text>
    </view>
    <view v-if="snapshot.messages.length || snapshot.error" class="min-w-0" aria-label="最新结果" data-console="result">
      <AgentEventRenderer :snapshot="snapshot" :retryable="false" @approve="decide($event, true)" @reject="decide($event, false)" @retryInterrupts="retryInterrupts" @cancelInterrupts="cancelInterrupts" />
    </view>
  </view>
</template>

<json lang="jsonc">
{ "$schema": "https://vite.icebreaker.top/page.json", "navigationBarTitleText": "Agent Console", "usingComponents": {} }
</json>

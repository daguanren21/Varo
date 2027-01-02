<script setup lang="ts">
import type { AgentInboxTask, InboxFilter } from './agent-inbox.types'
import { useControllableState } from '@varo-ui/headless'
import { computed } from 'vue'
import { varoReactiveRuntime } from '../../lib/varo-primitives'
import { VButton } from '../ui/button'
import { VCard } from '../ui/card'
import { inboxCounts, inboxFilters, inboxRows } from './agent-inbox.types'

const props = withDefaults(defineProps<{
  tasks: readonly AgentInboxTask[]
  title?: string
  filter?: InboxFilter
  pendingIds?: readonly string[]
  disabled?: boolean
}>(), { title: '任务收件箱', disabled: false })
const emit = defineEmits<{
  'open': [id: string]
  'retry': [id: string]
  'update:filter': [filter: InboxFilter]
}>()
const filterState = useControllableState<InboxFilter>({
  runtime: varoReactiveRuntime,
  controlled: computed(() => props.filter != null),
  defaultValue: 'all',
  value: computed(() => props.filter ?? 'all'),
  onUpdate: value => emit('update:filter', value),
})
const counts = computed(() => inboxCounts(props.tasks))
const filterChoices = computed(() => inboxFilters(counts.value, filterState.current.value))
const rows = computed(() => inboxRows(props.tasks, filterState.current.value, props.disabled, props.pendingIds))

function selectFilter(id: InboxFilter) {
  if (id !== filterState.current.value) { filterState.current.value = id }
}

function request(key: string, action: 'open' | 'retry') {
  const row = rows.value.find(item => item.actionKey === key)
  if (!row || row.disabled) { return }
  if (action === 'open') { emit('open', row.id) }
  else if (row.retryable) { emit('retry', row.id) }
}
</script>

<template>
  <VCard variant="outline" :padding="false" :aria-label="title">
    <div class="grid min-w-0 grid-cols-1 gap-3 pt-3 text-sm leading-[22px] [overflow-wrap:anywhere]">
      <div class="flex min-w-0 items-center justify-between gap-2 px-3">
        <h3 class="m-0 min-w-0 text-base font-semibold">
          {{ title }}
        </h3>
        <span class="shrink-0 text-xs tabular-nums text-[var(--varo-ui-text-regular)]">{{ counts.all }} 项任务</span>
      </div>
      <div class="mx-2 flex min-w-0 gap-1 overflow-x-auto rounded-xl bg-[var(--varo-ui-surface-muted)] p-1 whitespace-nowrap tabular-nums" role="group" aria-label="任务筛选">
        <VButton
          v-for="choice in filterChoices" :key="choice.id" variant="ghost" tone="default"
          class="min-w-max grow shrink-0 focus-visible:z-10" :class="choice.className"
          :aria-label="choice.label" :aria-pressed="choice.selected" @click="selectFilter(choice.id)"
        >
          <span class="flex flex-col items-center gap-x-1 leading-[18px] min-[380px]:flex-row">
            <span>{{ choice.name }}</span>
            <span class="font-semibold">{{ choice.count }}</span>
          </span>
        </VButton>
      </div>
      <ul v-if="rows.length" class="m-0 min-w-0 list-none p-0" :aria-label="title">
        <li
          v-for="row in rows" :key="row.actionKey" class="grid min-w-0 grid-cols-1 gap-2 border-t border-[var(--varo-ui-border-lighter)] p-3"
          :data-inbox-task="row.id" :data-status="row.status"
        >
          <div class="flex min-w-0 items-start justify-between gap-2">
            <span class="min-w-0 text-base font-semibold">{{ row.title }}</span>
            <span class="shrink-0 rounded-full px-2 py-1 text-xs font-medium" :class="row.statusColor" :aria-label="row.statusAriaLabel">{{ row.statusLabel }}</span>
          </div>
          <span v-if="row.summary" class="min-w-0 whitespace-pre-wrap">{{ row.summary }}</span>
          <span v-if="row.detail" class="min-w-0 whitespace-pre-wrap text-[var(--varo-ui-text-regular)]">{{ row.detail }}</span>
          <div class="flex min-w-0 flex-wrap justify-end gap-2">
            <VButton :variant="row.openVariant" tone="default" class="!min-h-10 !px-3" :aria-label="row.openLabel" :disabled="row.disabled" @click="request(row.actionKey, 'open')">
              {{ row.openText }}
            </VButton>
            <VButton v-if="row.retryable" variant="outline" class="!min-h-10 !px-3" :aria-label="row.retryLabel" :disabled="row.disabled" @click="request(row.actionKey, 'retry')">
              重试
            </VButton>
          </div>
        </li>
      </ul>
      <p v-else class="m-0 border-t border-[var(--varo-ui-border-lighter)] p-3 text-[var(--varo-ui-text-regular)]" role="status">
        {{ tasks.length ? '当前筛选下暂无任务' : '暂无任务' }}
      </p>
    </div>
  </VCard>
</template>

<style>
/* Registry styles: generated from the dependency closure. */
@import '../../styles/varo.css';
@import '../../styles/varo-button.css';
@import '../../styles/varo-card.css';
</style>

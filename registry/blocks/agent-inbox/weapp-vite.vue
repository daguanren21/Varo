<script setup lang="ts">
import type { AgentInboxTask, InboxFilter } from './agent-inbox.types'
import { useControllableState } from '@varo-ui/headless'
import { computed } from 'wevu'
import { varoReactiveRuntime } from '../../lib/varo-primitives'
import VButton from '../ui/v-button.vue'
import VCard from '../ui/v-card.vue'
import AgentInboxActions from './agent-inbox-actions.vue'
import { inboxCounts, inboxFilters, inboxRows } from './agent-inbox.types'

defineOptions({
  properties: {
    tasks: { type: Array, value: [] },
    filter: { type: null, value: null },
    pendingIds: { type: Array, value: [] },
  },
})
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
const currentTasks = computed(() => props.tasks ?? [])
const counts = computed(() => inboxCounts(currentTasks.value))
const filterChoices = computed(() => inboxFilters(counts.value, filterState.current.value))
const rows = computed(() => inboxRows(currentTasks.value, filterState.current.value, props.disabled, props.pendingIds))
const emptyText = computed(() => currentTasks.value.length ? '当前筛选下暂无任务' : '暂无任务')

function selectFilter(id: InboxFilter) {
  if (id !== filterState.current.value) { filterState.current.value = id }
}

function request({ key, action }: { key: string, action: 'open' | 'retry' }) {
  const row = rows.value.find(item => item.actionKey === key)
  if (!row || row.disabled) { return }
  if (action === 'open') { emit('open', row.id) }
  else if (action === 'retry' && row.retryable) { emit('retry', row.id) }
}
</script>

<template>
  <VCard variant="outline" :padding="false" :aria-label="title">
    <view class="grid min-w-0 grid-cols-1 gap-3 pt-3 text-sm leading-[22px] [overflow-wrap:anywhere]">
      <view class="flex min-w-0 items-center justify-between gap-2 px-3">
        <text class="min-w-0 text-base font-semibold">
          {{ title }}
        </text>
        <text class="shrink-0 text-xs tabular-nums text-[var(--varo-ui-text-regular)]">
          {{ counts.all }} 项任务
        </text>
      </view>
      <view class="mx-2 min-w-0 rounded-xl bg-[var(--varo-ui-surface-muted)]" role="group" aria-label="任务筛选">
        <scroll-view class="block w-full min-w-0 whitespace-nowrap" scroll-x :show-scrollbar="false">
          <view class="box-border inline-flex min-w-full gap-1 p-1 align-top tabular-nums">
            <view v-for="choice in filterChoices" :key="choice.id" class="min-w-max grow shrink-0">
              <VButton
                block
                variant="ghost"
                tone="default"
                :class-name="choice.className"
                :aria-label="choice.label"
                :aria-pressed="choice.selected"
                @click="selectFilter(choice.id)"
              >
                <view class="flex flex-col items-center gap-x-1 leading-[18px] min-[380px]:flex-row">
                  <text>{{ choice.name }}</text>
                  <text class="font-semibold">
                    {{ choice.count }}
                  </text>
                </view>
              </VButton>
            </view>
          </view>
        </scroll-view>
      </view>

      <view v-if="rows.length" class="min-w-0" role="list">
        <view
          v-for="row in rows"
          :key="row.actionKey"
          class="grid min-w-0 grid-cols-1 gap-2 border-t border-[var(--varo-ui-border-lighter)] p-3"
          role="listitem"
          :data-inbox-task="row.id"
          :data-status="row.status"
        >
          <view class="flex min-w-0 items-start justify-between gap-2">
            <text class="min-w-0 text-base font-semibold">
              {{ row.title }}
            </text>
            <text class="shrink-0 rounded-full px-2 py-1 text-xs font-medium" :class="row.statusColor" :aria-label="row.statusAriaLabel">
              {{ row.statusLabel }}
            </text>
          </view>
          <text v-if="row.summary" class="min-w-0 whitespace-pre-wrap">
            {{ row.summary }}
          </text>
          <text v-if="row.detail" class="block min-w-0 whitespace-pre-wrap text-[var(--varo-ui-text-regular)]">
            {{ row.detail }}
          </text>
          <AgentInboxActions
            :action-key="row.actionKey"
            :open-text="row.openText"
            :open-variant="row.openVariant"
            :open-label="row.openLabel"
            :retry-label="row.retryLabel"
            :retryable="row.retryable"
            :disabled="row.disabled"
            @request="request"
          />
        </view>
      </view>
      <text v-else class="block border-t border-[var(--varo-ui-border-lighter)] p-3 text-[var(--varo-ui-text-regular)]" role="status">
        {{ emptyText }}
      </text>
    </view>
  </VCard>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>

<script setup lang="ts">
import type { BoardIntent, TaskBoardProps } from './task-board-actions'
import { computed, shallowRef, watch } from 'wevu'
import BoardActions from './board-actions.vue'
import { boardConfigurationError, boardIntentAllowed, boardLanes } from './task-board-actions'

defineOptions({ properties: { columns: { type: Array, value: [] }, cards: { type: Array, value: [] } } })
const props = withDefaults(defineProps<TaskBoardProps>(), { columns: () => [], cards: () => [], selectedId: '', title: 'Task board', loading: false, busy: false, disabled: false, error: '' })
const emit = defineEmits<{ intent: [intent: BoardIntent] }>()
const configurationError = computed(() => boardConfigurationError(props.columns, props.cards))
const revision = shallowRef(1)
watch([
  () => props.columns,
  () => props.cards,
  () => props.selectedId,
  () => props.loading,
  () => props.busy,
  () => props.disabled,
], () => { revision.value++ }, { deep: true, flush: 'sync' })
const lanes = computed(() => configurationError.value
  ? []
  : boardLanes(props).map(lane => ({
      ...lane,
      key: `${revision.value}:${lane.id}`,
    })))
const selected = computed(() => !configurationError.value && props.cards.find(card => card.id === props.selectedId))

function request(payload: { revision: number, intent: BoardIntent }) {
  if (payload.revision === revision.value && boardIntentAllowed(props, payload.intent)) { emit('intent', payload.intent) }
}
</script>

<template>
  <view class="grid min-w-0 gap-4 bg-[var(--varo-ui-surface)] p-4 text-sm leading-6 text-[var(--varo-ui-text)]" :aria-label="title" :aria-busy="loading || busy">
    <text class="block break-words text-xl font-semibold">
      {{ title }}
    </text><text class="block">
      1–6 columns, up to 50 cards. Explicit move buttons, not drag-and-drop.
    </text>
    <text v-if="loading" role="status">
      Loading board…
    </text><text v-if="busy" role="status">
      Board decision pending
    </text>
    <text v-if="error" role="alert" class="block break-words text-[var(--varo-ui-danger-text)]">
      {{ error }}
    </text><text v-if="configurationError" role="alert">
      {{ configurationError }}
    </text>
    <template v-else>
      <view v-for="lane in lanes" :key="lane.key" class="grid gap-3 border-t border-[var(--varo-ui-border)] pt-3" :aria-label="lane.label" :data-board-column="lane.id">
        <text class="block break-words font-semibold">
          {{ lane.label }} · {{ lane.cards.length }}
        </text>
        <view v-for="card in lane.cards" :key="card.id" class="grid min-w-0 gap-2 rounded border border-[var(--varo-ui-border)] p-3" :data-board-card="card.id">
          <text class="block break-words font-medium">
            {{ card.title }}
          </text><text v-if="card.busy" class="block" role="status">
            Card pending
          </text>
          <BoardActions :card="card" :revision="revision" @request="request" />
        </view>
        <text v-if="!lane.cards.length && !loading" class="block">
          No cards in this column
        </text>
      </view>
      <view v-if="selected" class="grid gap-1" data-board-detail="selected">
        <text class="block break-words font-semibold">
          {{ selected.title }}
        </text><text class="block break-words">
          {{ selected.detail }}
        </text>
      </view>
    </template>
  </view>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>

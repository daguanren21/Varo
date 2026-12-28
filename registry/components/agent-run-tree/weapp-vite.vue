<script setup lang="ts">
import type { AgentRunNode } from './agent-run-tree.types'
import { computed, shallowRef, watch } from 'wevu'
import AgentRunRow from './agent-run-row.vue'
import { indexRunTree, retainRunExpansion, runTreeRows, setRunExpansion } from './agent-run-tree.types'

defineOptions({ properties: {
  nodes: { type: Array, value: [] },
  selectedId: { type: null, value: null },
} })
const props = withDefaults(defineProps<{
  nodes: readonly AgentRunNode[]
  selectedId?: string
  disabled?: boolean
}>(), { disabled: false })
const emit = defineEmits<{ select: [id: string] }>()
const tree = computed(() => indexRunTree(props.nodes ?? []))
const invalid = computed(() => typeof tree.value === 'string' ? tree.value : '')
const expansion = shallowRef<ReadonlyMap<string, boolean>>(new Map())
const rows = computed(() => runTreeRows(tree.value, expansion.value, props.selectedId ?? undefined))

watch(tree, (snapshot) => {
  expansion.value = retainRunExpansion(snapshot, expansion.value)
}, { flush: 'sync' })

function toggle({ id, expanded }: { id: string, expanded: boolean }) {
  if (!props.disabled) { expansion.value = setRunExpansion(rows.value, expansion.value, id, expanded) }
}

function select(id: string) {
  if (!props.disabled && rows.value.some(row => row.id === id)) { emit('select', id) }
}
</script>

<template>
  <view class="agent-run-tree min-w-0 text-sm text-[var(--varo-agent-foreground)]" role="region" aria-label="运行树">
    <text v-if="invalid" class="text-[var(--varo-ui-danger-text)]" role="alert">
      {{ invalid }}
    </text>
    <text v-else-if="!rows.length" class="text-[var(--varo-agent-text)]" role="status">
      暂无运行记录
    </text>
    <view v-else class="grid min-w-0 grid-cols-1 gap-2" role="list">
      <AgentRunRow v-for="row in rows" :key="row.id" :row="row" :disabled="disabled" @toggle="toggle" @select="select" />
    </view>
  </view>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>

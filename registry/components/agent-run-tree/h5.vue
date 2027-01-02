<script setup lang="ts">
import type { AgentRunNode } from './agent-run-tree.types'
import { computed, shallowRef, watch } from 'vue'
import { VButton } from '../ui/button'
import { indexRunTree, retainRunExpansion, runTreeRows, setRunExpansion } from './agent-run-tree.types'

const props = defineProps<{
  nodes: readonly AgentRunNode[]
  selectedId?: string
  disabled?: boolean
}>()
const emit = defineEmits<{ select: [id: string] }>()
const tree = computed(() => indexRunTree(props.nodes))
const invalid = computed(() => typeof tree.value === 'string' ? tree.value : '')
const expansion = shallowRef<ReadonlyMap<string, boolean>>(new Map())
const rows = computed(() => runTreeRows(tree.value, expansion.value, props.selectedId))

watch(tree, (snapshot) => {
  expansion.value = retainRunExpansion(snapshot, expansion.value)
}, { flush: 'sync' })

function toggle(id: string, expanded: boolean) {
  if (!props.disabled) { expansion.value = setRunExpansion(rows.value, expansion.value, id, expanded) }
}

function select(id: string) {
  if (!props.disabled && rows.value.some(row => row.id === id)) { emit('select', id) }
}
</script>

<template>
  <section class="agent-run-tree min-w-0 text-sm text-[var(--varo-agent-foreground)]" aria-label="运行树">
    <p v-if="invalid" class="m-0 text-[var(--varo-ui-danger-text)]" role="alert">
      {{ invalid }}
    </p>
    <p v-else-if="!rows.length" class="m-0 text-[var(--varo-agent-text)]" role="status">
      暂无运行记录
    </p>
    <ol v-else class="m-0 grid min-w-0 list-none grid-cols-1 gap-2 p-0" role="list">
      <li
        v-for="row in rows" :key="row.id"
        class="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 py-2 pl-3"
        :style="row.style" :data-status="row.status" :aria-level="row.level" :aria-label="row.label"
      >
        <div class="min-w-0 grow basis-28 break-all">
          <div class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-4 text-[var(--varo-agent-text)]">
            <span>{{ row.kindLabel }}</span>
            <span role="status" class="font-semibold" :aria-label="row.statusLabel" :style="row.statusStyle">{{ row.statusText }}</span>
            <span v-if="row.duration" class="tabular-nums">{{ row.duration }}</span>
            <span v-if="row.selected" class="font-semibold text-[var(--varo-ui-primary-text)]">已选中</span>
          </div>
          <strong class="mt-1 block whitespace-pre-wrap font-semibold leading-5">{{ row.title }}</strong>
          <p v-if="row.summary" class="m-0 mt-1 whitespace-pre-wrap leading-5 text-[var(--varo-agent-text)]">
            {{ row.summary }}
          </p>
        </div>
        <div class="ml-auto flex flex-wrap items-center gap-1">
          <VButton v-if="row.toggleText" variant="ghost" size="sm" :disabled="disabled" :aria-label="row.toggleLabel" :aria-expanded="row.expanded" @click="toggle(row.id, !row.expanded)">
            {{ row.toggleText }}
          </VButton>
          <VButton variant="text" size="sm" :disabled="disabled" :aria-label="row.selectLabel" :aria-pressed="row.selected" @click="select(row.id)">
            查看
          </VButton>
        </div>
      </li>
    </ol>
  </section>
</template>

<style>
/* Registry styles: generated from the dependency closure. */
@import '../../styles/varo.css';
@import '../../styles/varo-button.css';
@import '../../styles/varo-agent.css';
</style>

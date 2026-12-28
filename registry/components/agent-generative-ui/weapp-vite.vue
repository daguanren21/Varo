<script setup lang="ts">
import type { AgentGenerativeUIIntent, AgentGenerativeUIProps } from './agent-generative-ui.types'
import { computed, onBeforeUnmount } from 'wevu'
import AgentGenerativeControl from './agent-generative-control.vue'
import { generativeUIIntent, generativeUIView } from './agent-generative-ui.types'

defineOptions({
  properties: {
    surface: { type: null, value: null },
    selected: { type: null, value: null },
    allowedActions: { type: null, value: null },
  },
})
const props = withDefaults(defineProps<AgentGenerativeUIProps>(), { disabled: false })
const emit = defineEmits<{ intent: [intent: AgentGenerativeUIIntent] }>()
let disposed = false
let generation = 0
const view = computed(() => generativeUIView(props, ++generation))
onBeforeUnmount(() => { disposed = true })

function activate(key: string) {
  if (disposed) { return }
  const intent = generativeUIIntent(view.value, key)
  if (intent) { emit('intent', intent) }
}
</script>

<template>
  <view class="agent-generative-ui grid min-w-0 grid-cols-1 gap-4 text-sm text-[var(--varo-agent-foreground)]" role="region" aria-label="生成界面">
    <template v-if="view.ready">
      <view v-for="row in view.rows" :key="row.id" class="grid min-w-0 grid-cols-1 gap-2">
        <text v-if="row.type === 'text'" class="min-w-0 break-all leading-6 text-[var(--varo-agent-text)]">
          {{ row.text }}
        </text>
        <view v-else-if="row.type === 'metric'" class="grid min-w-0 grid-cols-1 gap-1 rounded-xl bg-[var(--varo-agent-fill)] p-4">
          <text class="break-all text-[var(--varo-agent-text)]">
            {{ row.label }}
          </text>
          <text class="break-all text-2xl font-semibold tabular-nums">
            {{ row.value }}
          </text>
        </view>
        <template v-else>
          <text v-if="row.label" class="break-all font-semibold">
            {{ row.label }}
          </text>
          <view class="flex min-w-0 flex-wrap gap-2" :role="row.role" :aria-label="row.label">
            <AgentGenerativeControl v-for="control in row.controls" :key="control.key" class="min-w-0 flex-1 basis-24" :control="control" @activate="activate" />
          </view>
        </template>
      </view>
    </template>
    <text v-else-if="view.failed" class="leading-6 text-[var(--varo-ui-danger-text)]" role="alert">
      {{ view.message }}
    </text>
    <text v-else class="leading-6 text-[var(--varo-agent-text)]" role="status">
      {{ view.message }}
    </text>
  </view>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>

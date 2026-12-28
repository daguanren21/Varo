<script setup lang="ts">
import type { AgentGenerativeUIIntent, AgentGenerativeUIProps } from './agent-generative-ui.types'
import { computed, onBeforeUnmount } from 'vue'
import { VButton } from '../ui/button'
import { generativeUIIntent, generativeUIView } from './agent-generative-ui.types'

const props = defineProps<AgentGenerativeUIProps>()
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
  <section class="agent-generative-ui grid min-w-0 grid-cols-1 gap-4 text-sm text-[var(--varo-agent-foreground)]" aria-label="生成界面">
    <template v-if="view.ready">
      <template v-for="row in view.rows" :key="row.id">
        <p v-if="row.type === 'text'" class="m-0 min-w-0 break-all leading-6 text-[var(--varo-agent-text)]">
          {{ row.text }}
        </p>
        <dl v-else-if="row.type === 'metric'" class="m-0 grid min-w-0 grid-cols-1 gap-1 rounded-xl bg-[var(--varo-agent-fill)] p-4">
          <dt class="break-all text-[var(--varo-agent-text)]">
            {{ row.label }}
          </dt>
          <dd class="m-0 break-all text-2xl font-semibold tabular-nums">
            {{ row.value }}
          </dd>
        </dl>
        <div v-else class="grid min-w-0 grid-cols-1 gap-2" :role="row.role" :aria-label="row.label">
          <span v-if="row.label" class="break-all font-semibold">{{ row.label }}</span>
          <div class="flex min-w-0 flex-wrap gap-2">
            <div v-for="control in row.controls" :key="control.key" class="min-w-0 flex-1 basis-24">
              <VButton block class="!px-2" :variant="control.variant" :aria-label="control.label" :aria-pressed="control.selected" :disabled="control.disabled" @click="activate(control.key)">
                <span class="min-w-0 break-all py-2 leading-5">{{ control.label }}<span v-if="control.selected" class="whitespace-nowrap text-xs"> · 已选</span></span>
              </VButton>
            </div>
          </div>
        </div>
      </template>
    </template>
    <p v-else-if="view.failed" class="m-0 leading-6 text-[var(--varo-ui-danger-text)]" role="alert">
      {{ view.message }}
    </p>
    <p v-else class="m-0 leading-6 text-[var(--varo-agent-text)]" role="status">
      {{ view.message }}
    </p>
  </section>
</template>

<style>
/* Registry styles: generated from the dependency closure. */
@import '../../styles/varo.css';
@import '../../styles/varo-button.css';
@import '../../styles/varo-agent.css';
</style>

<script setup lang="ts">
import type { A2uiSurfaceView as WevuSurfaceView } from '@wevu/a2ui'
import type { A2uiInteraction, A2uiSurfaceView } from './presentation'
import { computed } from 'wevu'
import AgentSurfaceNode from './AgentSurfaceNode.vue'
import { toVaroNode } from './presentation'

const { surface, disabled = false } = defineProps<{ surface: A2uiSurfaceView | WevuSurfaceView, disabled?: boolean }>()
const emit = defineEmits<{ interaction: [event: A2uiInteraction] }>()
const roots = computed(() => {
  const root = surface.root
  if (!('props' in root)) { return [root] }
  const node = toVaroNode(root)
  return node ? [node] : []
})
</script>

<template>
  <view :data-a2ui-surface="surface.id">
    <AgentSurfaceNode v-for="root in roots" :key="root.id" :node="root" :disabled="disabled" @interaction="emit('interaction', $event)" />
  </view>
</template>

<json lang="jsonc">
{
  "component": true,
  "styleIsolation": "apply-shared"
}
</json>

<script setup lang="ts">
import type { PressableEvent } from '@varo-ui/headless'
import type { ClassValue } from '../../lib/cn'
import type { BrandScheme, BrandTone } from './brand.styles'
import { usePressableRoot } from '@varo-ui/headless'
import { computed, toRef } from 'wevu'
import { varoReactiveRuntime } from '../../lib/varo-primitives'
import { brandClasses } from './brand.styles'

const props = defineProps<{ className?: ClassValue, disabled?: boolean, scheme?: BrandScheme, tone?: BrandTone }>()
const emit = defineEmits<{ click: [event: unknown] }>()
const { state, events } = usePressableRoot({ runtime: varoReactiveRuntime, disabled: toRef(props, 'disabled') })
const locked = computed(() => !state.interactive.value)
const classes = computed(() => brandClasses(props.tone, props.scheme, locked.value, props.className))

function click(event: unknown) {
  if (events.click(event as PressableEvent)) { emit('click', event) }
}
</script>

<template>
  <button :class="classes" :disabled="locked" @click="click">
    <slot />
  </button>
</template>

<json lang="jsonc">
{
  "component": true,
  "styleIsolation": "apply-shared"
}
</json>

<script setup lang="ts">
import type { ClassValue } from '../../lib/cn'
import type { BrandScheme, BrandTone } from './brand.styles'
import { usePressableRoot } from '@varo-ui/headless'
import { computed, ref, toRef } from 'vue'
import { brandClasses } from './brand.styles'

const props = defineProps<{ className?: ClassValue, disabled?: boolean, scheme?: BrandScheme, tone?: BrandTone }>()
const emit = defineEmits<{ click: [event: MouseEvent] }>()
const { state, events } = usePressableRoot({ runtime: { computed, ref }, disabled: toRef(props, 'disabled') })
const locked = computed(() => !state.interactive.value)
const classes = computed(() => brandClasses(props.tone, props.scheme, locked.value, props.className))

function click(event: MouseEvent) {
  if (events.click(event)) { emit('click', event) }
}
</script>

<template>
  <button type="button" :class="classes" :disabled="locked" @click="click">
    <slot />
  </button>
</template>

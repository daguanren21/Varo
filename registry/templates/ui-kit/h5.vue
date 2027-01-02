<script setup lang="ts">
import type { ClassValue } from '../../lib/cn'
import type { BrandScheme, BrandTone } from './brand.styles'
import { usePressableRoot } from '@varo-ui/headless'
import { computed, ref, toRef } from 'vue'
import * as stylex from 'weapp-stylex'
import { cn } from '../../lib/cn'
import { brand, brandTone } from './brand.styles'

const props = defineProps<{ className?: ClassValue, disabled?: boolean, scheme?: BrandScheme, tone?: BrandTone }>()
const emit = defineEmits<{ click: [event: MouseEvent] }>()
const { state, events } = usePressableRoot({ runtime: { computed, ref }, disabled: toRef(props, 'disabled') })
const locked = computed(() => !state.interactive.value)
const sx = computed(() => stylex.attrs(brand.base, brandTone(props.tone, props.scheme), locked.value && brand.disabled))
const classes = computed(() => cn('brand-button inline-flex min-h-11 items-center justify-center px-4 font-semibold', sx.value.class, props.className))

function click(event: MouseEvent) {
  if (events.click(event)) { emit('click', event) }
}
</script>

<template>
  <button type="button" :class="classes" :style="sx.style" :disabled="locked" @click="click">
    <slot />
  </button>
</template>

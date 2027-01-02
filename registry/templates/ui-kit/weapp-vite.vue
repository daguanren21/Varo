<script setup lang="ts">
import type { PressableEvent } from '@varo-ui/headless'
import type { ClassValue } from '../../lib/cn'
import type { BrandScheme, BrandTone } from './brand.styles'
import { usePressableRoot } from '@varo-ui/headless'
import * as stylex from 'weapp-stylex'
import { computed, toRef } from 'wevu'
import { cn } from '../../lib/cn'
import { varoReactiveRuntime } from '../../lib/varo-primitives'
import { brand, brandTone } from './brand.styles'

const props = defineProps<{ className?: ClassValue, disabled?: boolean, scheme?: BrandScheme, tone?: BrandTone }>()
const emit = defineEmits<{ click: [event: unknown] }>()
const { state, events } = usePressableRoot({ runtime: varoReactiveRuntime, disabled: toRef(props, 'disabled') })
const locked = computed(() => !state.interactive.value)
const sx = computed(() => stylex.attrs(brand.base, brandTone(props.tone, props.scheme), locked.value && brand.disabled))
const classes = computed(() => cn('brand-button inline-flex min-h-11 items-center justify-center px-4 font-semibold', sx.value.class, props.className))

function click(event: unknown) {
  if (events.click(event as PressableEvent)) { emit('click', event) }
}
</script>

<template>
  <button :class="classes" :style="sx.style" :disabled="locked" @click="click">
    <slot />
  </button>
</template>

<json lang="jsonc">
{
  "component": true,
  "styleIsolation": "apply-shared"
}
</json>

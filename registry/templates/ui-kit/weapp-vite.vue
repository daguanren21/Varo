<script setup lang="ts">
import type { PressableEvent } from '@varo-ui/headless'
import type { ClassValue } from '../../lib/cn'
import type { BrandVariants } from './brand.variants'
import { usePressableRoot } from '@varo-ui/headless'
import { computed, toRef } from 'wevu'
import { varoReactiveRuntime } from '../../lib/varo-primitives'
import { brandRecipe } from './brand.variants'

const props = defineProps<{
  className?: ClassValue
  classNames?: { root?: ClassValue, label?: ClassValue }
  disabled?: boolean
  scheme?: BrandVariants['scheme']
  size?: BrandVariants['size']
  tone?: BrandVariants['tone']
  variant?: BrandVariants['variant']
}>()
const emit = defineEmits<{ click: [event: unknown] }>()
const { state, events } = usePressableRoot({ runtime: varoReactiveRuntime, disabled: toRef(props, 'disabled') })
const locked = computed(() => !state.interactive.value)
const classes = computed(() => brandRecipe(
  {
    scheme: props.scheme || undefined,
    size: props.size || undefined,
    tone: props.tone || undefined,
    variant: props.variant || undefined,
    disabled: locked.value,
  },
  props.classNames,
  props.className,
))

function click(event: unknown) {
  if (events.click(event as PressableEvent)) { emit('click', event) }
}
</script>

<template>
  <button :class="classes.root" :disabled="locked" @click="click">
    <view :class="classes.label">
      <slot />
    </view>
  </button>
</template>

<json lang="jsonc">
{
  "component": true,
  "styleIsolation": "apply-shared"
}
</json>

<script setup lang="ts">
import type { PropType } from 'vue'
import type { ClassValue } from '../../lib/cn'
import type { SlotClasses } from '../../lib/variants'
import type { BrandVariants } from './brand.variants'
import { usePressableRoot } from '@varo-ui/headless'
import { computed, ref, toRef } from 'vue'
import { brandRecipe } from './brand.variants'

const props = defineProps({
  class: [String, Array, Object] as PropType<ClassValue>,
  className: [String, Array, Object] as PropType<ClassValue>,
  classNames: Object as PropType<SlotClasses<typeof brandRecipe>>,
  disabled: Boolean,
  scheme: String as PropType<BrandVariants['scheme']>,
  size: String as PropType<BrandVariants['size']>,
  tone: String as PropType<BrandVariants['tone']>,
  variant: String as PropType<BrandVariants['variant']>,
})
const emit = defineEmits<{ click: [event: MouseEvent] }>()
const { state, events } = usePressableRoot({ runtime: { computed, ref }, disabled: toRef(props, 'disabled') })
const locked = computed(() => !state.interactive.value)
const classes = computed(() => brandRecipe(
  { scheme: props.scheme, size: props.size, tone: props.tone, variant: props.variant, disabled: locked.value },
  props.classNames,
  [props.className, props.class],
))

function click(event: MouseEvent) {
  if (events.click(event)) { emit('click', event) }
}
</script>

<template>
  <button type="button" :class="classes.root" :disabled="locked" @click="click">
    <span :class="classes.label"><slot /></span>
  </button>
</template>

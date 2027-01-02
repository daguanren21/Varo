<script setup lang="ts">
import type { ClassValue } from '../../lib/cn'
import { computed } from 'wevu'
import { badgeRecipe } from './badge.variants'

// WeChat validates union props against one native type before Wevu normalizes them.
defineOptions({
  properties: {
    content: { type: null },
  },
})

const props = withDefaults(
  defineProps<{
    className?: ClassValue
    classNames?: { root?: ClassValue, content?: ClassValue }
    content?: number | string
    dot?: boolean
    max?: number
    showZero?: boolean
    size?: 'sm' | 'md' | 'lg'
    tone?: 'default' | 'primary' | 'success' | 'warning' | 'danger'
    variant?: 'solid' | 'soft' | 'outline'
  }>(),
  {
    dot: false,
    max: 99,
    showZero: false,
    size: 'md',
    tone: 'danger',
    variant: 'solid',
  },
)

const classes = computed(() => badgeRecipe({
  dot: props.dot,
  size: props.size,
  tone: props.tone,
  variant: props.variant,
}, props.classNames, props.className))
const displayContent = computed(() => {
  if (props.dot) { return '' }
  if (typeof props.content === 'number' && props.content > props.max) { return `${props.max}+` }
  return props.content ?? ''
})
const visible = computed(() => props.dot || props.content === undefined || props.showZero || props.content !== 0)
</script>

<template>
  <text
    v-if="visible"
    :class="classes.root"
    role="status"
    :data-dot="String(dot)"
    :data-size="size"
    :data-tone="tone"
    :data-variant="variant"
  >
    <text v-if="!props.dot" :class="classes.content">
      <slot>{{ displayContent }}</slot>
    </text>
    <slot v-else>
      {{ displayContent }}
    </slot>
  </text>
</template>

<json lang="jsonc">
{
  "component": true,
  "styleIsolation": "apply-shared"
}
</json>

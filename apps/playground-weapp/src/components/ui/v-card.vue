<script setup lang="ts">
import type { PressableEvent } from '@varo-ui/headless'
import type { ClassValue } from '../../lib/cn'
import { usePressableRoot } from '@varo-ui/headless'
import { computed } from 'wevu'
import { cn } from '../../lib/cn'
import { varoReactiveRuntime } from '../../lib/varo-primitives'

const props = withDefaults(
  defineProps<{
    ariaLabel?: string
    className?: ClassValue
    interactive?: boolean
    padding?: boolean
    role?: string
    variant?: 'default' | 'outline' | 'elevated' | 'muted' | 'accent' | 'selected'
  }>(),
  {
    ariaLabel: '',
    interactive: false,
    padding: true,
    role: '',
    variant: 'default',
  },
)

const emit = defineEmits<{
  click: [event: unknown]
}>()
const inactive = computed(() => !props.interactive)
const pressable = usePressableRoot({
  runtime: varoReactiveRuntime,
  disabled: inactive,
})
const pressed = computed(() => pressable.state.pressed.value)
const classes = computed(() =>
  cn(
    'varo-card',
    `varo-card--${props.variant}`,
    props.padding && 'varo-card--padded',
    props.interactive && 'varo-card--interactive',
    props.className,
  ),
)
const hoverClass = computed(() => (props.interactive ? 'varo-card--pressed' : 'none'))
const rootRole = computed(() => props.role || (props.interactive ? 'button' : undefined))
const rootTabIndex = computed(() => (props.interactive ? 0 : undefined))

function click(event: unknown) {
  if (!props.interactive) { return }
  if (pressable.events.click(event as PressableEvent)) { emit('click', event) }
}

function pressStart() {
  pressable.events.pressStart()
}

function pressEnd() {
  pressable.events.pressEnd()
}

function pressCancel() {
  pressable.events.pressCancel()
}
</script>

<template>
  <view
    :class="classes"
    :aria-label="props.ariaLabel"
    :role="rootRole"
    :tabindex="rootTabIndex"
    :hover-class="hoverClass"
    :hover-start-time="20"
    :hover-stay-time="70"
    :data-interactive="String(props.interactive)"
    :data-pressed="String(pressed)"
    :data-variant="props.variant"
    @touchstart="pressStart"
    @touchend="pressEnd"
    @touchcancel="pressCancel"
    @click="click"
  >
    <view v-if="$slots.header || $slots.title || $slots.description" class="varo-card__header">
      <slot name="header">
        <text v-if="$slots.title" class="varo-card__title">
          <slot name="title" />
        </text>
        <text v-if="$slots.description" class="varo-card__description">
          <slot name="description" />
        </text>
      </slot>
    </view>
    <view class="varo-card__content">
      <slot />
    </view>
    <view v-if="$slots.footer" class="varo-card__footer">
      <slot name="footer" />
    </view>
  </view>
</template>

<json lang="jsonc">
{
  "component": true,
  "styleIsolation": "apply-shared"
}
</json>

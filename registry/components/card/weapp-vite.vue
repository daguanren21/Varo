<script setup lang="ts">
import type { PressableEvent } from '@varo-ui/headless'
import type { ClassValue } from '../../lib/cn'
import { usePressableRoot } from '@varo-ui/headless'
import { computed } from 'wevu'
import { varoReactiveRuntime } from '../../lib/varo-primitives'
import { cardRecipe } from './card.variants'

const props = withDefaults(
  defineProps<{
    ariaLabel?: string
    className?: ClassValue
    classNames?: {
      root?: ClassValue
      header?: ClassValue
      title?: ClassValue
      description?: ClassValue
      content?: ClassValue
      footer?: ClassValue
    }
    interactive?: boolean
    padding?: boolean
    role?: string
    size?: 'sm' | 'md' | 'lg'
    variant?: 'default' | 'outline' | 'elevated' | 'muted'
  }>(),
  {
    ariaLabel: '',
    interactive: false,
    padding: true,
    role: '',
    size: 'md',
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
const classes = computed(() => cardRecipe({
  interactive: props.interactive,
  padding: props.padding,
  size: props.size,
  variant: props.variant,
}, props.classNames, props.className))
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
    :class="classes.root"
    :aria-label="props.ariaLabel"
    :role="rootRole"
    :tabindex="rootTabIndex"
    :hover-class="hoverClass"
    :hover-start-time="20"
    :hover-stay-time="70"
    :data-interactive="String(props.interactive)"
    :data-pressed="String(pressed)"
    :data-size="props.size"
    :data-variant="props.variant"
    @touchstart="pressStart"
    @touchend="pressEnd"
    @touchcancel="pressCancel"
    @click="click"
  >
    <view v-if="$slots.header || $slots.title || $slots.description" :class="classes.header">
      <slot name="header">
        <text v-if="$slots.title" :class="classes.title">
          <slot name="title" />
        </text>
        <text v-if="$slots.description" :class="classes.description">
          <slot name="description" />
        </text>
      </slot>
    </view>
    <view :class="classes.content">
      <slot />
    </view>
    <view v-if="$slots.footer" :class="classes.footer">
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

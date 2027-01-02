<script setup lang="ts">
import type { ClassValue } from '../../lib/cn'
import type { IconTone } from './icon-paths'
import { computed } from 'wevu'
import { cn } from '../../lib/cn'
import { iconMask } from './icon-paths'

// WeChat validates union props and initial String bindings before Wevu
// applies setup defaults. Empty native strings avoid `null` type warnings.
defineOptions({
  properties: {
    color: { type: null, value: '' },
    label: { type: null, value: '' },
    name: { type: null, value: '' },
    size: { type: null, value: 16 },
  },
})
const props = withDefaults(
  defineProps<{
    className?: ClassValue
    color?: string | null
    label?: string | null
    name?: string | null
    size?: number | string
    spin?: boolean
    tone?: IconTone
  }>(),
  {
    color: '',
    label: '',
    name: '',
    size: 16,
    spin: false,
    tone: 'default',
  },
)

const accessibleLabel = computed(() => props.label || undefined)
const ariaHidden = computed(() => (props.label ? undefined : 'true'))
const classes = computed(() => cn('varo-icon', props.className))
const dimension = computed(() => {
  const value = props.size ?? 16
  return typeof value === 'number' || /^\d+(?:\.\d+)?$/.test(value) ? `${value}px` : value
})
const iconRole = computed(() => (props.label ? 'img' : undefined))
const iconSource = computed(() => iconMask(props.name || ''))
const assetStyle = computed(() => {
  const mask = iconSource.value
  if (!mask) {
    return {}
  }
  return {
    'backgroundColor': 'currentColor',
    'display': 'block',
    'height': '100%',
    'maskImage': mask,
    'maskPosition': 'center',
    'maskRepeat': 'no-repeat',
    'maskSize': 'contain',
    '-webkit-mask-image': mask,
    '-webkit-mask-position': 'center',
    '-webkit-mask-repeat': 'no-repeat',
    '-webkit-mask-size': 'contain',
    'width': '100%',
  }
})
const rootStyle = computed(() => ({
  color: props.color || undefined,
  fontSize: dimension.value,
  height: dimension.value,
  width: dimension.value,
}))
const spinData = computed(() => String(props.spin))
</script>

<template>
  <view
    :class="classes"
    :role="iconRole"
    :style="rootStyle"
    :aria-hidden="ariaHidden"
    :aria-label="accessibleLabel"
    :data-name="props.name || ''"
    :data-spin="spinData"
    :data-tone="props.tone"
  >
    <slot>
      <view
        v-if="iconSource"
        class="varo-icon__asset"
        :style="assetStyle"
        aria-hidden="true"
      />
    </slot>
  </view>
</template>

<json lang="jsonc">
{
  "component": true,
  "styleIsolation": "apply-shared"
}
</json>

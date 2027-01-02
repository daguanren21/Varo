<script setup lang="ts">
import type { ClassValue } from '../../lib/cn'
import { useSwitchRoot } from '@varo-ui/headless'
import { computed, toRef } from 'wevu'
import { varoReactiveRuntime } from '../../lib/varo-primitives'
import { switchRecipe } from './switch.variants'

const props = withDefaults(
  defineProps<{
    ariaLabel?: string
    className?: ClassValue
    classNames?: {
      root?: ClassValue
      track?: ClassValue
      thumb?: ClassValue
      spinner?: ClassValue
    }
    disabled?: boolean
    loading?: boolean
    modelValue?: boolean
    readonly?: boolean
    size?: 'sm' | 'md' | 'lg'
    tone?: 'primary' | 'success' | 'danger'
  }>(),
  {
    ariaLabel: 'Switch',
    disabled: false,
    loading: false,
    modelValue: false,
    readonly: false,
    size: 'md',
    tone: 'primary',
  },
)

const emit = defineEmits<{
  'change': [value: boolean]
  'update:modelValue': [value: boolean]
}>()
const controlled = computed(() => true)
const switchRoot = useSwitchRoot({
  runtime: varoReactiveRuntime,
  checked: toRef(props, 'modelValue'),
  checkedControlled: controlled,
  disabled: toRef(props, 'disabled'),
  loading: toRef(props, 'loading'),
  readonly: toRef(props, 'readonly'),
  onCheckedChange: update,
})
const checked = computed(() => switchRoot.state.checked.value)
const interactive = computed(() => switchRoot.state.interactive.value)
const loading = computed(() => switchRoot.state.loading.value)
const readonly = computed(() => switchRoot.state.readonly.value)
const buttonDisabled = computed(() => props.disabled || loading.value)
const thumbState = computed(() => checked.value ? 'checked' : 'unchecked')
const interactiveAttribute = computed(() => String(interactive.value))
const loadingAttribute = computed(() => String(loading.value))
const readonlyAttribute = computed(() => String(readonly.value))
const classes = computed(() => switchRecipe({
  size: props.size,
  tone: props.tone,
  checked: checked.value,
  disabled: props.disabled,
  loading: loading.value,
  readonly: readonly.value,
  interactive: interactive.value,
}, props.classNames, props.className))

function update(value: boolean) {
  emit('update:modelValue', value)
  emit('change', value)
}

function toggle() {
  switchRoot.events.toggle()
}
</script>

<template>
  <button
    :class="classes.root"
    :aria-label="props.ariaLabel"
    hover-class="varo-switch--pressed"
    :hover-start-time="20"
    :hover-stay-time="70"
    type="button"
    role="switch"
    :disabled="buttonDisabled"
    :aria-checked="checked"
    :aria-disabled="buttonDisabled"
    :aria-readonly="readonly"
    :aria-busy="loading"
    :data-size="props.size"
    :data-tone="props.tone"
    :data-state="thumbState"
    :data-loading="loadingAttribute"
    :data-readonly="readonlyAttribute"
    :data-interactive="interactiveAttribute"
    @click="toggle"
  >
    <view :class="classes.track">
      <view :class="classes.thumb" :data-state="thumbState">
        <view v-if="loading" :class="classes.spinner" aria-hidden="true" />
      </view>
    </view>
  </button>
</template>

<json lang="jsonc">
{
  "component": true,
  "styleIsolation": "apply-shared"
}
</json>

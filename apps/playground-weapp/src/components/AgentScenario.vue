<script setup lang="ts">
import { computed, shallowRef } from 'wevu'
import VButton from './ui/v-button.vue'
import VIcon from './ui/v-icon.vue'

defineProps<{ title: string, hint?: string }>()
const expanded = shallowRef(false)
const label = computed(() => expanded.value ? '收起设置' : '场景设置')
const chevron = computed(() => expanded.value ? 'chevron-up' : 'chevron-down')
</script>

<template>
  <view class="grid min-w-0 grid-cols-1 rounded-[14px] border border-solid border-[var(--varo-ui-border-lighter)] bg-[var(--varo-ui-surface)] text-[var(--varo-ui-text)]">
    <view class="flex min-w-0 items-center justify-between gap-2 py-1 pr-1 pl-3.5">
      <text class="min-w-0 flex-1 break-all text-sm font-semibold leading-5">
        {{ title }}
      </text>
      <VButton variant="ghost" tone="default" class="shrink-0" class-name="!gap-1 !px-2 !text-xs !text-[var(--varo-ui-text-regular)]" :aria-label="label" :aria-pressed="expanded" @click="expanded = !expanded">
        {{ label }}
        <VIcon :name="chevron" :size="16" />
      </VButton>
    </view>
    <text v-if="hint && !expanded" class="m-0 min-w-0 [overflow-wrap:anywhere] px-3.5 pb-3 text-xs leading-[18px] text-[var(--varo-ui-text-regular)]">
      {{ hint }}
    </text>
    <view v-if="expanded" class="grid min-w-0 grid-cols-1 gap-3 border-t border-[var(--varo-ui-border-lighter)] p-3 text-sm leading-6 text-[var(--varo-ui-text-regular)]">
      <slot />
    </view>
  </view>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>

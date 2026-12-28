<script setup lang="ts">
import { shallowRef, useId } from 'vue'
import { VButton } from '../components/ui/button'
import { VIcon } from '../components/ui/icon'

defineProps<{ title: string, hint?: string }>()
const expanded = shallowRef(false)
const panelId = useId()
</script>

<template>
  <section class="grid min-w-0 grid-cols-1 rounded-[14px] border border-solid border-[var(--varo-ui-border-lighter)] bg-[var(--varo-ui-surface)] text-[var(--varo-ui-text)]">
    <header class="flex min-w-0 items-center justify-between gap-2 py-1 pr-1 pl-3.5">
      <h2 class="m-0 min-w-0 text-sm font-semibold leading-5 [overflow-wrap:anywhere]">
        {{ title }}
      </h2>
      <VButton variant="ghost" tone="default" class="!shrink-0 !gap-1 !px-2 !text-xs !text-[var(--varo-ui-text-regular)]" :aria-expanded="expanded" :aria-controls="panelId" @click="expanded = !expanded">
        {{ expanded ? '收起设置' : '场景设置' }}
        <VIcon :name="expanded ? 'chevron-up' : 'chevron-down'" :size="16" />
      </VButton>
    </header>
    <p v-if="hint && !expanded" class="m-0 min-w-0 [overflow-wrap:anywhere] px-3.5 pb-3 text-xs leading-[18px] text-[var(--varo-ui-text-regular)]">
      {{ hint }}
    </p>
    <div v-if="expanded" :id="panelId" class="grid min-w-0 grid-cols-1 gap-3 border-t border-[var(--varo-ui-border-lighter)] p-3 text-sm leading-6 text-[var(--varo-ui-text-regular)]">
      <slot />
    </div>
  </section>
</template>

<script setup lang="ts">
import type { QuoteAddon, ServiceQuoteIntent } from './service-quote-actions'
import { computed } from 'vue'
import { VButton } from '../ui/button'
import { calculateQuoteTotal } from './service-quote-actions'

const props = withDefaults(defineProps<{
  deviceTitle?: string
  warrantyLabel?: string
  baseTitle?: string
  baseDetail?: string
  basePrice?: number
  addons?: QuoteAddon[]
  selectedAddonIds?: string[]
  slotLabel?: string
  disabled?: boolean
}>(), {
  deviceTitle: 'iPhone 16 Pro · 256GB',
  warrantyLabel: '180 天质保',
  baseTitle: '外屏玻璃更换',
  baseDetail: '原厂级压屏，保留原装显示',
  basePrice: 380,
  addons: () => [],
  selectedAddonIds: () => [],
  slotLabel: '今日 19:00 – 20:00',
  disabled: false,
})

const emit = defineEmits<{ intent: [intent: ServiceQuoteIntent] }>()

const total = computed(() => calculateQuoteTotal(props.basePrice, props.addons, props.selectedAddonIds))
const selectedSet = computed(() => new Set(props.selectedAddonIds))

function toggleAddon(addonId: string) {
  if (!props.disabled) {
    emit('intent', { action: 'toggle-addon', addonId, total: total.value })
  }
}
function book() {
  if (!props.disabled) {
    emit('intent', { action: 'book', total: total.value })
  }
}
</script>

<template>
  <section class="grid min-w-0 gap-4 rounded-2xl border border-[var(--varo-ui-border)] bg-[var(--varo-ui-surface)] p-4 text-sm text-[var(--varo-ui-text)]" aria-label="上门服务估价">
    <div class="flex items-center justify-between gap-2">
      <h2 class="m-0 text-base font-semibold">
        {{ deviceTitle }}
      </h2>
      <span class="rounded-md bg-[var(--varo-ui-success-soft)] px-2 py-0.5 text-xs text-[var(--varo-ui-success-text)]">{{ warrantyLabel }}</span>
    </div>

    <div class="grid gap-2 rounded-xl border border-[var(--varo-ui-border-lighter)] p-3">
      <div class="flex items-center justify-between gap-2">
        <div>
          <div class="font-medium">
            {{ baseTitle }}
          </div>
          <div class="text-xs text-[var(--varo-ui-text-muted)]">
            {{ baseDetail }}
          </div>
        </div>
        <span class="font-mono font-semibold tabular-nums">¥{{ basePrice.toFixed(2) }}</span>
      </div>

      <div
        v-for="addon in addons"
        :key="addon.id"
        class="flex items-center justify-between gap-2 border-t border-[var(--varo-ui-border-lighter)] pt-2"
      >
        <div class="min-w-0">
          <div class="font-medium">
            {{ addon.title }}
          </div>
          <div class="text-xs text-[var(--varo-ui-text-muted)]">
            {{ addon.detail }}
          </div>
        </div>
        <VButton
          :variant="selectedSet.has(addon.id) ? 'solid' : 'outline'"
          size="sm"
          :disabled="disabled"
          @click="toggleAddon(addon.id)"
        >
          {{ selectedSet.has(addon.id) ? `已选 +¥${addon.price}` : `+¥${addon.price}` }}
        </VButton>
      </div>
    </div>

    <div class="flex items-center justify-between text-xs text-[var(--varo-ui-text-regular)]">
      <span>预约时段</span>
      <span class="font-mono tabular-nums">{{ slotLabel }}</span>
    </div>

    <div class="flex items-center justify-between gap-3 border-t border-[var(--varo-ui-border-lighter)] pt-3">
      <div>
        <div class="text-xs text-[var(--varo-ui-text-muted)]">
          修好再付款
        </div>
        <div class="font-mono text-xl font-semibold tabular-nums">
          ¥{{ total.toFixed(2) }}
        </div>
      </div>
      <VButton :disabled="disabled" @click="book">
        立即预约上门
      </VButton>
    </div>
  </section>
</template>

<style>
/* Registry styles: generated from the dependency closure. */
@import '../../styles/varo.css';
@import '../../styles/varo-button.css';
</style>

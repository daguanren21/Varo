<script setup lang="ts">
import type { QuoteAddon, ServiceQuoteIntent } from './service-quote-actions'
import { computed } from 'vue'
import { VButton } from '../ui/button'
import { VCard } from '../ui/card'
import { VDivider } from '../ui/divider'
import { VIcon } from '../ui/icon'
import { VSwitch } from '../ui/switch'
import { VTag } from '../ui/tag'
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
  <section class="grid min-w-0 gap-3 pb-24 text-sm text-[var(--varo-ui-text)]" aria-label="上门服务估价">
    <VCard>
      <div class="flex items-center gap-3">
        <div class="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[var(--varo-ui-primary-soft)] text-[var(--varo-ui-primary-text)]">
          <VIcon name="smartphone" :size="22" color="var(--varo-ui-primary-text)" />
        </div>
        <div class="min-w-0 flex-1">
          <h2 class="m-0 truncate text-base font-semibold">
            {{ deviceTitle }}
          </h2>
          <div class="mt-0.5 truncate text-xs text-[var(--varo-ui-text-muted)]">
            沙漠钛金属 · 45 分钟上门
          </div>
        </div>
        <VTag tone="success" size="sm" round>
          {{ warrantyLabel }}
        </VTag>
      </div>
    </VCard>

    <div class="flex items-center justify-between px-1 text-xs text-[var(--varo-ui-text-muted)]">
      <span>故障与可选加项</span>
      <span class="font-mono">透明一口价</span>
    </div>

    <VCard class="grid gap-3">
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

      <template v-for="addon in addons" :key="addon.id">
        <VDivider />
        <div class="flex items-center justify-between gap-2">
          <div class="min-w-0">
            <div class="font-medium">
              {{ addon.title }}
            </div>
            <div class="text-xs text-[var(--varo-ui-text-muted)]">
              {{ addon.detail }}
            </div>
          </div>
          <div class="flex items-center gap-2">
            <span class="font-mono text-xs tabular-nums text-[var(--varo-ui-text-regular)]">+¥{{ addon.price }}</span>
            <VSwitch
              :model-value="selectedSet.has(addon.id)"
              size="sm"
              :disabled="disabled"
              @change="toggleAddon(addon.id)"
            />
          </div>
        </div>
      </template>
    </VCard>

    <VCard class="grid gap-3">
      <div class="flex items-center justify-between text-xs">
        <span class="text-[var(--varo-ui-text-regular)]">预约时段</span>
        <span class="font-mono font-medium tabular-nums">{{ slotLabel }}</span>
      </div>
      <VDivider />
      <div class="flex items-center justify-between text-xs">
        <span class="text-[var(--varo-ui-text-regular)]">上门服务费</span>
        <span class="font-mono font-medium text-[var(--varo-ui-success-text)]">首单免 ¥30</span>
      </div>
    </VCard>

    <div class="fixed inset-x-0 bottom-0 z-20 flex items-center justify-between gap-3 border-t border-[var(--varo-ui-border-lighter)] bg-[var(--varo-ui-surface)] px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3">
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
@import '../../styles/varo-card.css';
@import '../../styles/varo-divider.css';
@import '../../styles/varo-icon.css';
@import '../../styles/varo-switch.css';
@import '../../styles/varo-tag.css';
</style>

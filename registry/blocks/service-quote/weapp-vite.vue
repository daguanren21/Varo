<script setup lang="ts">
import type { QuoteAddon, ServiceQuoteIntent } from './service-quote-actions'
import { computed } from 'wevu'
import VTag from '../ui/tag.vue'
import VButton from '../ui/v-button.vue'
import VCard from '../ui/v-card.vue'
import VDivider from '../ui/v-divider.vue'
import VIcon from '../ui/v-icon.vue'
import VSwitch from '../ui/v-switch.vue'
import { calculateQuoteTotal } from './service-quote-actions'

defineOptions({
  properties: {
    addons: { type: Array, value: [] },
    selectedAddonIds: { type: Array, value: [] },
  },
})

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
const basePriceText = computed(() => `¥${props.basePrice.toFixed(2)}`)
const totalText = computed(() => `¥${total.value.toFixed(2)}`)
const addonRows = computed(() => {
  const selected = new Set(props.selectedAddonIds)
  return props.addons.map(addon => ({
    ...addon,
    checked: selected.has(addon.id),
    priceText: `+¥${addon.price}`,
  }))
})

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
  <view class="grid min-w-0 gap-3 pb-24 text-sm text-[var(--varo-ui-text)]" aria-label="上门服务估价">
    <VCard>
      <view class="flex items-center gap-3">
        <view class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--varo-ui-primary-soft)] text-[var(--varo-ui-primary-text)]">
          <VIcon name="smartphone" :size="22" color="var(--varo-ui-primary-text)" />
        </view>
        <view class="min-w-0 flex-1">
          <text class="block truncate text-base font-semibold">
            {{ deviceTitle }}
          </text>
          <text class="mt-0.5 block truncate text-xs text-[var(--varo-ui-text-muted)]">
            沙漠钛金属 · 45 分钟上门
          </text>
        </view>
        <VTag tone="success" size="sm" round :label="warrantyLabel" />
      </view>
    </VCard>

    <view class="flex items-center justify-between px-1 text-xs text-[var(--varo-ui-text-muted)]">
      <text>故障与可选加项</text>
      <text class="font-mono">
        透明一口价
      </text>
    </view>

    <VCard>
      <view class="grid gap-3">
        <view class="flex items-center justify-between gap-2">
          <view>
            <text class="block font-medium">
              {{ baseTitle }}
            </text>
            <text class="block text-xs text-[var(--varo-ui-text-muted)]">
              {{ baseDetail }}
            </text>
          </view>
          <text class="font-mono font-semibold tabular-nums">
            {{ basePriceText }}
          </text>
        </view>

        <view v-for="addon in addonRows" :key="addon.id" class="grid gap-3">
          <VDivider />
          <view class="flex items-center justify-between gap-2">
            <view class="min-w-0">
              <text class="block font-medium">
                {{ addon.title }}
              </text>
              <text class="block text-xs text-[var(--varo-ui-text-muted)]">
                {{ addon.detail }}
              </text>
            </view>
            <view class="flex items-center gap-2">
              <text class="font-mono text-xs tabular-nums text-[var(--varo-ui-text-regular)]">
                {{ addon.priceText }}
              </text>
              <VSwitch
                :model-value="addon.checked"
                size="sm"
                :disabled="disabled"
                @change="toggleAddon(addon.id)"
              />
            </view>
          </view>
        </view>
      </view>
    </VCard>

    <VCard>
      <view class="grid gap-3">
        <view class="flex items-center justify-between text-xs">
          <text class="text-[var(--varo-ui-text-regular)]">
            预约时段
          </text>
          <text class="font-mono font-medium tabular-nums">
            {{ slotLabel }}
          </text>
        </view>
        <VDivider />
        <view class="flex items-center justify-between text-xs">
          <text class="text-[var(--varo-ui-text-regular)]">
            上门服务费
          </text>
          <text class="font-mono font-medium text-[var(--varo-ui-success-text)]">
            首单免 ¥30
          </text>
        </view>
      </view>
    </VCard>

    <view class="fixed inset-x-0 bottom-0 z-20 flex items-center justify-between gap-3 border-t border-[var(--varo-ui-border-lighter)] bg-[var(--varo-ui-surface)] px-4 pt-3" style="padding-bottom: calc(12px + env(safe-area-inset-bottom));">
      <view>
        <text class="block text-xs text-[var(--varo-ui-text-muted)]">
          修好再付款
        </text>
        <text class="block font-mono text-xl font-semibold tabular-nums">
          {{ totalText }}
        </text>
      </view>
      <VButton :disabled="disabled" @click="book">
        立即预约上门
      </VButton>
    </view>
  </view>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>

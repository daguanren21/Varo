<script setup lang="ts">
import type { QuoteAddon, ServiceQuoteIntent } from './service-quote-actions'
import { computed } from 'wevu'
import VButton from '../ui/v-button.vue'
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
  return props.addons.map((addon) => {
    const picked = selected.has(addon.id)
    return {
      ...addon,
      variant: picked ? 'solid' as const : 'outline' as const,
      buttonLabel: picked ? `已选 +¥${addon.price}` : `+¥${addon.price}`,
    }
  })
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
  <view class="grid min-w-0 gap-4 rounded-2xl border border-[var(--varo-ui-border)] bg-[var(--varo-ui-surface)] p-4 text-sm text-[var(--varo-ui-text)]" aria-label="上门服务估价">
    <view class="flex items-center justify-between gap-2">
      <text class="text-base font-semibold">
        {{ deviceTitle }}
      </text>
      <text class="rounded-md bg-[var(--varo-ui-success-soft)] px-2 py-0.5 text-xs text-[var(--varo-ui-success-text)]">
        {{ warrantyLabel }}
      </text>
    </view>

    <view class="grid gap-2 rounded-xl border border-[var(--varo-ui-border-lighter)] p-3">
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

      <view
        v-for="addon in addonRows"
        :key="addon.id"
        class="flex items-center justify-between gap-2 border-t border-[var(--varo-ui-border-lighter)] pt-2"
      >
        <view class="min-w-0">
          <text class="block font-medium">
            {{ addon.title }}
          </text>
          <text class="block text-xs text-[var(--varo-ui-text-muted)]">
            {{ addon.detail }}
          </text>
        </view>
        <VButton
          :variant="addon.variant"
          size="sm"
          :disabled="disabled"
          @click="toggleAddon(addon.id)"
        >
          {{ addon.buttonLabel }}
        </VButton>
      </view>
    </view>

    <view class="flex items-center justify-between text-xs text-[var(--varo-ui-text-regular)]">
      <text>预约时段</text>
      <text class="font-mono tabular-nums">
        {{ slotLabel }}
      </text>
    </view>

    <view class="flex items-center justify-between gap-3 border-t border-[var(--varo-ui-border-lighter)] pt-3">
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

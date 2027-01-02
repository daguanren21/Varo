import type { QuoteAddon, ServiceQuoteIntent } from './service-quote-actions'
import { Text, View } from '@weapp-vite/react'
import { VButton } from '../ui/button'
import { calculateQuoteTotal } from './service-quote-actions'

export interface ServiceQuoteProps {
  deviceTitle?: string
  warrantyLabel?: string
  baseTitle?: string
  baseDetail?: string
  basePrice?: number
  addons?: readonly QuoteAddon[]
  selectedAddonIds?: readonly string[]
  slotLabel?: string
  disabled?: boolean
  onIntent?: (intent: ServiceQuoteIntent) => void
}

export function ServiceQuote({
  deviceTitle = 'iPhone 16 Pro · 256GB',
  warrantyLabel = '180 天质保',
  baseTitle = '外屏玻璃更换',
  baseDetail = '原厂级压屏，保留原装显示',
  basePrice = 380,
  addons = [],
  selectedAddonIds = [],
  slotLabel = '今日 19:00 – 20:00',
  disabled = false,
  onIntent,
}: ServiceQuoteProps) {
  const total = calculateQuoteTotal(basePrice, addons, selectedAddonIds)
  const selected = new Set(selectedAddonIds)

  function toggleAddon(addonId: string) {
    if (!disabled) { onIntent?.({ action: 'toggle-addon', addonId, total }) }
  }
  function book() {
    if (!disabled) { onIntent?.({ action: 'book', total }) }
  }

  return (
    <View className="varo-service-quote grid gap-4 rounded-2xl border border-[var(--varo-ui-border)] bg-[var(--varo-ui-surface)] p-4 text-sm text-[var(--varo-ui-text)]">
      <View className="flex items-center justify-between gap-2">
        <Text className="text-base font-semibold">{deviceTitle}</Text>
        <Text className="rounded-md bg-[var(--varo-ui-success-soft)] px-2 py-0.5 text-xs text-[var(--varo-ui-success-text)]">{warrantyLabel}</Text>
      </View>

      <View className="grid gap-2 rounded-xl border border-[var(--varo-ui-border-lighter)] p-3">
        <View className="flex items-center justify-between gap-2">
          <View>
            <Text className="block font-medium">{baseTitle}</Text>
            <Text className="block text-xs text-[var(--varo-ui-text-muted)]">{baseDetail}</Text>
          </View>
          <Text className="font-mono font-semibold tabular-nums">{`¥${basePrice.toFixed(2)}`}</Text>
        </View>

        {addons.map((addon) => {
          const picked = selected.has(addon.id)
          return (
            <View key={addon.id} className="flex items-center justify-between gap-2 border-t border-[var(--varo-ui-border-lighter)] pt-2">
              <View className="min-w-0">
                <Text className="block font-medium">{addon.title}</Text>
                <Text className="block text-xs text-[var(--varo-ui-text-muted)]">{addon.detail}</Text>
              </View>
              <VButton
                variant={picked ? 'solid' : 'outline'}
                size="sm"
                disabled={disabled}
                onClick={() => toggleAddon(addon.id)}
              >
                {picked ? `已选 +¥${addon.price}` : `+¥${addon.price}`}
              </VButton>
            </View>
          )
        })}
      </View>

      <View className="flex items-center justify-between text-xs text-[var(--varo-ui-text-regular)]">
        <Text>预约时段</Text>
        <Text className="font-mono tabular-nums">{slotLabel}</Text>
      </View>

      <View className="flex items-center justify-between gap-3 border-t border-[var(--varo-ui-border-lighter)] pt-3">
        <View>
          <Text className="block text-xs text-[var(--varo-ui-text-muted)]">修好再付款</Text>
          <Text className="block font-mono text-xl font-semibold tabular-nums">{`¥${total.toFixed(2)}`}</Text>
        </View>
        <VButton disabled={disabled} onClick={book}>
          立即预约上门
        </VButton>
      </View>
    </View>
  )
}

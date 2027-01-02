import type { QuoteAddon, ServiceQuoteIntent } from './service-quote-actions'
import { Text, View } from '@weapp-vite/react'
import { VButton } from '../ui/button'
import { VCard } from '../ui/card'
import { VDivider } from '../ui/divider'
import { VIcon } from '../ui/icon'
import { VSwitch } from '../ui/switch'
import { VTag } from '../ui/tag'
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
    <View className="varo-service-quote grid gap-3 pb-24 text-sm text-[var(--varo-ui-text)]">
      <VCard>
        <View className="flex items-center gap-3">
          <View className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--varo-ui-primary-soft)] text-[var(--varo-ui-primary-text)]">
            <VIcon name="smartphone" size={22} color="var(--varo-ui-primary-text)" />
          </View>
          <View className="min-w-0 flex-1">
            <Text className="block truncate text-base font-semibold">{deviceTitle}</Text>
            <Text className="mt-0.5 block truncate text-xs text-[var(--varo-ui-text-muted)]">沙漠钛金属 · 45 分钟上门</Text>
          </View>
          <VTag tone="success" size="sm" round>{warrantyLabel}</VTag>
        </View>
      </VCard>

      <View className="flex items-center justify-between px-1 text-xs text-[var(--varo-ui-text-muted)]">
        <Text>故障与可选加项</Text>
        <Text className="font-mono">透明一口价</Text>
      </View>

      <VCard>
        <View className="grid gap-3">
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
              <View key={addon.id} className="grid gap-3">
                <VDivider />
                <View className="flex items-center justify-between gap-2">
                  <View className="min-w-0">
                    <Text className="block font-medium">{addon.title}</Text>
                    <Text className="block text-xs text-[var(--varo-ui-text-muted)]">{addon.detail}</Text>
                  </View>
                  <View className="flex items-center gap-2">
                    <Text className="font-mono text-xs tabular-nums text-[var(--varo-ui-text-regular)]">{`+¥${addon.price}`}</Text>
                    <VSwitch
                      checked={picked}
                      size="sm"
                      disabled={disabled}
                      onChange={() => toggleAddon(addon.id)}
                    />
                  </View>
                </View>
              </View>
            )
          })}
        </View>
      </VCard>

      <VCard>
        <View className="grid gap-3">
          <View className="flex items-center justify-between text-xs">
            <Text className="text-[var(--varo-ui-text-regular)]">预约时段</Text>
            <Text className="font-mono font-medium tabular-nums">{slotLabel}</Text>
          </View>
          <VDivider />
          <View className="flex items-center justify-between text-xs">
            <Text className="text-[var(--varo-ui-text-regular)]">上门服务费</Text>
            <Text className="font-mono font-medium text-[var(--varo-ui-success-text)]">首单免 ¥30</Text>
          </View>
        </View>
      </VCard>

      <View className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-between gap-3 border-t border-[var(--varo-ui-border-lighter)] bg-[var(--varo-ui-surface)] px-4 pt-3" style={{ paddingBottom: 'calc(12px + env(safe-area-inset-bottom))' }}>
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

import type { TransitPlannerIntent, TransitRoute } from './transit-planner-actions'
import { Text, View } from '@weapp-vite/react'
import { VButton } from '../ui/button'
import { VCard } from '../ui/card'
import { VTag } from '../ui/tag'
import { calculateMonthlySavings } from './transit-planner-actions'

export interface TransitPlannerProps {
  city?: string
  fromStation?: string
  toStation?: string
  routes?: readonly TransitRoute[]
  selectedRouteId?: string
  monthlyTrips?: number
  disabled?: boolean
  onIntent?: (intent: TransitPlannerIntent) => void
}

export function TransitPlanner({
  city = '上海',
  fromStation = '静安寺',
  toStation = '陆家嘴',
  routes = [],
  selectedRouteId = '',
  monthlyTrips = 44,
  disabled = false,
  onIntent,
}: TransitPlannerProps) {
  const activeRoute = routes.find(route => route.id === selectedRouteId) ?? routes[0]
  const estimate = calculateMonthlySavings(activeRoute?.singleFare ?? 0, monthlyTrips)
  const discountedSingle = ((activeRoute?.singleFare ?? 0) * 0.9).toFixed(2)

  function send(intent: TransitPlannerIntent) {
    if (!disabled) { onIntent?.(intent) }
  }

  return (
    <View className="varo-transit-planner grid gap-3 pb-24 text-sm text-[var(--varo-ui-text)]">
      <View className="flex items-center justify-between px-1">
        <Text className="text-base font-semibold">城轨换乘与票价</Text>
        <VTag tone="primary" size="sm" round>{city}</VTag>
      </View>

      <VCard>
        <View className="flex items-center justify-between gap-3">
          <View className="min-w-0">
            <Text className="block text-xs text-[var(--varo-ui-text-muted)]">出发站</Text>
            <Text className="block truncate text-lg font-semibold">{fromStation}</Text>
            <View className="mt-1 flex gap-1">
              <Text className="rounded bg-[#56a336] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white">2号线</Text>
              <Text className="rounded bg-[#7d6b38] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white">14号线</Text>
            </View>
          </View>
          <VButton variant="outline" size="sm" disabled={disabled} onClick={() => send({ action: 'swap' })}>
            互换
          </VButton>
          <View className="min-w-0 text-right">
            <Text className="block text-xs text-[var(--varo-ui-text-muted)]">到达站</Text>
            <Text className="block truncate text-lg font-semibold">{toStation}</Text>
            <View className="mt-1 flex justify-end gap-1">
              <Text className="rounded bg-[#56a336] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white">2号线</Text>
              <Text className="rounded bg-[#7d6b38] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white">14号线</Text>
            </View>
          </View>
        </View>
      </VCard>

      {routes.length > 0 && (
        <View className="grid gap-2">
          <View className="flex items-center justify-between px-1 text-xs text-[var(--varo-ui-text-muted)]">
            <Text>推荐换乘方案</Text>
            <Text className="font-mono tabular-nums">6.4 km</Text>
          </View>
          {routes.map((route) => {
            const selected = route.id === activeRoute?.id
            return (
              <VCard
                key={route.id}
                variant={selected ? 'accent' : 'default'}
                interactive
                onClick={() => send({ action: 'select-route', routeId: route.id })}
              >
                <View className="grid gap-2">
                  <View className="flex items-center justify-between gap-2">
                    <View className="flex items-center gap-1.5">
                      <Text className="rounded bg-[#56a336] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white">{route.lineLabel}</Text>
                      <VTag tone={selected ? 'primary' : 'default'} size="sm">{`最快 · ${route.stops} 站`}</VTag>
                    </View>
                    <Text className="font-mono text-base font-semibold tabular-nums">{`${route.durationMinutes} 分钟`}</Text>
                  </View>
                  <Text className="text-xs text-[var(--varo-ui-text-regular)]">{route.summary}</Text>
                  <View className="flex items-center justify-between border-t border-[var(--varo-ui-border-lighter)] pt-2 font-mono text-xs tabular-nums text-[var(--varo-ui-text-muted)]">
                    <Text>{route.firstLastLabel}</Text>
                    <Text>推荐 6 号口</Text>
                  </View>
                </View>
              </VCard>
            )
          })}
        </View>
      )}

      {activeRoute && (
        <View className="grid gap-2">
          <View className="flex items-center justify-between px-1 text-xs text-[var(--varo-ui-text-muted)]">
            <Text>2026 新规票价测算</Text>
            <Text className="font-mono tabular-nums">{`月通勤 ${monthlyTrips} 次`}</Text>
          </View>
          <VCard>
            <View className="grid gap-3">
              <View className="flex items-center justify-between gap-2">
                <Text className="font-semibold">最省购票方案</Text>
                <VTag tone="success" size="sm" round>{`月省 ¥${estimate.savings.toFixed(2)}`}</VTag>
              </View>
              <View className="grid grid-cols-2 gap-2">
                <View className="rounded-xl border border-[var(--varo-ui-border-lighter)] bg-[var(--varo-ui-surface-muted)] p-3">
                  <Text className="block text-xs text-[var(--varo-ui-text-muted)]">单程标准票</Text>
                  <Text className="mt-1 block font-mono text-lg font-semibold tabular-nums">{`¥${activeRoute.singleFare.toFixed(2)}`}</Text>
                  <Text className="mt-0.5 block font-mono text-xs tabular-nums text-[var(--varo-ui-text-muted)]">{`月计 ¥${estimate.standardTotal.toFixed(2)}`}</Text>
                </View>
                <View className="rounded-xl border border-[var(--varo-ui-primary)] bg-[var(--varo-ui-primary-soft)] p-3 text-[var(--varo-ui-primary-text)]">
                  <Text className="block text-xs">满 70 元 9 折</Text>
                  <Text className="mt-1 block font-mono text-lg font-semibold tabular-nums">{`¥${discountedSingle}`}</Text>
                  <Text className="mt-0.5 block font-mono text-xs tabular-nums">{`月计 ¥${estimate.discountedTotal.toFixed(2)}`}</Text>
                </View>
              </View>
            </View>
          </VCard>
        </View>
      )}

      <View className="fixed inset-x-0 bottom-0 z-20 flex gap-2 border-t border-[var(--varo-ui-border-lighter)] bg-[var(--varo-ui-surface)] px-4 pt-3" style={{ paddingBottom: 'calc(12px + env(safe-area-inset-bottom))' }}>
        <View className="flex-1">
          <VButton color="var(--varo-ui-primary-soft)" foregroundColor="var(--varo-ui-primary-text)" block disabled={disabled} onClick={() => send({ action: 'swap' })}>
            站内设施
          </VButton>
        </View>
        <View className="flex-[1.5]">
          <VButton block disabled={disabled || !activeRoute} onClick={() => send({ action: 'log-trip', routeId: activeRoute?.id })}>
            记录本次出行足迹
          </VButton>
        </View>
      </View>
    </View>
  )
}

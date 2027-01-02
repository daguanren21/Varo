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
    <View className="varo-transit-planner grid gap-3 text-sm text-[var(--varo-ui-text)]">
      <View className="flex items-center justify-between px-1">
        <Text className="text-base font-semibold">城轨换乘与票价</Text>
        <VTag tone="primary" size="sm" round>{city}</VTag>
      </View>

      <VCard>
        <View className="flex items-center justify-between gap-3">
          <View className="min-w-0">
            <Text className="block text-xs text-[var(--varo-ui-text-muted)]">出发站</Text>
            <Text className="block truncate text-lg font-semibold">{fromStation}</Text>
          </View>
          <VButton variant="outline" size="sm" disabled={disabled} onClick={() => send({ action: 'swap' })}>
            互换
          </VButton>
          <View className="min-w-0 text-right">
            <Text className="block text-xs text-[var(--varo-ui-text-muted)]">到达站</Text>
            <Text className="block truncate text-lg font-semibold">{toStation}</Text>
          </View>
        </View>
      </VCard>

      {routes.length > 0 && (
        <View className="grid gap-2">
          <View className="flex items-center justify-between px-1 text-xs text-[var(--varo-ui-text-muted)]">
            <Text>推荐换乘方案</Text>
            <Text className="font-mono tabular-nums">{`${routes.length} 条线路`}</Text>
          </View>
          {routes.map((route) => {
            const selected = route.id === activeRoute?.id
            return (
              <VCard
                key={route.id}
                interactive
                className={selected ? 'border-[var(--varo-ui-primary)]' : undefined}
                onClick={() => send({ action: 'select-route', routeId: route.id })}
              >
                <View className="grid gap-1.5">
                  <View className="flex items-center justify-between gap-2">
                    <View className="flex items-center gap-2">
                      <VTag tone={selected ? 'primary' : 'default'} size="sm">{route.lineLabel}</VTag>
                      <Text className="text-xs text-[var(--varo-ui-text-muted)]">{`${route.stops} 站`}</Text>
                    </View>
                    <Text className="font-mono text-base font-semibold tabular-nums">{`${route.durationMinutes} 分钟`}</Text>
                  </View>
                  <Text className="text-xs text-[var(--varo-ui-text-regular)]">{route.summary}</Text>
                  <Text className="font-mono text-xs tabular-nums text-[var(--varo-ui-text-muted)]">
                    {`${route.firstLastLabel} · 单程 ¥${route.singleFare.toFixed(2)}`}
                  </Text>
                </View>
              </VCard>
            )
          })}
        </View>
      )}

      {activeRoute && (
        <View className="grid gap-2">
          <View className="flex items-center justify-between px-1 text-xs text-[var(--varo-ui-text-muted)]">
            <Text>新规票价测算</Text>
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

      <VButton block disabled={disabled || !activeRoute} onClick={() => send({ action: 'log-trip', routeId: activeRoute?.id })}>
        记录本次出行足迹
      </VButton>
    </View>
  )
}

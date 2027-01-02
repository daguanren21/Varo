import type { TransitPlannerIntent, TransitRoute } from './transit-planner-actions'
import { Text, View } from '@weapp-vite/react'
import { VButton } from '../ui/button'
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

  function send(intent: TransitPlannerIntent) {
    if (!disabled) { onIntent?.(intent) }
  }

  return (
    <View className="varo-transit-planner grid gap-4 rounded-2xl border border-[var(--varo-ui-border)] bg-[var(--varo-ui-surface)] p-4 text-sm text-[var(--varo-ui-text)]">
      <View className="flex items-center justify-between gap-2">
        <Text className="text-base font-semibold">城轨换乘与票价</Text>
        <Text className="rounded-md bg-[var(--varo-ui-fill)] px-2 py-0.5 text-xs text-[var(--varo-ui-text-regular)]">{city}</Text>
      </View>

      <View className="flex items-center justify-between gap-3 rounded-xl border border-[var(--varo-ui-border-lighter)] p-3">
        <View className="min-w-0">
          <Text className="block text-xs text-[var(--varo-ui-text-muted)]">出发站</Text>
          <Text className="block truncate text-base font-semibold">{fromStation}</Text>
        </View>
        <VButton variant="outline" size="sm" disabled={disabled} onClick={() => send({ action: 'swap' })}>
          互换
        </VButton>
        <View className="min-w-0 text-right">
          <Text className="block text-xs text-[var(--varo-ui-text-muted)]">到达站</Text>
          <Text className="block truncate text-base font-semibold">{toStation}</Text>
        </View>
      </View>

      {routes.length > 0 && (
        <View className="grid gap-2">
          {routes.map((route) => {
            const selected = route.id === activeRoute?.id
            return (
              <View
                key={route.id}
                className={selected
                  ? 'grid gap-1 rounded-xl border border-[var(--varo-ui-primary)] bg-[var(--varo-ui-surface-muted)] p-3'
                  : 'grid gap-1 rounded-xl border border-[var(--varo-ui-border-lighter)] p-3'}
                onTap={() => send({ action: 'select-route', routeId: route.id })}
              >
                <View className="flex items-center justify-between gap-2">
                  <Text className="font-medium">{`${route.lineLabel} · ${route.stops} 站`}</Text>
                  <Text className="font-mono font-semibold tabular-nums">{`${route.durationMinutes} 分钟`}</Text>
                </View>
                <Text className="text-xs text-[var(--varo-ui-text-regular)]">{route.summary}</Text>
                <Text className="font-mono text-xs tabular-nums text-[var(--varo-ui-text-muted)]">
                  {`${route.firstLastLabel} · 单程 ¥${route.singleFare.toFixed(2)}`}
                </Text>
              </View>
            )
          })}
        </View>
      )}

      {activeRoute && (
        <View className="flex items-center justify-between rounded-xl bg-[var(--varo-ui-surface-muted)] p-3">
          <View>
            <Text className="block text-xs text-[var(--varo-ui-text-muted)]">{`月通勤 ${monthlyTrips} 次测算`}</Text>
            <Text className="block font-mono text-base font-semibold tabular-nums">{`¥${estimate.discountedTotal.toFixed(2)} / 月`}</Text>
          </View>
          <Text className="font-mono text-xs font-medium tabular-nums text-[var(--varo-ui-success-text)]">
            {`月省 ¥${estimate.savings.toFixed(2)}`}
          </Text>
        </View>
      )}

      <VButton disabled={disabled || !activeRoute} onClick={() => send({ action: 'log-trip', routeId: activeRoute?.id })}>
        记录本次出行足迹
      </VButton>
    </View>
  )
}

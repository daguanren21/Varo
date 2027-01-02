<script setup lang="ts">
import type { TransitPlannerIntent, TransitRoute } from './transit-planner-actions'
import { computed } from 'wevu'
import VButton from '../ui/v-button.vue'
import { calculateMonthlySavings } from './transit-planner-actions'

defineOptions({ properties: { routes: { type: Array, value: [] } } })
const props = withDefaults(defineProps<{
  city?: string
  fromStation?: string
  toStation?: string
  routes?: TransitRoute[]
  selectedRouteId?: string
  monthlyTrips?: number
  disabled?: boolean
}>(), {
  city: '上海',
  fromStation: '静安寺',
  toStation: '陆家嘴',
  routes: () => [],
  selectedRouteId: '',
  monthlyTrips: 44,
  disabled: false,
})

const emit = defineEmits<{ intent: [intent: TransitPlannerIntent] }>()

const activeRoute = computed(() => props.routes.find(r => r.id === props.selectedRouteId) ?? props.routes[0])
const routeItems = computed(() => props.routes.map(route => ({
  ...route,
  cardClass: route.id === activeRoute.value?.id
    ? 'grid gap-1 rounded-xl border border-[var(--varo-ui-primary)] bg-[var(--varo-ui-surface-muted)] p-3'
    : 'grid gap-1 rounded-xl border border-[var(--varo-ui-border-lighter)] p-3',
  metaText: `${route.firstLastLabel} · 单程 ¥${route.singleFare.toFixed(2)}`,
})))
const estimate = computed(() => calculateMonthlySavings(activeRoute.value?.singleFare ?? 0, props.monthlyTrips))
const monthlyCostText = computed(() => `¥${estimate.value.discountedTotal.toFixed(2)} / 月`)
const savingsText = computed(() => `月省 ¥${estimate.value.savings.toFixed(2)}`)
const tripsTitle = computed(() => `月通勤 ${props.monthlyTrips} 次测算`)
const logDisabled = computed(() => props.disabled || !activeRoute.value)

function send(intent: TransitPlannerIntent) {
  if (!props.disabled) { emit('intent', intent) }
}
function logTrip() {
  if (!logDisabled.value && activeRoute.value) {
    emit('intent', { action: 'log-trip', routeId: activeRoute.value.id })
  }
}
</script>

<template>
  <view class="grid min-w-0 gap-4 rounded-2xl border border-[var(--varo-ui-border)] bg-[var(--varo-ui-surface)] p-4 text-sm text-[var(--varo-ui-text)]" aria-label="城轨换乘与票价">
    <view class="flex items-center justify-between gap-2">
      <text class="text-base font-semibold">
        城轨换乘与票价
      </text>
      <text class="rounded-md bg-[var(--varo-ui-fill)] px-2 py-0.5 text-xs text-[var(--varo-ui-text-regular)]">
        {{ city }}
      </text>
    </view>

    <view class="flex items-center justify-between gap-3 rounded-xl border border-[var(--varo-ui-border-lighter)] p-3">
      <view class="min-w-0">
        <text class="block text-xs text-[var(--varo-ui-text-muted)]">
          出发站
        </text>
        <text class="block truncate text-base font-semibold">
          {{ fromStation }}
        </text>
      </view>
      <VButton variant="outline" size="sm" :disabled="disabled" @click="send({ action: 'swap' })">
        互换
      </VButton>
      <view class="min-w-0 text-right">
        <text class="block text-xs text-[var(--varo-ui-text-muted)]">
          到达站
        </text>
        <text class="block truncate text-base font-semibold">
          {{ toStation }}
        </text>
      </view>
    </view>

    <view v-if="routeItems.length" class="grid gap-2">
      <view
        v-for="route in routeItems"
        :key="route.id"
        :class="route.cardClass"
        @tap="send({ action: 'select-route', routeId: route.id })"
      >
        <view class="flex items-center justify-between gap-2">
          <text class="font-medium">
            {{ route.lineLabel }} · {{ route.stops }} 站
          </text>
          <text class="font-mono font-semibold tabular-nums">
            {{ route.durationMinutes }} 分钟
          </text>
        </view>
        <text class="text-xs text-[var(--varo-ui-text-regular)]">
          {{ route.summary }}
        </text>
        <text class="font-mono text-xs tabular-nums text-[var(--varo-ui-text-muted)]">
          {{ route.metaText }}
        </text>
      </view>
    </view>

    <view v-if="activeRoute" class="flex items-center justify-between rounded-xl bg-[var(--varo-ui-surface-muted)] p-3">
      <view>
        <text class="block text-xs text-[var(--varo-ui-text-muted)]">
          {{ tripsTitle }}
        </text>
        <text class="block font-mono text-base font-semibold tabular-nums">
          {{ monthlyCostText }}
        </text>
      </view>
      <text class="font-mono text-xs font-medium tabular-nums text-[var(--varo-ui-success-text)]">
        {{ savingsText }}
      </text>
    </view>

    <VButton :disabled="logDisabled" @click="logTrip">
      记录本次出行足迹
    </VButton>
  </view>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>

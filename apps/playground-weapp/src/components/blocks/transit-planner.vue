<script setup lang="ts">
import type { TransitPlannerIntent, TransitRoute } from './transit-planner-actions'
import { computed } from 'wevu'
import VTag from '../ui/tag.vue'
import VButton from '../ui/v-button.vue'
import VCard from '../ui/v-card.vue'
import VDivider from '../ui/v-divider.vue'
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
const routeItems = computed(() => props.routes.map((route) => {
  const active = route.id === activeRoute.value?.id
  return {
    ...route,
    cardVariant: active ? 'muted' as const : 'outline' as const,
    tagTone: active ? 'primary' as const : 'default' as const,
    stopsText: `${route.stops} 站`,
    durationText: `${route.durationMinutes} 分钟`,
    metaText: `${route.firstLastLabel} · 单程 ¥${route.singleFare.toFixed(2)}`,
  }
}))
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
  <VCard class-name="grid min-w-0 gap-4 text-sm text-[var(--varo-ui-text)]" aria-label="城轨换乘与票价">
    <view class="flex items-center justify-between gap-2">
      <text class="text-base font-semibold">
        城轨换乘与票价
      </text>
      <VTag tone="primary" size="sm" round :label="city" />
    </view>

    <VCard variant="outline" class-name="flex items-center justify-between gap-3">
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
    </VCard>

    <view v-if="routeItems.length" class="grid gap-2">
      <VCard
        v-for="route in routeItems"
        :key="route.id"
        :variant="route.cardVariant"
        interactive
        class-name="grid gap-1.5"
        @click="send({ action: 'select-route', routeId: route.id })"
      >
        <view class="flex items-center justify-between gap-2">
          <view class="flex items-center gap-2">
            <VTag :tone="route.tagTone" size="sm" :label="route.lineLabel" />
            <text class="text-xs text-[var(--varo-ui-text-muted)]">
              {{ route.stopsText }}
            </text>
          </view>
          <text class="font-mono font-semibold tabular-nums">
            {{ route.durationText }}
          </text>
        </view>
        <text class="text-xs text-[var(--varo-ui-text-regular)]">
          {{ route.summary }}
        </text>
        <text class="font-mono text-xs tabular-nums text-[var(--varo-ui-text-muted)]">
          {{ route.metaText }}
        </text>
      </VCard>
    </view>

    <view v-if="activeRoute" class="grid gap-3">
      <VDivider />
      <VCard variant="muted" class-name="flex items-center justify-between gap-2">
        <view>
          <text class="block text-xs text-[var(--varo-ui-text-muted)]">
            {{ tripsTitle }}
          </text>
          <text class="block font-mono text-base font-semibold tabular-nums">
            {{ monthlyCostText }}
          </text>
        </view>
        <VTag tone="success" size="sm" round :label="savingsText" />
      </VCard>
    </view>

    <VButton :disabled="logDisabled" @click="logTrip">
      记录本次出行足迹
    </VButton>
  </VCard>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>

<script setup lang="ts">
import type { TransitPlannerIntent, TransitRoute } from './transit-planner-actions'
import { computed } from 'wevu'
import VTag from '../ui/tag.vue'
import VButton from '../ui/v-button.vue'
import VCard from '../ui/v-card.vue'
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
    cardVariant: active ? 'accent' as const : 'default' as const,
    tagTone: active ? 'primary' as const : 'default' as const,
    stopsText: `最快 · ${route.stops} 站`,
    durationText: `${route.durationMinutes} 分钟`,
  }
}))
const estimate = computed(() => calculateMonthlySavings(activeRoute.value?.singleFare ?? 0, props.monthlyTrips))
const singleFareText = computed(() => `¥${(activeRoute.value?.singleFare ?? 0).toFixed(2)}`)
const discountedSingleText = computed(() => `¥${((activeRoute.value?.singleFare ?? 0) * 0.9).toFixed(2)}`)
const standardTotalText = computed(() => `月计 ¥${estimate.value.standardTotal.toFixed(2)}`)
const discountedTotalText = computed(() => `月计 ¥${estimate.value.discountedTotal.toFixed(2)}`)
const savingsText = computed(() => `月省 ¥${estimate.value.savings.toFixed(2)}`)
const tripsTitle = computed(() => `月通勤 ${props.monthlyTrips} 次`)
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
  <view class="grid min-w-0 gap-3 pb-24 text-sm text-[var(--varo-ui-text)]" aria-label="城轨换乘与票价">
    <view class="flex items-center justify-between px-1">
      <text class="text-base font-semibold">
        城轨换乘与票价
      </text>
      <VTag tone="primary" size="sm" round :label="city" />
    </view>

    <VCard>
      <view class="flex items-center justify-between gap-3">
        <view class="min-w-0">
          <text class="block text-xs text-[var(--varo-ui-text-muted)]">
            出发站
          </text>
          <text class="block truncate text-lg font-semibold">
            {{ fromStation }}
          </text>
          <view class="mt-1 flex gap-1">
            <text class="rounded bg-[#56a336] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white">
              2号线
            </text>
            <text class="rounded bg-[#7d6b38] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white">
              14号线
            </text>
          </view>
        </view>
        <VButton variant="outline" size="sm" :disabled="disabled" @click="send({ action: 'swap' })">
          互换
        </VButton>
        <view class="min-w-0 text-right">
          <text class="block text-xs text-[var(--varo-ui-text-muted)]">
            到达站
          </text>
          <text class="block truncate text-lg font-semibold">
            {{ toStation }}
          </text>
          <view class="mt-1 flex justify-end gap-1">
            <text class="rounded bg-[#56a336] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white">
              2号线
            </text>
            <text class="rounded bg-[#7d6b38] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white">
              14号线
            </text>
          </view>
        </view>
      </view>
    </VCard>

    <view v-if="routeItems.length" class="grid gap-2">
      <view class="flex items-center justify-between px-1 text-xs text-[var(--varo-ui-text-muted)]">
        <text>推荐换乘方案</text>
        <text class="font-mono tabular-nums">
          6.4 km
        </text>
      </view>
      <VCard
        v-for="route in routeItems"
        :key="route.id"
        :variant="route.cardVariant"
        interactive
        @click="send({ action: 'select-route', routeId: route.id })"
      >
        <view class="grid gap-2">
          <view class="flex items-center justify-between gap-2">
            <view class="flex items-center gap-1.5">
              <text class="rounded bg-[#56a336] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white">
                {{ route.lineLabel }}
              </text>
              <VTag :tone="route.tagTone" size="sm" :label="route.stopsText" />
            </view>
            <text class="font-mono text-base font-semibold tabular-nums">
              {{ route.durationText }}
            </text>
          </view>
          <text class="text-xs text-[var(--varo-ui-text-regular)]">
            {{ route.summary }}
          </text>
          <view class="flex items-center justify-between border-t border-[var(--varo-ui-border-lighter)] pt-2 font-mono text-xs tabular-nums text-[var(--varo-ui-text-muted)]">
            <text>{{ route.firstLastLabel }}</text>
            <text>推荐 6 号口</text>
          </view>
        </view>
      </VCard>
    </view>

    <view v-if="activeRoute" class="grid gap-2">
      <view class="flex items-center justify-between px-1 text-xs text-[var(--varo-ui-text-muted)]">
        <text>2026 新规票价测算</text>
        <text class="font-mono tabular-nums">
          {{ tripsTitle }}
        </text>
      </view>
      <VCard>
        <view class="grid gap-3">
          <view class="flex items-center justify-between gap-2">
            <text class="font-semibold">
              最省购票方案
            </text>
            <VTag tone="success" size="sm" round :label="savingsText" />
          </view>
          <view class="grid grid-cols-2 gap-2">
            <view class="rounded-xl border border-[var(--varo-ui-border-lighter)] bg-[var(--varo-ui-surface-muted)] p-3">
              <text class="block text-xs text-[var(--varo-ui-text-muted)]">
                单程标准票
              </text>
              <text class="mt-1 block font-mono text-lg font-semibold tabular-nums">
                {{ singleFareText }}
              </text>
              <text class="mt-0.5 block font-mono text-xs tabular-nums text-[var(--varo-ui-text-muted)]">
                {{ standardTotalText }}
              </text>
            </view>
            <view class="rounded-xl border border-[var(--varo-ui-primary)] bg-[var(--varo-ui-primary-soft)] p-3 text-[var(--varo-ui-primary-text)]">
              <text class="block text-xs">
                满 70 元 9 折
              </text>
              <text class="mt-1 block font-mono text-lg font-semibold tabular-nums">
                {{ discountedSingleText }}
              </text>
              <text class="mt-0.5 block font-mono text-xs tabular-nums">
                {{ discountedTotalText }}
              </text>
            </view>
          </view>
        </view>
      </VCard>
    </view>

    <view class="fixed inset-x-0 bottom-0 z-20 flex gap-2 border-t border-[var(--varo-ui-border-lighter)] bg-[var(--varo-ui-surface)] px-4 pt-3" style="padding-bottom: calc(12px + env(safe-area-inset-bottom));">
      <view class="flex-1">
        <VButton color="var(--varo-ui-primary-soft)" foreground-color="var(--varo-ui-primary-text)" block :disabled="disabled" @click="send({ action: 'swap' })">
          站内设施
        </VButton>
      </view>
      <view class="flex-[1.5]">
        <VButton block :disabled="logDisabled" @click="logTrip">
          记录本次出行足迹
        </VButton>
      </view>
    </view>
  </view>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>

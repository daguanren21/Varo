<script setup lang="ts">
import type { TransitPlannerIntent, TransitRoute } from './transit-planner-actions'
import { computed } from 'vue'
import { VButton } from '../ui/button'
import { calculateMonthlySavings } from './transit-planner-actions'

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
const estimate = computed(() => calculateMonthlySavings(activeRoute.value?.singleFare ?? 0, props.monthlyTrips))

function send(intent: TransitPlannerIntent) {
  if (!props.disabled) { emit('intent', intent) }
}
</script>

<template>
  <section class="grid min-w-0 gap-4 rounded-2xl border border-[var(--varo-ui-border)] bg-[var(--varo-ui-surface)] p-4 text-sm text-[var(--varo-ui-text)]" aria-label="城轨换乘与票价">
    <div class="flex items-center justify-between gap-2">
      <h2 class="m-0 text-base font-semibold">
        城轨换乘与票价
      </h2>
      <span class="rounded-md bg-[var(--varo-ui-fill)] px-2 py-0.5 text-xs text-[var(--varo-ui-text-regular)]">{{ city }}</span>
    </div>

    <div class="flex items-center justify-between gap-3 rounded-xl border border-[var(--varo-ui-border-lighter)] p-3">
      <div class="min-w-0">
        <div class="text-xs text-[var(--varo-ui-text-muted)]">
          出发站
        </div>
        <div class="truncate text-base font-semibold">
          {{ fromStation }}
        </div>
      </div>
      <VButton variant="outline" size="sm" :disabled="disabled" @click="send({ action: 'swap' })">
        互换
      </VButton>
      <div class="min-w-0 text-right">
        <div class="text-xs text-[var(--varo-ui-text-muted)]">
          到达站
        </div>
        <div class="truncate text-base font-semibold">
          {{ toStation }}
        </div>
      </div>
    </div>

    <ul v-if="routes.length" class="m-0 grid list-none gap-2 p-0">
      <li
        v-for="route in routes"
        :key="route.id"
        class="grid gap-1 rounded-xl border p-3"
        :class="route.id === activeRoute?.id ? 'border-[var(--varo-ui-primary)] bg-[var(--varo-ui-surface-muted)]' : 'border-[var(--varo-ui-border-lighter)]'"
        @click="send({ action: 'select-route', routeId: route.id })"
      >
        <div class="flex items-center justify-between gap-2">
          <span class="font-medium">{{ route.lineLabel }} · {{ route.stops }} 站</span>
          <span class="font-mono font-semibold tabular-nums">{{ route.durationMinutes }} 分钟</span>
        </div>
        <div class="text-xs text-[var(--varo-ui-text-regular)]">
          {{ route.summary }}
        </div>
        <div class="font-mono text-xs tabular-nums text-[var(--varo-ui-text-muted)]">
          {{ route.firstLastLabel }} · 单程 ¥{{ route.singleFare.toFixed(2) }}
        </div>
      </li>
    </ul>

    <div v-if="activeRoute" class="flex items-center justify-between rounded-xl bg-[var(--varo-ui-surface-muted)] p-3">
      <div>
        <div class="text-xs text-[var(--varo-ui-text-muted)]">
          月通勤 {{ monthlyTrips }} 次测算
        </div>
        <div class="font-mono text-base font-semibold tabular-nums">
          ¥{{ estimate.discountedTotal.toFixed(2) }} / 月
        </div>
      </div>
      <span class="font-mono text-xs font-medium tabular-nums text-[var(--varo-ui-success-text)]">月省 ¥{{ estimate.savings.toFixed(2) }}</span>
    </div>

    <VButton :disabled="disabled || !activeRoute" @click="send({ action: 'log-trip', routeId: activeRoute?.id })">
      记录本次出行足迹
    </VButton>
  </section>
</template>

<style>
/* Registry styles: generated from the dependency closure. */
@import '../../styles/varo.css';
@import '../../styles/varo-button.css';
</style>

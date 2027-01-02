<script setup lang="ts">
import type { TransitPlannerIntent, TransitRoute } from './transit-planner-actions'
import { computed } from 'vue'
import { VButton } from '../ui/button'
import { VCard } from '../ui/card'
import { VDivider } from '../ui/divider'
import { VTag } from '../ui/tag'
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
  <VCard class="grid min-w-0 gap-4 text-sm text-[var(--varo-ui-text)]" aria-label="城轨换乘与票价">
    <div class="flex items-center justify-between gap-2">
      <h2 class="m-0 text-base font-semibold">
        城轨换乘与票价
      </h2>
      <VTag tone="primary" size="sm" round>
        {{ city }}
      </VTag>
    </div>

    <VCard variant="outline" class="flex items-center justify-between gap-3">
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
    </VCard>

    <div v-if="routes.length" class="grid gap-2">
      <VCard
        v-for="route in routes"
        :key="route.id"
        :variant="route.id === activeRoute?.id ? 'muted' : 'outline'"
        interactive
        class="grid gap-1.5"
        @click="send({ action: 'select-route', routeId: route.id })"
      >
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <VTag :tone="route.id === activeRoute?.id ? 'primary' : 'default'" size="sm">
              {{ route.lineLabel }}
            </VTag>
            <span class="text-xs text-[var(--varo-ui-text-muted)]">{{ route.stops }} 站</span>
          </div>
          <span class="font-mono font-semibold tabular-nums">{{ route.durationMinutes }} 分钟</span>
        </div>
        <div class="text-xs text-[var(--varo-ui-text-regular)]">
          {{ route.summary }}
        </div>
        <div class="font-mono text-xs tabular-nums text-[var(--varo-ui-text-muted)]">
          {{ route.firstLastLabel }} · 单程 ¥{{ route.singleFare.toFixed(2) }}
        </div>
      </VCard>
    </div>

    <template v-if="activeRoute">
      <VDivider />
      <VCard variant="muted" class="flex items-center justify-between gap-2">
        <div>
          <div class="text-xs text-[var(--varo-ui-text-muted)]">
            月通勤 {{ monthlyTrips }} 次测算
          </div>
          <div class="font-mono text-base font-semibold tabular-nums">
            ¥{{ estimate.discountedTotal.toFixed(2) }} / 月
          </div>
        </div>
        <VTag tone="success" size="sm" round>
          月省 ¥{{ estimate.savings.toFixed(2) }}
        </VTag>
      </VCard>
    </template>

    <VButton :disabled="disabled || !activeRoute" @click="send({ action: 'log-trip', routeId: activeRoute?.id })">
      记录本次出行足迹
    </VButton>
  </VCard>
</template>

<style>
/* Registry styles: generated from the dependency closure. */
@import '../../styles/varo.css';
@import '../../styles/varo-button.css';
@import '../../styles/varo-card.css';
@import '../../styles/varo-divider.css';
@import '../../styles/varo-icon.css';
@import '../../styles/varo-tag.css';
</style>

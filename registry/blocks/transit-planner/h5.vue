<script setup lang="ts">
import type { TransitPlannerIntent, TransitRoute } from './transit-planner-actions'
import { computed } from 'vue'
import { VButton } from '../ui/button'
import { VCard } from '../ui/card'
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
const discountedSingle = computed(() => ((activeRoute.value?.singleFare ?? 0) * 0.9).toFixed(2))

function send(intent: TransitPlannerIntent) {
  if (!props.disabled) { emit('intent', intent) }
}
</script>

<template>
  <section class="grid min-w-0 gap-3 pb-24 text-sm text-[var(--varo-ui-text)]" aria-label="城轨换乘与票价">
    <div class="flex items-center justify-between px-1">
      <h2 class="m-0 text-base font-semibold">
        城轨换乘与票价
      </h2>
      <VTag tone="primary" size="sm" round>
        {{ city }}
      </VTag>
    </div>

    <VCard>
      <div class="flex items-center justify-between gap-3">
        <div class="min-w-0">
          <div class="text-xs text-[var(--varo-ui-text-muted)]">
            出发站
          </div>
          <div class="truncate text-lg font-semibold">
            {{ fromStation }}
          </div>
          <div class="mt-1 flex gap-1">
            <span class="rounded bg-[#56a336] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white">2号线</span>
            <span class="rounded bg-[#7d6b38] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white">14号线</span>
          </div>
        </div>
        <VButton variant="outline" size="sm" :disabled="disabled" @click="send({ action: 'swap' })">
          互换
        </VButton>
        <div class="min-w-0 text-right">
          <div class="text-xs text-[var(--varo-ui-text-muted)]">
            到达站
          </div>
          <div class="truncate text-lg font-semibold">
            {{ toStation }}
          </div>
          <div class="mt-1 flex justify-end gap-1">
            <span class="rounded bg-[#56a336] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white">2号线</span>
            <span class="rounded bg-[#7d6b38] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white">14号线</span>
          </div>
        </div>
      </div>
    </VCard>

    <div v-if="routes.length" class="grid gap-2">
      <div class="flex items-center justify-between px-1 text-xs text-[var(--varo-ui-text-muted)]">
        <span>推荐换乘方案</span>
        <span class="font-mono tabular-nums">6.4 km</span>
      </div>
      <VCard
        v-for="route in routes"
        :key="route.id"
        :variant="route.id === activeRoute?.id ? 'accent' : 'default'"
        interactive
        @click="send({ action: 'select-route', routeId: route.id })"
      >
        <div class="grid gap-2">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-1.5">
              <span class="rounded bg-[#56a336] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white">{{ route.lineLabel }}</span>
              <VTag :tone="route.id === activeRoute?.id ? 'primary' : 'default'" size="sm">
                最快 · {{ route.stops }} 站
              </VTag>
            </div>
            <span class="font-mono text-base font-semibold tabular-nums">{{ route.durationMinutes }} 分钟</span>
          </div>
          <div class="text-xs text-[var(--varo-ui-text-regular)]">
            {{ route.summary }}
          </div>
          <div class="flex items-center justify-between border-t border-[var(--varo-ui-border-lighter)] pt-2 font-mono text-xs tabular-nums text-[var(--varo-ui-text-muted)]">
            <span>{{ route.firstLastLabel }}</span>
            <span>推荐 6 号口</span>
          </div>
        </div>
      </VCard>
    </div>

    <div v-if="activeRoute" class="grid gap-2">
      <div class="flex items-center justify-between px-1 text-xs text-[var(--varo-ui-text-muted)]">
        <span>2026 新规票价测算</span>
        <span class="font-mono tabular-nums">月通勤 {{ monthlyTrips }} 次</span>
      </div>
      <VCard class="grid gap-3">
        <div class="flex items-center justify-between gap-2">
          <span class="font-semibold">最省购票方案</span>
          <VTag tone="success" size="sm" round>
            月省 ¥{{ estimate.savings.toFixed(2) }}
          </VTag>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div class="rounded-xl border border-[var(--varo-ui-border-lighter)] bg-[var(--varo-ui-surface-muted)] p-3">
            <div class="text-xs text-[var(--varo-ui-text-muted)]">
              单程标准票
            </div>
            <div class="mt-1 font-mono text-lg font-semibold tabular-nums">
              ¥{{ activeRoute.singleFare.toFixed(2) }}
            </div>
            <div class="mt-0.5 font-mono text-xs tabular-nums text-[var(--varo-ui-text-muted)]">
              月计 ¥{{ estimate.standardTotal.toFixed(2) }}
            </div>
          </div>
          <div class="rounded-xl border border-[var(--varo-ui-primary)] bg-[var(--varo-ui-primary-soft)] p-3 text-[var(--varo-ui-primary-text)]">
            <div class="text-xs">
              满 70 元 9 折
            </div>
            <div class="mt-1 font-mono text-lg font-semibold tabular-nums">
              ¥{{ discountedSingle }}
            </div>
            <div class="mt-0.5 font-mono text-xs tabular-nums">
              月计 ¥{{ estimate.discountedTotal.toFixed(2) }}
            </div>
          </div>
        </div>
      </VCard>
    </div>

    <div class="fixed inset-x-0 bottom-0 z-20 flex gap-2 border-t border-[var(--varo-ui-border-lighter)] bg-[var(--varo-ui-surface)] px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3">
      <VButton color="var(--varo-ui-primary-soft)" foreground-color="var(--varo-ui-primary-text)" class="flex-1" :disabled="disabled" @click="send({ action: 'swap' })">
        站内设施
      </VButton>
      <VButton class="flex-[1.5]" :disabled="disabled || !activeRoute" @click="send({ action: 'log-trip', routeId: activeRoute?.id })">
        记录本次出行足迹
      </VButton>
    </div>
  </section>
</template>

<style>
/* Registry styles: generated from the dependency closure. */
@import '../../styles/varo.css';
@import '../../styles/varo-button.css';
@import '../../styles/varo-card.css';
@import '../../styles/varo-icon.css';
@import '../../styles/varo-tag.css';
</style>

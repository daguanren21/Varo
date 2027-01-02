<script setup lang="ts">
import type { ScheduleCalendarProps, ScheduleIntent } from './schedule-calendar-actions'
import { computed, shallowRef, watch } from 'wevu'
import VButton from '../../../components/ui/v-button.vue'
import { canChooseEvent, canSelectDate, isScheduleEventAvailable, scheduleConfigurationError, scheduleDates, shiftCalendarDate } from './schedule-calendar-actions'
import ScheduleChoice from './schedule-choice.vue'

defineOptions({ properties: { events: { type: Array, value: [] }, disabledDates: { type: Array, value: [] } } })
const props = withDefaults(defineProps<ScheduleCalendarProps>(), { minDate: '', maxDate: '', viewDate: '', selectedDate: '', mode: 'day', events: () => [], disabledDates: () => [], selectedEventId: '', title: 'Schedule', loading: false, busy: false, disabled: false, error: '' })
const emit = defineEmits<{ intent: [intent: ScheduleIntent] }>()
const configurationError = computed(() => scheduleConfigurationError(props))
const blocked = computed(() => props.loading || props.busy || props.disabled || !!configurationError.value)
// A restored offer must not reuse the native event target from before a lock or replacement.
const revision = shallowRef(0)
watch([
  () => props.mode,
  () => props.viewDate,
  () => props.minDate,
  () => props.maxDate,
  () => props.selectedDate,
  () => props.selectedEventId,
  () => props.disabledDates,
  () => props.events,
  blocked,
], () => { revision.value++ }, { deep: true, flush: 'sync' })
const days = computed(() => configurationError.value
  ? []
  : scheduleDates(props).map((date) => {
      const selected = date === props.selectedDate
      const locked = blocked.value || selected || !canSelectDate(props, date)
      const actionKey = `${revision.value}:day:${date}`
      const events = props.events.filter(event => event.date === date).map((event) => {
        const available = isScheduleEventAvailable(props, event)
        const chosen = event.id === props.selectedEventId
        const inactive = blocked.value || chosen || !available
        return {
          id: event.id,
          label: event.label,
          detail: event.detail,
          chooseLabel: `Choose ${event.label}`,
          selected: chosen,
          locked: inactive,
          availability: event.busy ? 'Pending' : available ? 'Available' : 'Unavailable',
          actionKey: `${revision.value}:slot:${event.id}`,
        }
      })
      return { date, actionKey, selected, locked, label: `Choose date ${date}`, events }
    }))
const selectedUnavailable = computed(() => !configurationError.value && !canSelectDate(props, props.selectedDate))
const previousDisabled = computed(() => blocked.value || props.viewDate === props.minDate)
const nextDisabled = computed(() => blocked.value || props.viewDate === props.maxDate)
function navigate(offset: number) {
  if (blocked.value) { return }
  const shifted = shiftCalendarDate(props.viewDate, offset * (props.mode === 'week' ? 7 : 1))
  const date = shifted < props.minDate ? props.minDate : shifted > props.maxDate ? props.maxDate : shifted
  if (date !== props.viewDate) { emit('intent', { action: 'view', date, mode: props.mode }) }
}
function changeMode(value: 'day' | 'week') {
  if (!blocked.value && value !== props.mode) { emit('intent', { action: 'view', date: props.viewDate, mode: value }) }
}
function select(key: string) {
  const day = days.value.find(item => item.actionKey === key)
  if (day && !day.locked && canSelectDate(props, day.date)) { emit('intent', { action: 'date', date: day.date }) }
}
function choose(key: string) {
  for (const day of days.value) {
    const event = day.events.find(item => item.actionKey === key)
    if (!event) { continue }
    if (!event.locked && canChooseEvent(props, event.id)) { emit('intent', { action: 'choose', id: event.id, date: day.date }) }
    return
  }
}
</script>

<template>
  <view class="grid min-w-0 gap-4 bg-[var(--varo-ui-surface)] p-4 text-sm leading-6 text-[var(--varo-ui-text)]" :aria-label="title" :aria-busy="loading || busy">
    <text class="block break-words text-xl font-semibold">
      {{ title }}
    </text>
    <text class="block">
      ISO calendar dates; rolling day/week lists. Up to 50 injected events. Bounds: {{ minDate }} to {{ maxDate }}.
    </text>
    <text v-if="loading" role="status">
      Loading schedule…
    </text><text v-if="busy" role="status">
      Schedule decision pending
    </text>
    <text v-if="error" role="alert" class="block break-words text-[var(--varo-ui-danger-text)]">
      {{ error }}
    </text>
    <text v-if="configurationError" role="alert">
      {{ configurationError }}
    </text>
    <template v-else>
      <view class="flex flex-wrap gap-2">
        <VButton variant="outline" :disabled="previousDisabled" @click="navigate(-1)">
          Previous period
        </VButton><VButton variant="outline" :disabled="nextDisabled" @click="navigate(1)">
          Next period
        </VButton><VButton variant="outline" :disabled="blocked || props.mode === 'day'" @click="changeMode('day')">
          Day view
        </VButton><VButton variant="outline" :disabled="blocked || props.mode === 'week'" @click="changeMode('week')">
          Week view
        </VButton>
      </view>
      <text class="block" data-schedule-view="date">
        Viewing {{ viewDate }} · {{ props.mode }}
      </text><text class="block" data-schedule-selection="date">
        Selected date: {{ selectedDate }}
      </text>
      <text v-if="selectedUnavailable" role="status">
        Selected date is no longer available; selection is retained until the application replaces it.
      </text>
      <view v-for="day in days" :key="day.actionKey" class="grid gap-3 border-t border-[var(--varo-ui-border)] pt-3" :data-schedule-date="day.date">
        <ScheduleChoice :action-key="day.actionKey" :label="day.label" :text="day.date" :selected="day.selected" :disabled="day.locked" @request="select" />
        <view v-for="event in day.events" :key="event.actionKey" class="grid min-w-0 gap-1" :data-schedule-event="event.id">
          <text class="block break-words font-semibold">
            {{ event.label }}
          </text><text class="block">
            {{ event.availability }}
          </text><text v-if="event.detail" class="block break-words">
            {{ event.detail }}
          </text><ScheduleChoice :action-key="event.actionKey" :label="event.chooseLabel" text="Choose slot" :selected="event.selected" :disabled="event.locked" @request="choose" />
        </view>
        <text v-if="!day.events.length && !loading" class="block">
          No events on this date
        </text>
      </view>
    </template>
  </view>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>

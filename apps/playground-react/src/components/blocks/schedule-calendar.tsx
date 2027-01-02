// Generated from registry/blocks/schedule-calendar/react.tsx; edit the Registry source.
import type { ScheduleCalendarProps, ScheduleEvent, ScheduleIntent } from './schedule-calendar-actions'
import { Text, View } from '@weapp-vite/react'
import { Fragment } from 'react'
import { VButton } from '@varo-ui/react'
import { canChooseEvent, canSelectDate, isScheduleEventAvailable, scheduleConfigurationError, scheduleDates, shiftCalendarDate } from './schedule-calendar-actions'

const stack = { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '10px', fontSize: '14px', lineHeight: 1.5, overflowWrap: 'anywhere' }
const hint = { color: 'var(--varo-ui-text-regular)', fontSize: '13px' }
const warning = { color: 'var(--varo-ui-danger-text)' }
const row = { display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }
const control = { minWidth: 0, minHeight: '44px', padding: '6px', whiteSpace: 'normal', overflowWrap: 'anywhere' }
const nav = { ...control, flex: '1 1 58px', fontSize: '14px' }
const active = { opacity: 1, color: 'var(--varo-ui-primary-text)', background: 'var(--varo-ui-primary-soft)' }
const dateStyle = { ...control, width: '100%', justifyContent: 'flex-start', padding: '8px 12px' }
const slotStyle = { ...row, padding: '10px 12px', borderRadius: 'var(--varo-ui-radius)', background: 'var(--varo-ui-surface)' }

function slotKey(event: ScheduleEvent) {
  return JSON.stringify([event.id, event.date, event.label, event.detail, event.available === true, !!event.disabled, !!event.busy])
}

export function ScheduleCalendar(props: ScheduleCalendarProps & { onIntent?: (intent: ScheduleIntent) => void }) {
  const { title = '日程', minDate, maxDate, viewDate, selectedDate, selectedEventId, mode, loading, busy, error, onIntent } = props
  const invalid = scheduleConfigurationError(props)
  const locked = Boolean(props.disabled || loading || busy || !onIntent)
  const dates = invalid ? [] : scheduleDates(props)
  const week = mode === 'week'
  const scope = JSON.stringify([minDate, maxDate, viewDate, mode, selectedDate, selectedEventId, locked])

  function view(date: string, nextMode: 'day' | 'week') {
    if (locked || (date === viewDate && nextMode === mode) || scheduleConfigurationError(props)) { return }
    onIntent?.({ action: 'view', date, mode: nextMode })
  }

  function navigate(direction: -1 | 1) {
    const next = shiftCalendarDate(viewDate, direction * (week ? 7 : 1))
    view(next < minDate ? minDate : next > maxDate ? maxDate : next, mode)
  }

  function select(date: string) {
    if (!locked && date !== selectedDate && !scheduleConfigurationError(props) && canSelectDate(props, date)) {
      onIntent?.({ action: 'date', date })
    }
  }

  function slot(event: ScheduleEvent) {
    const { id, date, label, detail } = event
    const selected = id === selectedEventId
    const available = isScheduleEventAvailable(props, event)
    const key = slotKey(event)
    function choose() {
      const current = props.events.find(item => item.id === id)
      if (current && slotKey(current) === key && canChooseEvent(props, id)) {
        onIntent?.({ action: 'choose', id, date })
      }
    }
    return (
      <View key={key} className="varo-schedule-calendar__event" style={slotStyle}>
        <View style={{ flex: '1 1 140px', minWidth: 0 }}>
          <Text style={{ display: 'block', fontWeight: 600 }}>{label}</Text>
          {detail && <Text style={{ ...hint, display: 'block', whiteSpace: 'pre-wrap' }}>{detail}</Text>}
          {selected && <Text style={hint}>当前选择</Text>}
        </View>
        <VButton
          className="varo-schedule-calendar__choose"
          size="sm"
          style={{ ...control, minWidth: '72px' }}
          variant={available && !selected ? 'solid' : 'outline'}
          disabled={locked || !available || selected}
          onClick={choose}
        >
          {event.busy ? '处理中' : !available ? '不可选' : selected ? '已选' : '选择'}
        </VButton>
      </View>
    )
  }

  function day(date: string) {
    const selected = selectedDate === date
    const enabled = canSelectDate(props, date)
    const events = props.events.filter(event => event.date === date)
    // Sibling rows leave room for the button label and #text in the stock template.
    return (
      <Fragment key={`${date}:${enabled}`}>
        <VButton
          className="varo-schedule-calendar__date"
          style={selected && enabled ? { ...dateStyle, ...active } : dateStyle}
          variant="outline"
          disabled={locked || selected || !enabled}
          onClick={() => select(date)}
        >
          {`${date}${selected ? ' · 已选日期' : ''}${enabled ? '' : ' · 不可选'}`}
        </VButton>
        {events.map(slot)}
        {!events.length && !loading && <Text className="varo-schedule-calendar__empty" style={hint}>当天暂无日程</Text>}
      </Fragment>
    )
  }

  return (
    <View className="varo-schedule-calendar" style={stack} onTap={event => event.stopPropagation()}>
      {title && <Text style={{ fontWeight: 600, fontSize: '18px' }}>{title}</Text>}
      {loading && <Text>正在加载日程…</Text>}
      {busy && <Text>正在处理日程选择…</Text>}
      {error && <Text className="varo-schedule-calendar__error" style={warning}>{error}</Text>}
      {invalid
        ? <Text className="varo-schedule-calendar__configuration-error" style={warning}>{invalid}</Text>
        : (
            <Fragment key={scope}>
              <Text style={hint}>{`范围：${minDate} 至 ${maxDate}`}</Text>
              <View style={row}>
                <VButton className="varo-schedule-calendar__previous" style={nav} variant="outline" disabled={locked || viewDate === minDate} onClick={() => navigate(-1)}>
                  {week ? '上一周' : '前一天'}
                </VButton>
                <VButton className="varo-schedule-calendar__day" style={week ? nav : { ...nav, ...active }} variant="outline" disabled={locked || !week} onClick={() => view(viewDate, 'day')}>
                  日视图
                </VButton>
                <VButton className="varo-schedule-calendar__week" style={week ? { ...nav, ...active } : nav} variant="outline" disabled={locked || week} onClick={() => view(viewDate, 'week')}>
                  周视图
                </VButton>
                <VButton className="varo-schedule-calendar__next" style={nav} variant="outline" disabled={locked || viewDate === maxDate} onClick={() => navigate(1)}>
                  {week ? '下一周' : '后一天'}
                </VButton>
              </View>
              <Text className="varo-schedule-calendar__selection">{`已选日期：${selectedDate}`}</Text>
              {!canSelectDate(props, selectedDate) && <Text className="varo-schedule-calendar__unavailable" style={warning}>已选日期不可用，请重新选择。</Text>}
              {dates.map(day)}
            </Fragment>
          )}
    </View>
  )
}

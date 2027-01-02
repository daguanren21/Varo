import type { RegionValue, VaroRegionOption } from '@varo-ui/react'
import { VButton, VCalendar, VCell, VCellGroup, VDateField, VNavbar, VPicker, VRegionPicker, VSelect, VTimeField } from '@varo-ui/react'
import { Text, View } from '@weapp-vite/react'
import { useState } from 'react'
import { DepartureSchedule } from './departure-schedule'
import { TravelFolder } from './folder'

const purposes = ['休闲旅行', '商务出差', '探亲访友'].map(label => ({ label, value: label }))
const people = [1, 2, 3, 4, 5, 6].map(value => ({ value, label: `${value} 人` }))
const origins: VaroRegionOption[] = [
  { label: '浙江省', value: 'zj', children: [{ label: '杭州', value: 'hz' }, { label: '宁波', value: 'nb' }] },
  { label: '江苏省', value: 'js', children: [{ label: '南京', value: 'nj' }, { label: '苏州', value: 'sz' }] },
  { label: '广东省', value: 'gd', children: [{ label: '广州', value: 'gz' }, { label: '深圳', value: 'sz' }] },
]

export interface Itinerary {
  purpose: string
  origin: RegionValue[]
  city: string
  date: string
  time: string
  people: number
}

interface ItineraryEditorProps {
  initial?: Itinerary
  onApply: (itinerary: Itinerary) => void
  onBack: () => void
}

type Panel = 'purpose' | 'origin' | 'people' | 'date' | 'calendar' | 'time' | 'schedule' | 'folder'

export function ItineraryEditor({ initial, onApply, onBack }: ItineraryEditorProps) {
  const [plan, setPlan] = useState<Itinerary>(initial ?? {
    purpose: purposes[0].value,
    origin: [],
    city: '',
    date: '',
    time: '',
    people: 1,
  })
  const [active, setActive] = useState<Panel>()
  const [year] = useState(() => new Date().getFullYear())
  if (active === 'folder') { return <TravelFolder {...plan} onBack={() => setActive(undefined)} /> }
  if (active === 'schedule') {
    return (
      <DepartureSchedule
        year={year + 1}
        date={plan.date}
        time={plan.time}
        onBack={() => setActive(undefined)}
        onChoose={(date, time) => {
          setPlan(current => ({ ...current, date, time }))
          setActive(undefined)
        }}
      />
    )
  }

  function visibility(panel: Panel) {
    return (visible: boolean) => setActive(current => visible ? panel : current === panel ? undefined : current)
  }

  return (
    <>
      <VNavbar
        title="行程设置"
        leftArrow
        leftText="返回"
        onClickLeft={onBack}
        rightText="资料夹"
        onClickRight={() => setActive('folder')}
      />
      <Text className="trip-label">出行目的</Text>
      <VSelect
        options={purposes}
        value={plan.purpose}
        open={active === 'purpose'}
        onOpenChange={visibility('purpose')}
        onChange={(purpose) => {
          if (typeof purpose === 'string') { setPlan(current => ({ ...current, purpose })) }
        }}
      />
      <VCellGroup className="trip-party" title="同行信息">
        <VCell className="trip-origin" title="出发城市" desc={plan.city || '请选择'} center isLink onClick={() => setActive('origin')} />
        <VCell className="trip-people" title="出行人数" desc={`${plan.people} 人`} center isLink onClick={() => setActive('people')} />
      </VCellGroup>
      <VPicker
        visible={active === 'people'}
        title="出行人数"
        columns={people}
        value={plan.people}
        onVisibleChange={visibility('people')}
        onChange={value => setPlan(current => ({ ...current, people: Number(value) }))}
      />
      <View className="trip-date-label">
        <Text className="trip-label">出发日期</Text>
        {active !== 'calendar' && (
          <VButton className="trip-open-calendar" size="sm" variant="text" onClick={() => setActive('calendar')}>按日历选</VButton>
        )}
      </View>
      {active === 'calendar'
        ? (
            <VCalendar
              visible
              value={plan.date}
              minDate={`${year}-01-01`}
              maxDate={`${year + 4}-12-31`}
              onVisibleChange={visibility('calendar')}
              onChange={date => setPlan(current => ({ ...current, date }))}
            />
          )
        : (
            <VDateField
              className="trip-date"
              title="选择日期"
              confirmText="确定"
              cancelText="取消"
              placeholder="请选择日期"
              value={plan.date}
              minYear={year}
              maxYear={year + 4}
              visible={active === 'date'}
              onVisibleChange={visibility('date')}
              onChange={date => setPlan(current => ({ ...current, date }))}
            />
          )}
      <View className="trip-date-label">
        <Text className="trip-label">出发时间</Text>
        <VButton className="trip-open-schedule" variant="text" size="sm" disabled={active != null} onClick={() => setActive('schedule')}>
          按班次选
        </VButton>
      </View>
      <VTimeField
        className="trip-time"
        title="选择时间"
        confirmText="确定"
        cancelText="取消"
        clearText="清除"
        placeholder="请选择时间"
        clearable
        min="06:00"
        max="23:30"
        minuteStep={30}
        value={plan.time}
        visible={active === 'time'}
        onVisibleChange={visibility('time')}
        onChange={time => setPlan(current => ({ ...current, time }))}
      />
      <VButton block className="trip-apply" disabled={active != null} onClick={() => onApply(plan)}>应用到清单</VButton>
      <VRegionPicker
        visible={active === 'origin'}
        options={origins}
        value={plan.origin}
        title="出发城市"
        onVisibleChange={visibility('origin')}
        onConfirm={({ path, labels }) => setPlan(current => ({ ...current, origin: path, city: labels[labels.length - 1] ?? '' }))}
      />
    </>
  )
}

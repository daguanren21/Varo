import type { CalendarRange, DateTimeRange, PickerValue } from '@varo-ui/react'
import { VCalendar, VCell, VCellGroup, VDatePicker, VDateTimePicker, VPickerGroup } from '@varo-ui/react'
import { Text } from '@weapp-vite/react'
import { useState } from 'react'

const groups = [
  { title: '教室', columns: [{ label: '木工坊', value: '木工坊' }, { label: '陶艺室', value: '陶艺室' }] },
  { title: '名额', columns: [{ label: '8 人', value: 8 }, { label: '12 人', value: 12 }, { label: '16 人', value: 16, disabled: true }] },
]
const bounds = { minDate: '2028-02-24', maxDate: '2028-03-07' }

export function DatesDemo() {
  const [panel, setPanel] = useState('')
  const [dates, setDates] = useState<CalendarRange>(['2028-02-29', '2028-03-02'])
  const [days, setDays] = useState<readonly string[]>(['2028-02-27', '2028-02-28'])
  const [times, setTimes] = useState<DateTimeRange>(['2028-02-26 09:30', '2028-02-26 10:00'])
  const [room, setRoom] = useState<readonly PickerValue[]>(['木工坊', 8])
  const close = () => setPanel('')
  return (
    <>
      {!panel && (
        <VCellGroup title="春季工作坊">
          <VCell className="adv-dates-range" size="large" title="活动日期" subTitle={dates.join(' 至 ')} isLink center onClick={() => setPanel('range')} />
          <VCell className="adv-dates-multiple" size="large" title="布展排班" desc={`已选 ${days.length} 天`} isLink center onClick={() => setPanel('multiple')} />
          <VCell className="adv-dates-time" size="large" title="物料领取" subTitle={times.map(time => time.slice(5)).join(' 至 ')} isLink center onClick={() => setPanel('time')} />
          <VCell className="adv-dates-group" size="large" title="场地与名额" desc={`${room[0]} · ${room[1]} 人`} isLink center onClick={() => setPanel('group')} />
        </VCellGroup>
      )}
      {panel === 'range' && <Text>先选一天，再翻到下个月选择另一端。</Text>}
      <VCalendar {...bounds} visible={panel === 'range'} mode="range" value={dates} onChange={setDates} onVisibleChange={close} />
      <VDatePicker {...bounds} visible={panel === 'multiple'} mode="multiple" value={days} onChange={setDays} onVisibleChange={close} />
      <VDateTimePicker visible={panel === 'time'} mode="range" min="2028-02-25 09:00" max="2028-02-27 17:30" value={times} onChange={setTimes} onVisibleChange={close} />
      <VPickerGroup visible={panel === 'group'} title="场地与名额" items={groups} value={room} onChange={setRoom} onVisibleChange={close} />
    </>
  )
}

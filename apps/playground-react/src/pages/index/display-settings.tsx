import type { SettingChange, SettingEntry } from '../../components/blocks/settings-panel-actions'
import { VButton, VNavbar, VSelector } from '@varo-ui/react'
import { Text, View } from '@weapp-vite/react'
import { useState } from 'react'
import { SettingsPanel } from '../../components/blocks/settings-panel'
import { canChangeSetting } from '../../components/blocks/settings-panel-actions'

const summaryOptions = [
  { value: 'mode', label: '出行方式' },
  { value: 'days', label: '行程天数' },
  { value: 'remaining', label: '待备齐数' },
  { value: 'progress', label: '打包进度' },
] as const

type SummaryPart = typeof summaryOptions[number]['value']

interface DisplayPreferences {
  expanded: boolean
  pendingOnly: boolean
  summary: readonly SummaryPart[]
}

export const defaultDisplay: DisplayPreferences = {
  expanded: false,
  pendingOnly: false,
  summary: summaryOptions.map(item => item.value),
}

interface DisplaySettingsProps {
  initial: DisplayPreferences
  pageSize: number
  total: number
  packed: number
  onBack: () => void
  onApply: (next: DisplayPreferences) => void
}

function sameDisplay(a: DisplayPreferences, b: DisplayPreferences) {
  return a === b || (a.expanded === b.expanded && a.pendingOnly === b.pendingOnly
    && a.summary.length === b.summary.length && a.summary.every(part => b.summary.includes(part)))
}

export function DisplaySettings({ initial, pageSize, total, packed, onBack, onApply }: DisplaySettingsProps) {
  const [draft, setDraft] = useState(initial)
  const entries: SettingEntry[] = [
    { id: 'count', kind: 'readonly', label: '当前清单', value: `已备齐 ${packed}/${total} 件` },
    { id: 'pending', kind: 'boolean', label: '只看未备齐', value: draft.pendingOnly },
    {
      id: 'limit',
      kind: 'choice',
      label: '物品列表',
      value: draft.expanded ? 'all' : 'page',
      options: [{ value: 'page', label: `前 ${pageSize} 件` }, { value: 'all', label: '全部' }],
    },
  ]
  function change({ id, value }: SettingChange) {
    const entry = entries.find(item => item.id === id)
    if (!entry || !canChangeSetting(entry, value)) { return }
    if (id === 'pending' && typeof value === 'boolean') { setDraft(current => ({ ...current, pendingOnly: value })) }
    if (id === 'limit') { setDraft(current => ({ ...current, expanded: value === 'all' })) }
  }
  const unchanged = sameDisplay(draft, initial)
  return (
    <>
      <VNavbar title="显示设置" leftArrow leftText="返回" onClickLeft={onBack} />
      <View className="trip-display">
        <SettingsPanel title="" entries={entries} onChange={change} />
        <View className="trip-display__summary">
          <Text className="trip-title">顶部摘要</Text>
          <Text className="trip-display__hint">可多选，至少保留一项</Text>
          <VSelector<SummaryPart>
            className="trip-display__parts"
            multiple
            min={1}
            options={summaryOptions}
            value={draft.summary}
            onChange={summary => setDraft(current => ({ ...current, summary }))}
          />
        </View>
        <Text className="trip-display__hint">只调整本页显示，不改变勾选，也不会写入已保存清单。</Text>
        <View key={JSON.stringify(draft)} className="trip-confirm">
          <VButton className="trip-display__reset" variant="outline" disabled={sameDisplay(draft, defaultDisplay)} onClick={() => setDraft(defaultDisplay)}>
            恢复默认
          </VButton>
          <VButton className="trip-display__apply" disabled={unchanged} onClick={() => onApply(draft)}>应用设置</VButton>
        </View>
      </View>
    </>
  )
}

// Generated from registry/blocks/settings-panel/react.tsx; edit the Registry source.
import type { SettingChange, SettingEntry } from './settings-panel-actions'
import { Text, View } from '@weapp-vite/react'
import { Fragment } from 'react'
import { VSelector } from '@varo-ui/react'
import { VSwitch } from '@varo-ui/react'
import { canChangeSetting } from './settings-panel-actions'

export interface SettingsPanelProps {
  entries: readonly SettingEntry[]
  title?: string
  disabled?: boolean
  loading?: boolean
  error?: string
  onChange?: (change: SettingChange) => void
}

const layout = { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '10px', lineHeight: 1.5, overflowWrap: 'anywhere' }
const row = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '4px 12px' }
const labelStyle = { flex: '1 1 120px', minWidth: 0, fontWeight: 600 }
const note = { width: '100%', color: 'var(--varo-ui-text-regular)', fontSize: '13px', whiteSpace: 'pre-wrap' }
const warning = { color: 'var(--varo-ui-danger-text)', fontSize: '14px' }

export function SettingsPanel({ entries, title = '偏好设置', disabled, loading, error, onChange }: SettingsPanelProps) {
  const blocked = Boolean(loading || disabled || !onChange)
  const ids = new Set<string>()
  return (
    <View className="varo-settings-panel" style={layout} onTap={event => event.stopPropagation()}>
      {title && <Text style={{ fontWeight: 600, fontSize: '18px' }}>{title}</Text>}
      {loading && <Text>正在加载设置…</Text>}
      {error && <Text className="varo-settings-panel__error" style={warning}>{error}</Text>}
      {!entries.length && !loading && !error && <Text>暂无设置项</Text>}
      {entries.map((entry) => {
        const { id, label, description, pending, kind } = entry
        if (!id.trim() || ids.has(id)) { throw new TypeError('SettingsPanel requires unique, non-empty entry IDs') }
        if (!label.trim()) { throw new TypeError('SettingsPanel requires non-empty labels') }
        ids.add(id)
        const locked = Boolean(blocked || entry.disabled || pending)
        function request(value: string | boolean) {
          if (canChangeSetting(entry, value, blocked)) { onChange?.({ id, value }) }
        }
        // Retire queued button events when a row is replaced, locked or accepted.
        const key = JSON.stringify([id, kind, label, description, entry.value, locked])
        return (
          <Fragment key={key}>
            <View className="varo-settings-panel__row" style={row}>
              {kind === 'boolean'
                ? (
                    <VSwitch className="varo-settings-panel__switch" label={label} checked={entry.value} disabled={locked} onChange={request} />
                  )
                : <Text style={labelStyle}>{label}</Text>}
              {kind === 'readonly' && <Text className="varo-settings-panel__value">{entry.value}</Text>}
              {description && <Text style={note}>{description}</Text>}
            </View>
            {kind === 'choice' && (
              <VSelector<string>
                className="varo-settings-panel__choices"
                options={entry.options}
                value={entry.value}
                disabled={locked}
                onChange={request}
              />
            )}
            {pending && <Text className="varo-settings-panel__pending" style={note}>等待确认…</Text>}
            {entry.error && <Text className="varo-settings-panel__entry-error" style={warning}>{entry.error}</Text>}
          </Fragment>
        )
      })}
    </View>
  )
}

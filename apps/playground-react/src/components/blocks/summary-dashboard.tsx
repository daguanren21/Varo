// Generated from registry/blocks/summary-dashboard/react.tsx; edit the Registry source.
import type { SummaryIntent, SummaryMetric, SummaryPeriod, SummaryRow } from './summary-dashboard-actions'
import { Text, View } from '@weapp-vite/react'
import { VButton } from '@varo-ui/react'
import { VStatistic } from '@varo-ui/react'
import { canSelectSummaryPeriod } from './summary-dashboard-actions'

export interface SummaryDashboardProps {
  metrics: readonly SummaryMetric[]
  summaries: readonly SummaryRow[]
  periods: SummaryPeriod[]
  period: string
  title?: string
  loading?: boolean
  disabled?: boolean
  error?: string
  canRetry?: boolean
  onIntent?: (intent: SummaryIntent) => void
}

const stack = { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '12px', lineHeight: 1.5, overflowWrap: 'anywhere' }
const group = { display: 'flex', flexWrap: 'wrap', gap: '8px' }
const choice = { flex: '1 1 30%', minWidth: '72px', maxWidth: '100%', minHeight: '44px', padding: '6px 8px', whiteSpace: 'normal', overflowWrap: 'anywhere' }
const activeChoice = { ...choice, opacity: 1 }
const metricStyle = { flex: '1 1 120px', minWidth: 0 }

function checkIds(rows: readonly { id: string }[], name: string) {
  const ids = new Set<string>()
  for (const { id } of rows) {
    if (!id.trim() || ids.has(id)) { throw new TypeError(`SummaryDashboard requires unique, non-empty ${name} IDs`) }
    ids.add(id)
  }
}

export function SummaryDashboard({
  metrics,
  summaries,
  periods,
  period,
  title = '数据概览',
  loading,
  disabled,
  error,
  canRetry,
  onIntent,
}: SummaryDashboardProps) {
  checkIds(metrics, 'metric')
  checkIds(summaries, 'summary')
  checkIds(periods, 'period')
  const locked = Boolean(loading || disabled || !onIntent)
  const hasError = !!error?.trim()
  function select(id: string) {
    if (canSelectSummaryPeriod(periods, period, id, locked)) { onIntent?.({ action: 'period', id }) }
  }
  return (
    <View className="varo-summary-dashboard" style={stack} onTap={event => event.stopPropagation()}>
      {title && <Text style={{ fontSize: '20px', fontWeight: 600 }}>{title}</Text>}
      {periods.length > 0 && (
        <View className="varo-summary-dashboard__periods" style={group}>
          {periods.map(({ id, label, disabled }) => {
            const selected = id === period
            const blocked = Boolean(locked || disabled || selected)
            return (
              <VButton
                key={JSON.stringify([id, label, period, blocked])}
                className={`varo-summary-dashboard__period varo-active-${selected}`}
                style={selected ? activeChoice : choice}
                variant={selected ? 'solid' : 'outline'}
                disabled={blocked}
                onClick={() => select(id)}
              >
                {label}
              </VButton>
            )
          })}
        </View>
      )}
      {loading && <Text>正在加载概览…</Text>}
      {hasError && (
        <>
          <Text className="varo-summary-dashboard__error" style={{ color: 'var(--varo-ui-danger-text)' }}>{error}</Text>
          {canRetry === true && onIntent && (
            <VButton
              key={JSON.stringify([period, error, locked])}
              className="varo-summary-dashboard__retry"
              variant="outline"
              disabled={locked}
              onClick={() => onIntent({ action: 'retry' })}
            >
              重新加载
            </VButton>
          )}
        </>
      )}
      {!loading && !hasError && !metrics.length && !summaries.length && <Text>暂无汇总数据</Text>}
      {metrics.length > 0 && (
        <View className="varo-summary-dashboard__metrics" style={group}>
          {metrics.map(({ id, label, value, context }) => (
            <VStatistic key={id} title={label} value={value} description={context} style={metricStyle} />
          ))}
        </View>
      )}
      {summaries.map(row => (
        <View key={row.id} className="varo-summary-dashboard__row" style={{ whiteSpace: 'pre-wrap' }}>
          <Text style={{ display: 'block', fontWeight: 600 }}>{row.title}</Text>
          <Text style={{ color: 'var(--varo-ui-text-regular)' }}>{row.detail}</Text>
        </View>
      ))}
    </View>
  )
}

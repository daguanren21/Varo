// Generated from registry/blocks/metrics-chart/react.tsx; edit the Registry source.
import type { MetricsChartIntent, MetricsChartProps } from './metrics-chart-actions'
import { Text, View } from '@weapp-vite/react'
import { VButton } from '@varo-ui/react'
import { chartConfigurationError, chartRows } from './metrics-chart-actions'

const stack = { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '12px', lineHeight: 1.5, overflowWrap: 'anywhere' }
const itemStyle = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }
const track = { width: '100%', height: '12px', background: 'var(--varo-ui-bg)', borderRadius: '4px', overflow: 'hidden' }
const actionStyle = { flex: '1 1 160px', minWidth: 0, maxWidth: '100%', minHeight: '44px', padding: '6px 8px', whiteSpace: 'normal', overflowWrap: 'anywhere' }
const selectedStyle = { ...actionStyle, background: 'var(--varo-ui-primary-soft)', color: 'var(--varo-ui-primary-text)', opacity: 1 }
const errorStyle = { color: 'var(--varo-ui-danger-text)' }
const hint = { fontSize: '13px', color: 'var(--varo-ui-text-regular)' }
const directions: Record<string, string> = { Negative: '负值', Zero: '零值', Positive: '正值' }

export function MetricsChart({
  items = [],
  unit = '',
  selectedId = '',
  title = '指标对比',
  loading,
  busy,
  disabled,
  error,
  onIntent,
}: MetricsChartProps & { onIntent?: (intent: MetricsChartIntent) => void }) {
  const configurationError = chartConfigurationError(items, unit)
  const rows = configurationError ? [] : chartRows(items, unit, selectedId, Boolean(loading || busy || disabled))
  const hasError = !!error?.trim()
  // A sibling can rescale every bar. Retire all native selection targets together.
  const selectionKey = onIntent && rows.length
    ? JSON.stringify([unit, selectedId, rows.map(row => [row.id, row.label, row.value, row.detail, row.locked])])
    : undefined

  return (
    <View className="varo-metrics-chart" style={stack} onTap={event => event.stopPropagation()}>
      {title && <Text style={{ fontSize: '16px', fontWeight: 600 }}>{title}</Text>}
      {rows.length > 0 && <Text style={hint}>条长按数值的绝对值比较</Text>}
      {loading && <Text>正在加载图表…</Text>}
      {busy && <Text>正在切换分类…</Text>}
      {hasError && <Text className="varo-metrics-chart__error" style={errorStyle}>{error}</Text>}
      {configurationError && <Text className="varo-metrics-chart__error" style={errorStyle}>{configurationError}</Text>}
      {!loading && !hasError && !configurationError && !rows.length && <Text>暂无图表数据</Text>}
      {rows.map(row => (
        <View key={row.id} className="varo-metrics-chart__item" style={itemStyle}>
          {onIntent
            ? (
                <VButton
                  key={selectionKey}
                  className="varo-metrics-chart__select"
                  style={row.selected ? selectedStyle : actionStyle}
                  size="sm"
                  variant="text"
                  disabled={row.locked}
                  onClick={row.locked ? undefined : () => onIntent({ action: 'select', id: row.id })}
                >
                  {`${row.selected ? '已选' : '查看'} · ${row.valueText}`}
                </VButton>
              )
            : <Text style={{ fontWeight: 600 }}>{row.valueText}</Text>}
          <Text style={hint}>{directions[row.direction]}</Text>
          <View style={track}>
            <View className="varo-metrics-chart__bar" style={{ ...row.barStyle, height: '100%', background: 'var(--varo-ui-primary)' }} />
          </View>
          {row.selected && (
            <View className="varo-metrics-chart__detail" style={{ width: '100%', whiteSpace: 'pre-wrap' }}>
              <Text style={{ display: 'block', fontWeight: 600 }}>{row.valueText}</Text>
              {row.detail && <Text style={hint}>{row.detail}</Text>}
            </View>
          )}
        </View>
      ))}
    </View>
  )
}

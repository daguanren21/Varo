// Generated from registry/blocks/mobile-operations/react.tsx; edit the Registry source.
import type { MobileOperationsProps, OperationChoice, OperationFilters, OperationRecord, OperationsIntent } from './mobile-operations-actions'
import { Text, View } from '@weapp-vite/react'
import { Fragment } from 'react'
import { VButton } from '@varo-ui/react'
import { VInput } from '@varo-ui/react'
import { operationActions, operationRows, OPERATIONS_DEFAULT_PAGE_SIZE, operationsIntentAllowed, operationsPageError } from './mobile-operations-actions'

const layout = { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '10px', lineHeight: 1.5, overflowWrap: 'anywhere' }
const line = { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px', minWidth: 0 }
const card = { ...line, background: 'var(--varo-ui-surface)', border: '1px solid var(--varo-ui-border)', borderRadius: 'var(--varo-ui-radius)', padding: '12px' }
const detail = { ...layout, padding: '12px', borderLeft: '3px solid var(--varo-ui-primary)', background: 'var(--varo-ui-fill-light)' }
const heading = { fontSize: '16px', fontWeight: 600, minWidth: 0, flex: '1 1 120px' }
const note = { fontSize: '14px', color: 'var(--varo-ui-text-regular)', whiteSpace: 'pre-wrap', minWidth: 0 }
const summary = { ...note, flex: '1 1 120px' }
const header = { ...line, width: '100%' }
const status = { fontSize: '14px', color: 'var(--varo-ui-primary-text)', fontWeight: 600, maxWidth: '100%' }
const warning = { ...note, color: 'var(--varo-ui-danger-text)', width: '100%' }
const button = { minHeight: '44px', minWidth: 0, maxWidth: '100%', padding: '6px 12px', whiteSpace: 'normal', overflowWrap: 'anywhere' }
const current = { ...button, opacity: 1, fontWeight: 600, color: 'var(--varo-ui-primary-text)', background: 'var(--varo-ui-primary-soft)' }
const pageLabel = { ...note, flex: '1 1 94px', textAlign: 'center', fontVariantNumeric: 'tabular-nums' }

type Send = (intent: OperationsIntent) => void

function Details({ item, blocked, send }: { item?: OperationRecord, blocked: boolean, send?: Send }) {
  return (
    <View className="varo-mobile-operations__detail" style={detail}>
      {item
        ? (
            <>
              <Text style={status}>{`${item.title} · ${item.statusLabel}`}</Text>
              <Text style={note}>{item.detail}</Text>
              {item.fields.map(field => (
                <Text key={field.id} className="varo-mobile-operations__field" style={note}>{`${field.label}：${field.value}`}</Text>
              ))}
              {item.busy && <Text style={note}>等待处理结果…</Text>}
              {item.error && <Text style={warning}>{item.error}</Text>}
              {operationActions(item, blocked).map(({ intent, label, locked, reason, key }) => (
                <Fragment key={key}>
                  <VButton
                    className="varo-mobile-operations__action"
                    size="sm"
                    style={button}
                    block
                    variant={intent.kind === 'approve' ? 'solid' : 'outline'}
                    disabled={locked}
                    onClick={() => send?.(intent)}
                  >
                    {label}
                  </VButton>
                  {reason && <Text className="varo-mobile-operations__reason" style={note}>{reason}</Text>}
                </Fragment>
              ))}
              {!item.actions.length && <Text style={note}>此记录没有可用操作</Text>}
            </>
          )
        : <Text className="varo-mobile-operations__unavailable" style={note}>当前页无法查看所选记录</Text>}
      <VButton className="varo-mobile-operations__close" size="sm" variant="text" style={button} disabled={!send} onClick={() => send?.({ type: 'close' })}>
        关闭详情
      </VButton>
    </View>
  )
}

export function MobileOperations(props: MobileOperationsProps & { onIntent?: Send }) {
  const { items, selectedId, filters, page, total, pageSize = OPERATIONS_DEFAULT_PAGE_SIZE, loading, busy, disabled, error, title = 'Operations', onIntent } = props
  const invalid = operationsPageError(items, page, pageSize, total)
  const blocked = Boolean(!onIntent || loading || busy || disabled || error || invalid)
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const selected = !invalid && selectedId ? items.find(item => item.id === selectedId && item.canView === true) : undefined
  const rows = invalid ? [] : operationRows(props, blocked)
  const send: Send | undefined = onIntent && ((intent) => {
    if (operationsIntentAllowed(props, intent)) { onIntent(intent) }
  })

  function filter(key: keyof OperationFilters, value: string) {
    const { search, status, category } = filters
    send?.({ type: 'filter', filters: { search, status, category, [key]: value } })
  }
  function choices(key: 'status' | 'category', options: OperationChoice[]) {
    if (!options.length) { return null }
    return (
      <View style={line}>
        {options.map(({ id, label, disabled }) => {
          const active = filters[key] === id
          const locked = blocked || disabled || active
          return (
            <VButton
              key={JSON.stringify([id, label, locked])}
              className={`varo-mobile-operations__${key}`}
              size="sm"
              style={active ? current : button}
              variant="outline"
              disabled={locked}
              onClick={() => filter(key, id)}
            >
              {label}
            </VButton>
          )
        })}
      </View>
    )
  }

  // Keep the search input alive while its text changes, not the buttons for a previous result page.
  const scope = JSON.stringify([filters.search, filters.status, filters.category, page, total, pageSize, selectedId, blocked])
  return (
    <View className="varo-mobile-operations" style={layout} onTap={event => event.stopPropagation()}>
      {title && <Text style={heading}>{title}</Text>}
      <VInput className="varo-mobile-operations__search" value={filters.search} placeholder="搜索记录" clearable disabled={blocked} onChange={value => filter('search', value)} />
      {loading && <Text style={note}>正在加载记录…</Text>}
      {busy && <Text style={note}>等待处理结果…</Text>}
      {error && <Text style={warning}>{error}</Text>}
      <Fragment key={scope}>
        {choices('status', props.statuses)}
        {choices('category', props.categories)}
        {invalid && <Text className="varo-mobile-operations__configuration-error" style={warning}>{invalid}</Text>}
        {selectedId && !selected && <Details blocked send={send} />}
        {!invalid && !loading && !items.length && <Text className="varo-mobile-operations__empty" style={note}>没有符合条件的记录</Text>}
        {rows.map(row => (
          <Fragment key={row.key}>
            <View className="varo-mobile-operations__row" style={card}>
              <View style={header}>
                <Text style={heading}>{row.title}</Text>
                <Text style={status}>{row.statusLabel}</Text>
              </View>
              <Text style={summary}>{row.summary}</Text>
              {row.error && selected?.id !== row.id && <Text style={warning}>{row.error}</Text>}
              <VButton
                className="varo-mobile-operations__select"
                size="sm"
                style={button}
                variant="outline"
                disabled={row.locked}
                onClick={() => send?.({ type: 'select', id: row.id, revision: row.revision })}
              >
                {selected?.id === row.id ? '已展开' : '查看详情'}
              </VButton>
            </View>
            {selected?.id === row.id && <Details item={selected} blocked={blocked} send={send} />}
          </Fragment>
        ))}
        {!invalid && (
          <View style={line}>
            <VButton className="varo-mobile-operations__prev" style={button} size="sm" variant="outline" disabled={blocked || page === 1} onClick={() => send?.({ type: 'page', page: page - 1 })}>上一页</VButton>
            <Text className="varo-mobile-operations__page" style={pageLabel}>{`${page}/${pages} · 共 ${total} 条`}</Text>
            <VButton className="varo-mobile-operations__next" style={button} size="sm" variant="outline" disabled={blocked || page === pages} onClick={() => send?.({ type: 'page', page: page + 1 })}>下一页</VButton>
          </View>
        )}
      </Fragment>
    </View>
  )
}

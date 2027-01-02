import type { CheckboxGroupInstance } from '@varo-ui/react'
import type { Itinerary } from './itinerary'
import type { SupplyCart } from './supplies'
import {
  VActionSheet,
  VBackTop,
  VBadge,
  VButton,
  VCard,
  VCell,
  VCellGroup,
  VCheckboxGroup,
  VDialogClose,
  VDialogContent,
  VDialogOverlay,
  VDialogRoot,
  VDivider,
  VDrawer,
  VEmpty,
  VForm,
  VFormItem,
  VInput,
  VInputNumber,
  VList,
  VLoading,
  VNavbar,
  VNetworkBar,
  VPagination,
  VPopup,
  VProgress,
  VRadioGroup,
  VSearchbar,
  VSkeleton,
  VSpace,
  VSwitch,
  VTab,
  VTabbar,
  VTabbarItem,
  VTabs,
  VTag,
  VToast,
  VToastRegion,
} from '@varo-ui/react'
import { useReactPage } from '@varo-ui/react/page'
import { Text, View } from '@weapp-vite/react'
import { useMemo, useRef, useState } from 'react'
import { DeviceCheck } from './device'
import { defaultDisplay, DisplaySettings } from './display-settings'
import { ItemGrid } from './item-grid'
import { ItineraryEditor } from './itinerary'
import { PackingKits } from './kits'
import { LockerPractice } from './locker'
import { PackingBoard } from './packing-board'
import { maxTripDays, QuickSetup, travelModes } from './quick-setup'
import { TravelSupplies } from './supplies'
import { WalkPlanner } from './walk'

const essentials = ['身份证件', '手机和充电器', '换洗衣物', '常用药品']
const suggestions = ['折叠雨伞', '保温杯', '耳机', '旅行靠枕', '移动电源', '防晒霜', '纸巾', '太阳镜']
const pageSize = 4

interface Trip {
  destination: string
  itinerary?: Itinerary
  days: number
  mode: string
  items: string[]
  packed: string[]
}

interface ItemLibraryProps {
  items: string[]
  onAdd: (names: readonly string[]) => void
  onBack: () => void
}

function validateItemName(items: readonly string[], name: string) {
  if (!name) { return '请输入物品名称' }
  if (name.length > 24) { return '名称不能超过 24 个字' }
  return !items.includes(name) || '清单中已有该物品'
}

function ItemLibrary({ items, onAdd, onBack }: ItemLibraryProps) {
  const [tab, setTab] = useState<string | number>('suggested')
  const [cart, setCart] = useState<SupplyCart>({})
  const [favoriteIds, setFavoriteIds] = useState<readonly string[]>([])
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [kits, setKits] = useState(false)
  if (kits) {
    return <PackingKits items={items} onAdd={onAdd} onBack={() => setKits(false)} />
  }
  const matches = tab === 'suggested' && query ? suggestions.filter(name => name.includes(query)) : suggestions
  const start = (page - 1) * pageSize

  function search(value: string) {
    setQuery(value.trim())
    setPage(1)
  }

  function validateName(value: unknown) {
    return validateItemName(items, String(value ?? '').trim())
  }

  return (
    <>
      <VNavbar title="添加物品" leftArrow leftText="清单" onClickLeft={onBack} rightText="选套装" onClickRight={() => setKits(true)} />
      <VTabs className="trip-tabs" type="card" active={tab} onChange={setTab}>
        <VTab name="suggested" title="常用物品" />
        <VTab name="supplies" title="出行补给" />
        <VTab name="custom" title="自定义" />
      </VTabs>
      {tab === 'supplies'
        ? (
            <TravelSupplies cart={cart} setCart={setCart} favoriteIds={favoriteIds} setFavoriteIds={setFavoriteIds} />
          )
        : tab === 'custom'
          ? (
              <VCard>
                <VForm
                  initialValues={{ name: '' }}
                  validateOnChange
                  onSubmit={({ values }) => {
                    onAdd([values.name.trim()])
                    onBack()
                  }}
                >
                  {({ submit, submitting }) => (
                    <>
                      <VFormItem<string> name="name" label="物品名称" rules={validateName}>
                        {({ value, onChange, disabled, invalid }) => (
                          <VInput
                            value={value ?? ''}
                            onChange={onChange}
                            onConfirm={submit}
                            confirmType="done"
                            ariaLabel="物品名称"
                            placeholder="例如：相机电池"
                            clearable
                            maxLength={24}
                            showWordLimit
                            disabled={disabled}
                            invalid={invalid}
                          />
                        )}
                      </VFormItem>
                      <VButton block onClick={submit} loading={submitting}>加入清单</VButton>
                    </>
                  )}
                </VForm>
              </VCard>
            )
          : (
              <>
                <VSearchbar
                  placeholder="搜索常用物品"
                  inputAriaLabel="搜索常用物品"
                  confirmType="search"
                  maxLength={24}
                  defaultValue={query}
                  onSearch={search}
                  onClear={() => search('')}
                />
                {matches.length === 0 && (
                  <VEmpty description="没有找到，可切换到自定义添加">
                    <VButton variant="outline" size="sm" onClick={() => setTab('custom')}>自定义添加</VButton>
                  </VEmpty>
                )}
                {matches.length > 0 && (
                  <VCellGroup className="trip-suggestions" title="物品库" desc={`共 ${matches.length} 件`}>
                    {matches.slice(start, start + pageSize).map(name => (
                      <VCell
                        key={name}
                        className="trip-suggestion"
                        title={name}
                        center
                        desc={items.includes(name)
                          ? <VTag>已添加</VTag>
                          : <VButton size="sm" variant="outline" onClick={() => onAdd([name])}>添加</VButton>}
                      />
                    ))}
                  </VCellGroup>
                )}
                {matches.length > pageSize && (
                  <VPagination value={page} pageCount={Math.ceil(matches.length / pageSize)} onChange={setPage} />
                )}
              </>
            )}
    </>
  )
}

type TripPanel = 'menu' | 'summary' | 'missing' | 'device' | 'display' | 'quick' | 'board' | 'grid' | 'reset'

interface TripPanelProps {
  panel: Exclude<TripPanel, 'device' | 'display' | 'quick' | 'board' | 'grid'>
  trip: Trip
  onPanel: (panel: TripPanel | null) => void
  onReset: () => void
}

function TripManagement({ panel, trip, onPanel, onReset }: TripPanelProps) {
  const { destination, mode, days, items, packed } = trip
  const close = () => onPanel(null)
  if (panel === 'menu') {
    return (
      <VActionSheet<TripPanel | 'saved'>
        className="trip-menu"
        visible
        title="管理清单"
        actions={[
          { name: '行程摘要', value: 'summary' },
          { name: '查看未备齐物品', value: 'missing', disabled: packed.length === items.length },
          { name: '窗口与交互', value: 'device' },
          { name: '已保存清单', value: 'saved', disabled: typeof wx.navigateTo !== 'function' },
          { name: '显示设置', value: 'display' },
          { name: '快速设置', value: 'quick' },
          { name: '打包看板', value: 'board' },
          { name: '物品明细', value: 'grid' },
          { name: '重置勾选', value: 'reset', disabled: !packed.length },
        ]}
        cancelText="取消"
        onSelect={({ item }) => {
          if (item.value === 'saved') {
            close()
            wx.navigateTo({
              url: '/pages/saved/index',
              fail: () => wx.showToast({ title: '无法打开已保存清单', icon: 'none' }),
            })
          }
          else if (item.value) { onPanel(item.value) }
        }}
        onClose={(reason) => { if (reason !== 'select') { close() } }}
      />
    )
  }
  if (panel === 'summary') {
    return (
      <VPopup visible position="center" closeable round onClose={close}>
        <View className="trip-panel">
          <Text className="trip-title">行程摘要</Text>
          <Text>{destination.trim() || '未填写目的地'}</Text>
          <Text>{`${mode} · ${days} 天 · 已备齐 ${packed.length}/${items.length} 件`}</Text>
        </View>
      </VPopup>
    )
  }
  if (panel === 'missing') {
    return (
      <VDrawer open placement="bottom" round safeAreaInsetBottom closeable onClose={close}>
        <View className="trip-panel">
          <Text className="trip-title">未备齐物品</Text>
          {items.filter(item => !packed.includes(item)).map(item => <Text key={item}>{item}</Text>)}
        </View>
      </VDrawer>
    )
  }
  return (
    <VDialogRoot
      open
      onOpenChange={(_, details) => {
        if (details.reason === 'outside-press') { details.cancel() }
      }}
      onClose={close}
    >
      <VDialogOverlay />
      <VDialogContent>
        <View className="trip-panel">
          <Text className="trip-title">重置勾选？</Text>
          <Text>{`清除 ${packed.length} 件物品的勾选，保留物品和行程。`}</Text>
        </View>
        <View className="trip-confirm">
          <VDialogClose>取消</VDialogClose>
          <VDialogClose className="trip-reset" onClick={onReset}>确认重置</VDialogClose>
        </View>
      </VDialogContent>
    </VDialogRoot>
  )
}

export function TripChecklist() {
  const { query } = useReactPage()
  const [trip, setTrip] = useState<Trip>({ destination: '', days: 2, mode: '高铁', items: essentials, packed: [] })
  const [screen, setScreen] = useState<string | number>(() => {
    const initial = query.screen
    return initial === 'itinerary' || initial === 'locker' || initial === 'library' || initial === 'walk' ? initial : 'checklist'
  })
  const [display, setDisplay] = useState(defaultDisplay)
  const { expanded, pendingOnly, summary } = display
  const packing = useRef<CheckboxGroupInstance>(null)
  const [saving, setSaving] = useState(false)
  const [panel, setPanel] = useState<TripPanel | null>(query.screen === 'device' || query.screen === 'advanced' ? 'device' : null)
  const [receipt, setReceipt] = useState<{ trip: Trip, type: 'success' | 'danger', message: string }>()
  const { destination, days, mode, items, packed } = trip
  const remaining = items.length - packed.length
  const shown = useMemo(() => {
    const excluded = pendingOnly ? new Set(packed) : undefined
    const options = []
    for (const item of items) {
      if (excluded?.has(item)) { continue }
      options.push({ value: item, label: item })
      if (!expanded && options.length === pageSize) { break }
    }
    return options
  }, [expanded, items, packed, pendingOnly])
  const hidden = (pendingOnly ? remaining : items.length) - shown.length

  if (panel === 'device') {
    return <DeviceCheck initialExamples={query.screen === 'advanced'} onBack={() => setPanel(null)} />
  }
  if (panel === 'grid') {
    return (
      <ItemGrid
        items={items}
        packed={packed}
        pageSize={pageSize}
        onBack={() => setPanel(null)}
        onRename={(index, name) => {
          const previous = items[index]
          if (previous === name) { return '名称没有变化' }
          const result = validateItemName(items, name)
          if (result !== true) { return result }
          const names = items.slice()
          names[index] = name
          const checked = packed.includes(previous) ? packed.map(item => item === previous ? name : item) : packed
          setTrip(current => ({ ...current, items: names, packed: checked }))
        }}
      />
    )
  }
  if (panel === 'board') {
    return (
      <PackingBoard
        items={items}
        packed={packed}
        pageSize={pageSize}
        onBack={() => setPanel(null)}
        onApply={(next) => {
          setTrip(current => ({ ...current, packed: next }))
          setPanel(null)
        }}
      />
    )
  }
  if (panel === 'quick') {
    return (
      <QuickSetup
        initial={trip}
        pendingOnly={pendingOnly}
        onBack={() => setPanel(null)}
        onApply={(next, filter) => {
          if (next.destination !== destination || next.days !== days || next.mode !== mode) {
            setTrip(current => ({ ...current, ...next }))
          }
          if (filter !== pendingOnly) { setDisplay(current => ({ ...current, pendingOnly: filter })) }
          setPanel(null)
        }}
      />
    )
  }
  if (panel === 'display') {
    return (
      <DisplaySettings
        initial={display}
        pageSize={pageSize}
        total={items.length}
        packed={packed.length}
        onBack={() => setPanel(null)}
        onApply={(next) => {
          setDisplay(next)
          setPanel(null)
        }}
      />
    )
  }

  const navigation = (
    <VTabbar fixed safeAreaInsetBottom value={screen} onChange={setScreen}>
      <VTabbarItem name="checklist">我的清单</VTabbarItem>
      <VTabbarItem name="itinerary">行程设置</VTabbarItem>
      <VTabbarItem name="locker">寄存演练</VTabbarItem>
      <VTabbarItem name="library">添加物品</VTabbarItem>
    </VTabbar>
  )
  if (screen === 'walk') {
    return (
      <>
        <WalkPlanner onBack={() => setScreen('checklist')} />
        {navigation}
      </>
    )
  }
  if (screen === 'locker') {
    return (
      <>
        <LockerPractice onBack={() => setScreen('checklist')} />
        {navigation}
      </>
    )
  }
  if (screen === 'itinerary') {
    return (
      <>
        <ItineraryEditor
          initial={trip.itinerary}
          onBack={() => setScreen('checklist')}
          onApply={(itinerary) => {
            if (trip.itinerary !== itinerary) { setTrip(current => ({ ...current, itinerary })) }
            setScreen('checklist')
          }}
        />
        {navigation}
      </>
    )
  }
  if (screen === 'library') {
    return (
      <>
        <ItemLibrary
          items={items}
          onBack={() => setScreen('checklist')}
          onAdd={names => setTrip((current) => {
            const additions = names.filter(name => !current.items.includes(name))
            return additions.length ? { ...current, items: [...current.items, ...additions] } : current
          })}
        />
        {navigation}
      </>
    )
  }

  function save() {
    if (typeof wx.setStorage !== 'function') {
      setReceipt({ trip, type: 'danger', message: '当前环境不支持本机存储' })
      return
    }
    setSaving(true)
    setReceipt(undefined)
    wx.setStorage({
      key: 'varo-trip',
      data: trip,
      success: () => setReceipt({ trip, type: 'success', message: '已保存到本机' }),
      fail: () => setReceipt({ trip, type: 'danger', message: '保存失败，请重试' }),
      complete: () => setSaving(false),
    })
  }

  return (
    <>
      <VNetworkBar
        className="trip-network"
        offlineText="当前离线，仍可编辑清单并保存到本机"
        action={(
          <VButton className="trip-network-details" variant="text" size="sm" onClick={() => setPanel('device')}>
            查看状态
          </VButton>
        )}
      />
      <VCard className="trip-header">
        <VSpace align="center" justify="space-between">
          <Text className="trip-title">准备出发</Text>
          <VButton className="trip-walk" variant="text" size="sm" onClick={() => setScreen('walk')}>杭州漫步</VButton>
          <VButton className="trip-manage" variant="text" size="sm" onClick={() => setPanel('menu')}>管理</VButton>
        </VSpace>
        {summary.some(part => part !== 'progress') && (
          <VSpace align="center" gap={8}>
            {summary.includes('mode') && <VTag tone="primary" variant="solid">{mode}</VTag>}
            {summary.includes('days') && <Text>{`${days} 天行程`}</Text>}
            {summary.includes('remaining') && <VBadge content={remaining} showZero />}
          </VSpace>
        )}
        {trip.itinerary && (
          <Text className="trip-itinerary">
            {[trip.itinerary.purpose, `${trip.itinerary.people} 人`, trip.itinerary.city, trip.itinerary.date, trip.itinerary.time].filter(Boolean).join(' · ')}
          </Text>
        )}
        {summary.includes('progress') && <VProgress percentage={Math.round(packed.length / items.length * 100)} />}
      </VCard>
      <VInput placeholder="目的地" value={destination} onChange={value => setTrip(current => ({ ...current, destination: value }))} />
      <View className="trip-field">
        <Text>出行天数</Text>
        <VInputNumber min={1} max={maxTripDays} value={days} onChange={value => setTrip(current => ({ ...current, days: value }))} />
      </View>
      <VRadioGroup
        direction="horizontal"
        shape="button"
        options={travelModes}
        value={mode}
        onChange={mode => setTrip(current => ({ ...current, mode }))}
      />
      <VDivider>随身物品</VDivider>
      <VCell
        center
        title="只看未备齐"
        subTitle={`还差 ${remaining} 件`}
        desc={<VSwitch checked={pendingOnly} onChange={value => setDisplay(current => ({ ...current, pendingOnly: value }))} />}
      />
      <VList
        className="trip-list"
        immediate={false}
        autoLoad={false}
        finished={hidden === 0}
        finishedText=""
        loadText={`查看其余 ${hidden} 件`}
        onLoad={() => setDisplay(current => ({ ...current, expanded: true }))}
      >
        {shown.length
          ? (
              <>
                <VCheckboxGroup<string>
                  ref={packing}
                  value={packed}
                  options={shown}
                  selectAllLabel={`全选当前 ${shown.length} 件`}
                  onChange={next => setTrip(current => ({ ...current, packed: next }))}
                />
                <VButton className="trip-reverse" variant="text" size="sm" onClick={() => packing.current?.reverse()}>
                  反选
                </VButton>
              </>
            )
          : <Text className="trip-note">已全部备齐</Text>}
      </VList>
      {!panel && <VBackTop className="trip-back-top" threshold={180} bottom={86} />}
      <View className="trip-footer">
        <VButton className="trip-save" block disabled={!destination.trim() || saving} onClick={save}>
          {saving ? <VLoading>正在保存</VLoading> : '保存清单'}
        </VButton>
        {(saving || receipt?.trip === trip) && (
          <VSkeleton className="trip-receipt" loading={saving} rows={1} title={false}>
            {receipt && (
              <VToastRegion inline>
                <VToast visible type={receipt.type} message={receipt.message} closeable onClose={() => setReceipt(undefined)} />
              </VToastRegion>
            )}
          </VSkeleton>
        )}
      </View>
      {navigation}
      {panel && (
        <TripManagement
          panel={panel}
          trip={trip}
          onPanel={setPanel}
          onReset={() => setTrip(current => ({ ...current, packed: [] }))}
        />
      )}
    </>
  )
}

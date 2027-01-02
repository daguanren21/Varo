import { VCard, VCell, VCellGroup, VList, VNavbar, VProgress, VResult, VTag } from '@varo-ui/react'
import { usePullDownRefresh } from '@varo-ui/react/page'
import { Text, View } from '@weapp-vite/react'
import { useState } from 'react'

const batchSize = 6

interface SavedTrip {
  destination: string
  items: string[]
  packed: Set<string>
}

const feedback = {
  empty: { status: 'info', title: '还没有保存记录', description: '请先在清单页保存随身物品。' },
  invalid: { status: 'warning', title: '清单格式不正确', description: '请返回清单页核对物品后重新保存。' },
  unavailable: { status: 'error', title: '无法读取本机清单', description: '请重试，或返回清单页继续编辑。' },
} as const

function readTrip(): SavedTrip | keyof typeof feedback {
  let value: unknown
  try { value = wx.getStorageSync('varo-trip') }
  catch { return 'unavailable' }
  if (value == null || value === '') { return 'empty' }
  if (typeof value !== 'object' || !('destination' in value) || typeof value.destination !== 'string' || !value.destination.trim()
    || !('items' in value) || !Array.isArray(value.items) || !value.items.length
    || !('packed' in value) || !Array.isArray(value.packed)) { return 'invalid' }
  const names = new Set<string>()
  for (const item of value.items) {
    if (typeof item !== 'string' || !item.trim() || names.has(item)) { return 'invalid' }
    names.add(item)
  }
  const packed = new Set<string>()
  for (const item of value.packed) {
    if (!names.has(item) || packed.has(item)) { return 'invalid' }
    packed.add(item)
  }
  return { destination: value.destination, items: value.items, packed }
}

function back() {
  if (getCurrentPages().length > 1) { wx.navigateBack() }
  else { wx.redirectTo({ url: '/pages/index/index' }) }
}

export function SavedChecklist() {
  const [trip, setTrip] = useState(readTrip)
  const [limit, setLimit] = useState(batchSize)
  function refresh() {
    setTrip(readTrip())
    setLimit(batchSize)
  }
  usePullDownRefresh(refresh)
  const navigation = <VNavbar title="已保存清单" leftArrow leftText="清单" onClickLeft={back} rightText="刷新" onClickRight={refresh} />
  if (typeof trip === 'string') {
    const edit = { text: '返回清单页', onClick: back }
    const retry = { text: '重新读取', onClick: refresh }
    const failed = trip === 'unavailable'
    return (
      <>
        {navigation}
        <VResult
          {...feedback[trip]}
          className="saved-summary"
          primary={failed ? retry : edit}
          secondary={failed ? edit : trip === 'invalid' ? retry : undefined}
        />
      </>
    )
  }
  const { items, packed, destination } = trip
  const count = Math.min(limit, items.length)
  return (
    <>
      {navigation}
      <VCard className="saved-summary">
        <View className="saved-heading">
          <Text className="trip-title">{destination}</Text>
          <Text className="saved-count">{`已备齐 ${packed.size}/${items.length} 件`}</Text>
        </View>
        <VProgress percentage={packed.size / items.length * 100} showText={false} />
        <Text className="saved-note">仅显示上次保存的内容，下拉重新读取</Text>
      </VCard>
      <VList
        autoLoad="page"
        immediate={false}
        dataLength={count}
        finished={count === items.length}
        finishedText="已显示全部物品"
        loadText={`再看 ${Math.min(batchSize, items.length - count)} 件`}
        onLoad={() => setLimit(count + batchSize)}
      >
        <VCellGroup title="随身物品" desc={`已显示 ${count}/${items.length} 件`}>
          {Array.from({ length: count }, (_, index) => {
            const item = items[index]
            const ready = packed.has(item)
            return (
              <VCell
                className="saved-item"
                key={item}
                title={item}
                center
                desc={ready ? <VTag tone="success" variant="solid">已备齐</VTag> : <VTag>待准备</VTag>}
              />
            )
          })}
        </VCellGroup>
      </VList>
    </>
  )
}

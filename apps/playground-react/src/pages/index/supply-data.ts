import type { AddressListItem } from '@varo-ui/react'

export interface SupplyDestination extends AddressListItem {
  shipping: number
  removable?: boolean
}

export const delivery = { shipping: 300, actionText: '配送费 3 元' }
export const initialDestinations: readonly SupplyDestination[] = [
  {
    id: 'station',
    shipping: 0,
    actionText: '自提免运费',
    editDisabled: true,
    name: '出行人甲',
    phone: '000-0000-0001',
    detail: '示例车站 · 南广场自提柜',
  },
  {
    ...delivery,
    id: 'hotel',
    name: '出行人乙',
    phone: '000-0000-0002',
    detail: '示例酒店 · 大堂服务台',
  },
]

export const offers = [
  { id: 'light', title: '轻装补给券', amount: 200, minimum: 1000, owned: true },
  { id: 'group', title: '结伴出行券', amount: 500, minimum: 2000, owned: false },
]

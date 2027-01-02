// Generated from registry/blocks/product-list/product-list.types.ts; edit the Registry source.
export interface ProductListItemData {
  badge?: string
  description?: string
  id: string
  image?: string
  inventory?: number
  name: string
  price: number
}

export interface ProductListAction {
  index: number
  item: ProductListItemData
}

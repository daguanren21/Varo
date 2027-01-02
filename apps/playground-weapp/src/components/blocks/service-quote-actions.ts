export interface QuoteAddon {
  id: string
  title: string
  detail: string
  price: number
}

export interface ServiceQuoteIntent {
  action: 'toggle-addon' | 'book'
  addonId?: string
  total: number
}

export function calculateQuoteTotal(
  basePrice: number,
  addons: readonly QuoteAddon[],
  selectedAddonIds: readonly string[],
): number {
  const selected = new Set(selectedAddonIds)
  const addonSum = addons.reduce((sum, addon) => sum + (selected.has(addon.id) ? Math.max(0, addon.price) : 0), 0)
  return Math.round((Math.max(0, basePrice) + addonSum) * 100) / 100
}

export function toggleQuoteAddon(selectedAddonIds: readonly string[], addonId: string): string[] {
  if (selectedAddonIds.includes(addonId)) {
    return selectedAddonIds.filter(id => id !== addonId)
  }
  return [...selectedAddonIds, addonId]
}

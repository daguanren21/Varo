// Generated from registry/utils/layout-utils/layout-utils.ts; edit the Registry source.
export type SizeValue = number | string
export type PairSizeValue = SizeValue | [SizeValue, SizeValue]

export function normalizeSize(value: SizeValue | undefined) {
  if (value == null || value === '') {
    return undefined
  }

  return typeof value === 'number' ? `${value}px` : value
}

export function normalizeGutter(value: SizeValue | undefined): string {
  if (typeof value === 'string') {
    const size = value.trim()
    if (/^(?:\d+(?:\.\d+)?|\.\d+)(?:[a-z]+|%)$/i.test(size) || /^(?:var|calc|clamp|min|max)\(.+\)$/.test(size)) {
      return size
    }
  }
  const pixels = Number(value)
  return Number.isFinite(pixels) && pixels > 0 ? `${pixels}px` : '0px'
}

export function normalizePairSize(value: PairSizeValue | undefined) {
  if (Array.isArray(value)) {
    return [normalizeSize(value[0]), normalizeSize(value[1])] as const
  }

  const normalized = normalizeSize(value)
  return [normalized, normalized] as const
}

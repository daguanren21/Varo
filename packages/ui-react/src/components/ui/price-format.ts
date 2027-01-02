// Generated from registry/components/price/price-format.ts; edit the Registry source.
export type PriceFormat = (
  | { price: number | string, cents?: never }
  | { cents: number | string, price?: never }
) & {
  digits?: number
  thousands?: boolean
}

function increment(value: string) {
  let i = value.length - 1
  while (i >= 0 && value[i] === '9') { i-- }
  if (i < 0) { return `1${'0'.repeat(value.length)}` }
  return value.slice(0, i) + String.fromCharCode(value.charCodeAt(i) + 1) + '0'.repeat(value.length - i - 1)
}

function groupThousands(integer: string) {
  const first = integer.length % 3 || 3
  let result = integer.slice(0, first)
  for (let i = first; i < integer.length; i += 3) {
    result += `,${integer.slice(i, i + 3)}`
  }
  return result
}

export function formatPrice({ price, cents, digits = 2, thousands }: PriceFormat) {
  const minor = cents !== undefined
  if ((price !== undefined) === minor) {
    throw new TypeError('VPrice requires exactly one of price or cents')
  }
  if (!Number.isInteger(digits) || digits < 0 || digits > 20) {
    throw new RangeError('VPrice digits must be an integer from 0 to 20')
  }

  const value = minor ? cents : price
  if (typeof value === 'number') {
    if (minor && !Number.isSafeInteger(value)) { throw new RangeError('VPrice numeric cents must be a safe integer') }
    if (!Number.isFinite(value) || Math.abs(value) > Number.MAX_SAFE_INTEGER) {
      throw new RangeError('VPrice numeric price must be finite and within the safe integer range')
    }
  }
  // Only numbers can have an exponent, always negative within the safe integer limit.
  const parts = typeof value === 'number' || typeof value === 'string'
    ? /^([+-]?)(\d+)(?:\.(\d+))?(?:e-(\d+))?$/.exec(String(value))
    : null
  if (!parts || (minor && parts[3]) || (typeof value === 'string' && parts[4])) {
    throw new TypeError('VPrice requires a decimal price or integer cents')
  }
  const [, sign, whole, fraction = '', exponent] = parts
  const shift = minor ? 2 : exponent ? Number(exponent) : 0
  const coefficient = whole + fraction.slice(0, digits + 1)
  // Round the unsigned coefficient at the first discarded digit, before applying the sign.
  const cut = whole.length - shift + digits
  let kept = cut > 0 ? coefficient.slice(0, cut).padEnd(cut, '0') : ''
  if (cut >= 0 && cut < coefficient.length && coefficient[cut] >= '5') {
    kept = increment(kept)
  }
  const magnitude = kept.replace(/^0+/, '')
  const padded = magnitude.padStart(digits + 1, '0')
  const integer = padded.slice(0, padded.length - digits)
  return {
    sign: sign === '-' && magnitude ? '-' : '',
    integer: thousands ? groupThousands(integer) : integer,
    decimal: digits ? `.${padded.slice(-digits)}` : '',
  }
}

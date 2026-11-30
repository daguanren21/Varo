export function catalogKey(value: unknown): string {
  if (value === null || typeof value === 'string' || typeof value === 'boolean' || Number.isFinite(value)) {
    return JSON.stringify(value)
  }
  if (Array.isArray(value)) { return `[${value.map(catalogKey).join(',')}]` }
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>
    return `{${Object.keys(record).sort().map(key => `${JSON.stringify(key)}:${catalogKey(record[key])}`).join(',')}}`
  }
  throw new Error('Expected a JSON-compatible catalog')
}

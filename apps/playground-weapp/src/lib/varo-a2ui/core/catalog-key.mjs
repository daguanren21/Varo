export function catalogKey(value) {
  if (value === null || typeof value === 'string' || typeof value === 'boolean' || Number.isFinite(value)) {
    return JSON.stringify(value)
  }
  if (Array.isArray(value)) { return `[${value.map(catalogKey).join(',')}]` }
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${catalogKey(value[key])}`).join(',')}}`
  }
  throw new Error('Expected a JSON-compatible catalog')
}

export function deepCopyJson(value) {
  if (value === undefined) { return value }
  return JSON.parse(JSON.stringify(value))
}

export function deepFreeze(value) {
  if (typeof value === 'object' && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value)
    for (const child of Object.values(value)) { deepFreeze(child) }
  }
  return value
}

export function frozenJson(value) {
  if (typeof value !== 'object' || value === null || Object.isFrozen(value)) { return value }
  return deepFreeze(deepCopyJson(value))
}

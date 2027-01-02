// Generated from registry/components/icon/icon-paths.ts; edit the Registry source.
export type IconTone = 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'muted'

interface IconPath {
  readonly d: string
  readonly filled?: true
}

type IconPaths = readonly IconPath[]

const hasOwn = Object.prototype.hasOwnProperty
const CHEVRON_DOWN = [{ d: 'm6 9 6 6 6-6' }] as const satisfies IconPaths
const CHEVRON_LEFT = [{ d: 'm15 18-6-6 6-6' }] as const satisfies IconPaths
const CHEVRON_RIGHT = [{ d: 'm9 18 6-6-6-6' }] as const satisfies IconPaths
const CHEVRON_UP = [{ d: 'm18 15-6-6-6 6' }] as const satisfies IconPaths

const ICON_PATHS_BY_NAME = {
  'back': CHEVRON_LEFT,
  'cart': [
    { d: 'M2 3h3l2.5 12h11L21 7H6' },
    { d: 'M10 19a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Zm9 0a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z', filled: true },
  ],
  'check': [{ d: 'm5 12 4 4 10-9' }],
  'chevron-down': CHEVRON_DOWN,
  'chevron-left': CHEVRON_LEFT,
  'chevron-right': CHEVRON_RIGHT,
  'chevron-up': CHEVRON_UP,
  'chevronDown': CHEVRON_DOWN,
  'chevronLeft': CHEVRON_LEFT,
  'chevronRight': CHEVRON_RIGHT,
  'chevronsLeft': [{ d: 'm13 17-5-5 5-5M19 17l-5-5 5-5' }],
  'chevronsRight': [{ d: 'm5 7 5 5-5 5M11 7l5 5-5 5' }],
  'chevronUp': CHEVRON_UP,
  'close': [{ d: 'M18 6 6 18M6 6l12 12' }],
  'danger': [
    { d: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z' },
    { d: 'm15 9-6 6m0-6 6 6' },
  ],
  'dot': [{ d: 'M12 7a5 5 0 1 0 0 10 5 5 0 1 0 0-10Z', filled: true }],
  'info': [
    { d: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z' },
    { d: 'M12 11v5m0-8h.01' },
  ],
  'location': [
    { d: 'M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z' },
    { d: 'M14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z' },
  ],
  'menu': [{ d: 'M4 6h16M4 12h16M4 18h16' }],
  'minus': [{ d: 'M5 12h14' }],
  'more': [{
    d: 'M5 10.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3Zm7 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3Zm7 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3Z',
    filled: true,
  }],
  'plus': [{ d: 'M12 5v14M5 12h14' }],
  'share': [{ d: 'M12 15V3m-5 5 5-5 5 5M5 12H3v9h18v-9h-2' }],
  'search': [
    { d: 'M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z' },
    { d: 'm20 20-4-4' },
  ],
  'smartphone': [
    { d: 'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z' },
    { d: 'M12 18h.01' },
  ],
  'success': [
    { d: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z' },
    { d: 'm8 12 2.5 2.5L16 9' },
  ],
  'warning': [
    { d: 'M10.3 4.2 2.5 18a2 2 0 0 0 1.7 3h15.6a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0Z' },
    { d: 'M12 9v4m0 4h.01' },
  ],
} as const satisfies Record<string, IconPaths>

export type IconName = keyof typeof ICON_PATHS_BY_NAME

export function iconPaths(name: string): IconPaths | undefined {
  return hasOwn.call(ICON_PATHS_BY_NAME, name) ? ICON_PATHS_BY_NAME[name as IconName] : undefined
}

export function iconMask(name: string) {
  const paths = iconPaths(name)
  if (!paths) { return }
  const body = paths.map(path => `<path d="${path.d}"${path.filled ? ' fill="black" stroke="none"' : ''}/>`).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}

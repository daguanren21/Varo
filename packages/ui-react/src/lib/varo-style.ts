// Generated from registry/utils/cn/react-style.ts; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'

type HostStyle = MiniProgramHostProps['style']

// The host concatenates declarations. Only the explicit style prop accepts CSS lists.
export function cssValue(value: string | undefined, fallback = '') {
  return !value || /[;{}\\"']|\/\*|url\s*\(/i.test(value) ? fallback : value
}

export function cssSize(value: number | string, fallback: number) {
  if (typeof value === 'string') { return cssValue(value, `${fallback}px`) }
  return `${Number.isFinite(value) ? Math.max(0, value) : fallback}px`
}

export function mergeStyle(base: Record<string, string>, style?: HostStyle): HostStyle {
  if (!style) { return base }
  if (typeof style === 'string') {
    return Object.entries(base).map(([name, value]) => `${name}:${value};`).join('') + style
  }
  return { ...base, ...style }
}

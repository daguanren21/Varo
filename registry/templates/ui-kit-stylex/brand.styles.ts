import type { ClassValue } from '../../lib/cn'
import * as stylex from 'weapp-stylex'
import { cn } from '../../lib/cn'

export type BrandScheme = 'light' | 'dark' | 'system'
export type BrandTone = 'primary' | 'quiet'

const day = { primary: '#075985', onPrimary: '#ffffff', quiet: '#e0f2fe', onQuiet: '#0c4a6e' }
const night = { primary: '#7dd3fc', onPrimary: '#082f49', quiet: '#0c4a6e', onQuiet: '#e0f2fe' }
const prefersDark = '@media (prefers-color-scheme: dark)'

const brand = stylex.create({
  base: {
    display: 'inline-flex',
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingInline: 16,
    fontWeight: 600,
    borderRadius: 12,
    borderWidth: 0,
    lineHeight: 1.5,
  },
  primary: { backgroundColor: day.primary, color: day.onPrimary },
  quiet: { backgroundColor: day.quiet, color: day.onQuiet },
  darkPrimary: { backgroundColor: night.primary, color: night.onPrimary },
  darkQuiet: { backgroundColor: night.quiet, color: night.onQuiet },
  systemPrimary: {
    backgroundColor: { default: day.primary, [prefersDark]: night.primary },
    color: { default: day.onPrimary, [prefersDark]: night.onPrimary },
  },
  systemQuiet: {
    backgroundColor: { default: day.quiet, [prefersDark]: night.quiet },
    color: { default: day.onQuiet, [prefersDark]: night.onQuiet },
  },
  disabled: { opacity: 0.5 },
})

function brandTone(tone?: BrandTone, scheme?: BrandScheme) {
  const quiet = tone === 'quiet'
  if (scheme === 'system') { return quiet ? brand.systemQuiet : brand.systemPrimary }
  if (scheme === 'dark') { return quiet ? brand.darkQuiet : brand.darkPrimary }
  return quiet ? brand.quiet : brand.primary
}

export function brandClasses(tone: BrandTone | undefined, scheme: BrandScheme | undefined, disabled: boolean, className?: ClassValue) {
  const sx = stylex.props(brand.base, brandTone(tone, scheme), disabled && brand.disabled)
  return cn('brand-button', sx.className, className)
}

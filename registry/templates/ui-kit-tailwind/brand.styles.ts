import type { ClassValue } from '../../lib/cn'
import { cn } from '../../lib/cn'

export type BrandScheme = 'light' | 'dark' | 'system'
export type BrandTone = 'primary' | 'quiet'

const day = {
  primary: 'bg-brand-primary text-brand-on-primary',
  quiet: 'bg-brand-quiet text-brand-on-quiet',
}
const night = {
  primary: 'bg-brand-night-primary text-brand-night-on-primary',
  quiet: 'bg-brand-night-quiet text-brand-night-on-quiet',
}

export function brandClasses(tone: BrandTone | undefined, scheme: BrandScheme | undefined, disabled: boolean, className?: ClassValue) {
  const palette = scheme === 'dark' ? night : day
  return cn(
    'brand-button inline-flex min-h-11 items-center justify-center rounded-xl border-0 px-4 font-semibold leading-normal',
    tone === 'quiet' ? palette.quiet : palette.primary,
    scheme === 'system' && 'brand-system',
    disabled && 'opacity-50',
    className,
  )
}

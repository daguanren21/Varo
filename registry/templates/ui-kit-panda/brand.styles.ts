import type { ClassValue } from '../../lib/cn'
import { css } from '#styled-system/css'
import { cn } from '../../lib/cn'

export type BrandScheme = 'light' | 'dark' | 'system'
export type BrandTone = 'primary' | 'quiet'

const base = css({
  display: 'inline-flex',
  minHeight: '44px',
  alignItems: 'center',
  justifyContent: 'center',
  paddingInline: '16px',
  fontWeight: 600,
  borderRadius: '12px',
  borderWidth: '0',
  lineHeight: '1.5',
})
const disabledClass = css({ opacity: 0.5 })

const primary = css.raw({ backgroundColor: '#075985', color: '#ffffff' })
const quiet = css.raw({ backgroundColor: '#e0f2fe', color: '#0c4a6e' })
const darkPrimary = css.raw({ backgroundColor: '#7dd3fc', color: '#082f49' })
const darkQuiet = css.raw({ backgroundColor: '#0c4a6e', color: '#e0f2fe' })

const day = { primary: css(primary), quiet: css(quiet) }
const night = { primary: css(darkPrimary), quiet: css(darkQuiet) }
const system = {
  primary: css({ ...primary, _osDark: { ...darkPrimary } }),
  quiet: css({ ...quiet, _osDark: { ...darkQuiet } }),
}

export function brandClasses(tone: BrandTone | undefined, scheme: BrandScheme | undefined, disabled: boolean, className?: ClassValue) {
  const palette = scheme === 'system' ? system : scheme === 'dark' ? night : day
  return cn('brand-button', base, tone === 'quiet' ? palette.quiet : palette.primary, disabled && disabledClass, className)
}

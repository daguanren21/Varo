import { css } from '#styled-system/css'

export const brand = {
  base: css({
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    paddingInline: 'calc(var(--brand-space) * 4)',
    fontWeight: 600,
    borderRadius: 'var(--brand-radius)',
    lineHeight: '1.5',
  }),
  sm: css({ minHeight: 'calc(var(--brand-space) * 9)' }),
  md: css({ minHeight: 'calc(var(--brand-space) * 11)' }),
  lg: css({ minHeight: 'calc(var(--brand-space) * 13)' }),
  solid: css({ borderWidth: '0' }),
  disabled: css({ opacity: 0.5 }),
}

const day = { primary: '#075985', onPrimary: '#ffffff', quiet: '#e0f2fe', onQuiet: '#0c4a6e' }
const night = { primary: '#7dd3fc', onPrimary: '#082f49', quiet: '#0c4a6e', onQuiet: '#e0f2fe' }

const primary = css.raw({ backgroundColor: day.primary, color: day.onPrimary })
const quiet = css.raw({ backgroundColor: day.quiet, color: day.onQuiet })
const darkPrimary = css.raw({ backgroundColor: night.primary, color: night.onPrimary })
const darkQuiet = css.raw({ backgroundColor: night.quiet, color: night.onQuiet })

export const light = {
  primary: css(primary),
  quiet: css(quiet),
  outlinePrimary: css({ color: day.primary }),
  outlineQuiet: css({ color: day.onQuiet }),
}

export const dark = {
  primary: css(darkPrimary),
  quiet: css(darkQuiet),
  outlinePrimary: css({ color: night.primary }),
  outlineQuiet: css({ color: night.onQuiet }),
}

export const system = {
  primary: css({ ...primary, _osDark: { ...darkPrimary } }),
  quiet: css({ ...quiet, _osDark: { ...darkQuiet } }),
  outlinePrimary: css({ color: day.primary, _osDark: { color: night.primary } }),
  outlineQuiet: css({ color: day.onQuiet, _osDark: { color: night.onQuiet } }),
}

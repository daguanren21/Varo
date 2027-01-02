import * as stylex from 'weapp-stylex'

const day = { primary: '#075985', onPrimary: '#ffffff', quiet: '#e0f2fe', onQuiet: '#0c4a6e' }
const night = { primary: '#7dd3fc', onPrimary: '#082f49', quiet: '#0c4a6e', onQuiet: '#e0f2fe' }
const prefersDark = '@media (prefers-color-scheme: dark)'

const styles = stylex.create({
  base: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    paddingInline: 'calc(var(--brand-space) * 4)',
    fontWeight: 600,
    borderRadius: 'var(--brand-radius)',
    lineHeight: 1.5,
  },
  sm: { minHeight: 'calc(var(--brand-space) * 9)' },
  md: { minHeight: 'calc(var(--brand-space) * 11)' },
  lg: { minHeight: 'calc(var(--brand-space) * 13)' },
  solid: { borderWidth: 0 },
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
  outlinePrimary: { color: day.primary },
  outlineQuiet: { color: day.onQuiet },
  darkOutlinePrimary: { color: night.primary },
  darkOutlineQuiet: { color: night.onQuiet },
  systemOutlinePrimary: { color: { default: day.primary, [prefersDark]: night.primary } },
  systemOutlineQuiet: { color: { default: day.onQuiet, [prefersDark]: night.onQuiet } },
  disabled: { opacity: 0.5 },
})

export const brand = {
  base: stylex.props(styles.base).className,
  sm: stylex.props(styles.sm).className,
  md: stylex.props(styles.md).className,
  lg: stylex.props(styles.lg).className,
  solid: stylex.props(styles.solid).className,
  disabled: stylex.props(styles.disabled).className,
}

export const light = {
  primary: stylex.props(styles.primary).className,
  quiet: stylex.props(styles.quiet).className,
  outlinePrimary: stylex.props(styles.outlinePrimary).className,
  outlineQuiet: stylex.props(styles.outlineQuiet).className,
}

export const dark = {
  primary: stylex.props(styles.darkPrimary).className,
  quiet: stylex.props(styles.darkQuiet).className,
  outlinePrimary: stylex.props(styles.darkOutlinePrimary).className,
  outlineQuiet: stylex.props(styles.darkOutlineQuiet).className,
}

export const system = {
  primary: stylex.props(styles.systemPrimary).className,
  quiet: stylex.props(styles.systemQuiet).className,
  outlinePrimary: stylex.props(styles.systemOutlinePrimary).className,
  outlineQuiet: stylex.props(styles.systemOutlineQuiet).className,
}

import * as stylex from 'weapp-stylex'

export type BrandScheme = 'light' | 'dark' | 'system'
export type BrandTone = 'primary' | 'quiet'

// Keep foregrounds paired with the fill they were chosen for (Linear Indigo day / night).
const day = { primary: '#4f46e5', onPrimary: '#ffffff', quiet: '#eef2ff', onQuiet: '#3730a3' }
const night = { primary: '#818cf8', onPrimary: '#0f0e24', quiet: '#1e1b4b', onQuiet: '#e0e7ff' }
const prefersDark = '@media (prefers-color-scheme: dark)'

export const brand = stylex.create({
  base: { borderRadius: 12, borderWidth: 0, lineHeight: 1.5 },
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

export function brandTone(tone?: BrandTone, scheme?: BrandScheme) {
  const quiet = tone === 'quiet'
  if (scheme === 'system') { return quiet ? brand.systemQuiet : brand.systemPrimary }
  if (scheme === 'dark') { return quiet ? brand.darkQuiet : brand.darkPrimary }
  return quiet ? brand.quiet : brand.primary
}

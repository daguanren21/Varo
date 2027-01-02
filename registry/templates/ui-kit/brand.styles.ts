import * as stylex from 'weapp-stylex'

export const brand = stylex.create({
  base: { borderRadius: 12, borderWidth: 0, lineHeight: 1.5 },
  primary: { backgroundColor: '#075985', color: '#ffffff' },
  quiet: { backgroundColor: '#e0f2fe', color: '#0c4a6e' },
  disabled: { opacity: 0.5 },
})

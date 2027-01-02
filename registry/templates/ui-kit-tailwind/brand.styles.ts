export const brand = {
  base: 'inline-flex items-center justify-center rounded-xl px-4 font-semibold leading-normal',
  sm: 'min-h-9',
  md: 'min-h-11',
  lg: 'min-h-13',
  solid: 'border-0',
  disabled: 'opacity-50',
}

export const light = {
  primary: 'bg-brand-primary text-brand-on-primary',
  quiet: 'bg-brand-quiet text-brand-on-quiet',
  outlinePrimary: 'text-brand-primary',
  outlineQuiet: 'text-brand-on-quiet',
}

export const dark = {
  primary: 'bg-brand-night-primary text-brand-night-on-primary',
  quiet: 'bg-brand-night-quiet text-brand-night-on-quiet',
  outlinePrimary: 'text-brand-night-primary',
  outlineQuiet: 'text-brand-night-on-quiet',
}

export const system = {
  primary: [light.primary, 'brand-system'],
  quiet: [light.quiet, 'brand-system'],
  outlinePrimary: [light.outlinePrimary, 'brand-system'],
  outlineQuiet: [light.outlineQuiet, 'brand-system'],
}

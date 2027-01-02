import type { VariantProps } from '../../lib/variants'
import { createRecipe } from '../../lib/variants'
import { brand, dark, light, system } from './brand.styles'

export const brandRecipe = createRecipe({
  slots: { root: ['brand-button', brand.base], label: 'brand-button__label' },
  variants: {
    size: { sm: { root: brand.sm }, md: { root: brand.md }, lg: { root: brand.lg } },
    variant: { solid: { root: brand.solid }, outline: 'brand-button--outline' },
    tone: { primary: '', quiet: '' },
    scheme: { light: '', dark: '', system: '' },
    disabled: { true: { root: brand.disabled } },
  },
  defaultVariants: { size: 'md', variant: 'solid', tone: 'primary', scheme: 'light' },
  compoundVariants: [
    { when: { variant: 'solid', tone: 'primary', scheme: 'light' }, classes: { root: light.primary } },
    { when: { variant: 'solid', tone: 'primary', scheme: 'dark' }, classes: { root: dark.primary } },
    { when: { variant: 'solid', tone: 'primary', scheme: 'system' }, classes: { root: system.primary } },
    { when: { variant: 'solid', tone: 'quiet', scheme: 'light' }, classes: { root: light.quiet } },
    { when: { variant: 'solid', tone: 'quiet', scheme: 'dark' }, classes: { root: dark.quiet } },
    { when: { variant: 'solid', tone: 'quiet', scheme: 'system' }, classes: { root: system.quiet } },
    { when: { variant: 'outline', tone: 'primary', scheme: 'light' }, classes: { root: light.outlinePrimary } },
    { when: { variant: 'outline', tone: 'primary', scheme: 'dark' }, classes: { root: dark.outlinePrimary } },
    { when: { variant: 'outline', tone: 'primary', scheme: 'system' }, classes: { root: system.outlinePrimary } },
    { when: { variant: 'outline', tone: 'quiet', scheme: 'light' }, classes: { root: light.outlineQuiet } },
    { when: { variant: 'outline', tone: 'quiet', scheme: 'dark' }, classes: { root: dark.outlineQuiet } },
    { when: { variant: 'outline', tone: 'quiet', scheme: 'system' }, classes: { root: system.outlineQuiet } },
    {
      when: { size: 'lg', variant: 'solid', tone: 'primary' },
      classes: { label: 'brand-button__label--emphasis' },
    },
  ],
})

export type BrandVariants = VariantProps<typeof brandRecipe>

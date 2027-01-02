// Generated from registry/components/badge/badge.variants.ts; edit the Registry source.
import { createRecipe } from '../../lib/variants'

export const badgeRecipe = createRecipe({
  slots: { root: 'varo-badge', content: 'varo-badge__content' },
  variants: {
    tone: {
      default: 'varo-tone-default',
      primary: 'varo-tone-primary',
      success: 'varo-tone-success',
      warning: 'varo-tone-warning',
      danger: 'varo-tone-danger',
    },
    variant: {
      solid: 'varo-variant-solid',
      soft: 'varo-variant-soft',
      outline: 'varo-variant-outline',
    },
    size: { sm: 'varo-size-sm', md: 'varo-size-md', lg: 'varo-size-lg' },
    dot: { true: 'varo-dot-true' },
  },
  defaultVariants: { tone: 'danger', variant: 'solid', size: 'md', dot: false },
})

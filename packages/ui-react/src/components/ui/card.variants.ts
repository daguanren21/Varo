// Generated from registry/components/card/card.variants.ts; edit the Registry source.
import { createRecipe } from '../../lib/variants'

export const cardRecipe = createRecipe({
  slots: {
    root: 'varo-card',
    header: 'varo-card__header',
    title: 'varo-card__title',
    description: 'varo-card__description',
    content: 'varo-card__content',
    footer: 'varo-card__footer',
  },
  variants: {
    variant: {
      default: 'varo-card--default',
      outline: 'varo-card--outline',
      elevated: 'varo-card--elevated',
      muted: 'varo-card--muted',
    },
    size: { sm: 'varo-size-sm', md: 'varo-size-md', lg: 'varo-size-lg' },
    padding: { true: 'varo-card--padded' },
    interactive: { true: 'varo-card--interactive' },
  },
  defaultVariants: { variant: 'default', size: 'md', padding: true, interactive: false },
  compoundVariants: [
    { when: { padding: true, size: 'sm' }, classes: { root: 'varo-card--padded-sm' } },
    { when: { padding: true, size: 'lg' }, classes: { root: 'varo-card--padded-lg' } },
  ],
})

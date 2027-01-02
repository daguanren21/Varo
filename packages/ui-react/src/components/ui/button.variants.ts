// Generated from registry/components/button/button.variants.ts; edit the Registry source.
import { createRecipe } from '../../lib/variants'

// Each host keeps its existing state class names; the parts and style rules are shared.
export function createButtonRecipe(state: (key: string, value: string | boolean) => string, rootClass?: string) {
  return createRecipe({
    slots: {
      root: ['varo-button', rootClass],
      label: 'varo-button__label',
      icon: 'varo-button__icon',
      loadingIcon: 'varo-button__loading-icon',
    },
    variants: {
      size: { sm: state('size', 'sm'), md: state('size', 'md'), lg: state('size', 'lg') },
      variant: {
        solid: state('variant', 'solid'),
        outline: state('variant', 'outline'),
        ghost: state('variant', 'ghost'),
        text: state('variant', 'text'),
      },
      tone: {
        default: state('tone', 'default'),
        primary: state('tone', 'primary'),
        success: state('tone', 'success'),
        warning: state('tone', 'warning'),
        danger: state('tone', 'danger'),
        info: state('tone', 'info'),
      },
      shape: {
        default: state('shape', 'default'),
        square: state('shape', 'square'),
        round: state('shape', 'round'),
      },
      plain: { true: state('plain', true) },
      hairline: { true: state('hairline', true) },
      block: { true: state('block', true), false: state('block', false) },
      loading: { true: state('loading', true), false: state('loading', false) },
      disabled: { true: state('disabled', true), false: state('disabled', false) },
    },
    defaultVariants: { size: 'md', variant: 'solid', tone: 'primary', shape: 'default', block: false },
    compoundVariants: [
      { when: { variant: 'text', tone: 'default' }, classes: 'varo-button--ink-default' },
      { when: { variant: 'text', tone: 'success' }, classes: 'varo-button--ink-success' },
      { when: { variant: 'text', tone: 'warning' }, classes: 'varo-button--ink-warning' },
      { when: { variant: 'text', tone: 'danger' }, classes: 'varo-button--ink-danger' },
      { when: { variant: 'text', tone: 'info' }, classes: 'varo-button--ink-info' },
    ],
  })
}

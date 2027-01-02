// Generated from registry/components/switch/switch.variants.ts; edit the Registry source.
import { createRecipe } from '../../lib/variants'

export const switchRecipe = createRecipe({
  slots: {
    root: 'varo-switch',
    track: 'varo-switch__track',
    thumb: 'varo-switch__thumb',
    spinner: 'varo-switch__spinner',
    label: 'varo-switch__label',
  },
  variants: {
    size: { sm: 'varo-size-sm', md: 'varo-size-md', lg: 'varo-size-lg' },
    tone: { primary: 'varo-tone-primary', success: 'varo-tone-success', danger: 'varo-tone-danger' },
    checked: { true: 'varo-state-checked', false: 'varo-state-unchecked' },
    disabled: { true: 'varo-disabled-true' },
    loading: { true: 'varo-loading-true', false: 'varo-loading-false' },
    readonly: { true: 'varo-readonly-true', false: 'varo-readonly-false' },
    interactive: { true: 'varo-interactive-true', false: 'varo-interactive-false' },
    labeled: { true: 'varo-switch--labeled' },
  },
  defaultVariants: { size: 'md', tone: 'primary' },
  compoundVariants: [
    { when: { checked: true, tone: 'success' }, classes: { track: 'varo-switch__track--success' } },
    { when: { checked: true, tone: 'danger' }, classes: { track: 'varo-switch__track--danger' } },
  ],
})

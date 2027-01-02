// Generated from registry/components/input/input.variants.ts; edit the Registry source.
import { createRecipe } from '../../lib/variants'

// React aligns the native control directly; Vue and Wevu expose alignment on the root.
export function createInputRecipe(state: (key: string, value: string | boolean) => string | { control: string }, rootClass?: string) {
  return createRecipe({
    slots: {
      root: ['varo-input', rootClass],
      label: 'varo-input__label',
      body: 'varo-input__body',
      prefix: 'varo-input__prefix',
      control: 'varo-input__control',
      clear: 'varo-input__clear',
      wordLimit: 'varo-input__word-limit',
      suffix: 'varo-input__suffix',
      error: 'varo-input__error',
    },
    variants: {
      size: { sm: state('size', 'sm'), md: state('size', 'md'), lg: state('size', 'lg') },
      variant: {
        outline: state('variant', 'outline'),
        filled: state('variant', 'filled'),
        underline: state('variant', 'underline'),
      },
      align: { left: state('align', 'left'), center: state('align', 'center'), right: state('align', 'right') },
      disabled: { true: state('disabled', true), false: state('disabled', false) },
      invalid: { true: state('invalid', true), false: state('invalid', false) },
      readonly: { true: state('readonly', true), false: state('readonly', false) },
      focused: { true: state('focused', true), false: state('focused', false) },
      clearable: { true: state('clearable', true) },
    },
    defaultVariants: { size: 'md', variant: 'outline' },
    compoundVariants: [
      { when: { variant: 'underline', focused: true }, classes: { body: 'varo-input__body--line-focus' } },
    ],
  })
}

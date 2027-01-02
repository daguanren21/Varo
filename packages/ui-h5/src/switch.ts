// Generated from registry/components/switch/switch.ts; edit the Registry source.
import type { PropType } from 'vue'
import type { ClassValue } from './lib/cn'
import type { SlotClasses, VariantProps } from './lib/variants'
import { defineComponent, h } from 'vue'
import { SwitchRoot, SwitchThumb } from '@varo/primitives-h5'
import { switchRecipe } from './switch.variants'
import './styles/varo.css'
import './styles/varo-switch.css'

type SwitchVariants = VariantProps<typeof switchRecipe>
export type SwitchSize = NonNullable<SwitchVariants['size']>

export const VSwitch = defineComponent({
  name: 'VSwitch',
  inheritAttrs: false,
  props: {
    classNames: Object as PropType<Omit<SlotClasses<typeof switchRecipe>, 'label'>>,
    modelValue: { type: Boolean, default: false },
    disabled: Boolean,
    loading: Boolean,
    readonly: Boolean,
    size: {
      type: String as PropType<SwitchSize>,
      default: 'md',
    },
    tone: {
      type: String as PropType<NonNullable<SwitchVariants['tone']>>,
      default: 'primary',
    },
  },
  emits: ['update:modelValue', 'change'],
  setup(props, { attrs, emit }) {
    function update(value: boolean) {
      emit('update:modelValue', value)
      emit('change', value)
    }

    return () => {
      const classes = switchRecipe({
        size: props.size,
        tone: props.tone,
        checked: props.modelValue,
        disabled: props.disabled,
        loading: props.loading,
        readonly: props.readonly,
      }, props.classNames, attrs.class as ClassValue)

      return h(
        SwitchRoot,
        {
          ...attrs,
          'aria-readonly': props.readonly || undefined,
          'class': classes.root,
          'checked': props.modelValue,
          'data-size': props.size,
          'data-tone': props.tone,
          'disabled': props.disabled,
          'loading': props.loading,
          'readonly': props.readonly,
          'onUpdate:checked': update,
        },
        {
          default: () => [
            h('span', { class: classes.track }, [
              h(SwitchThumb, { as: 'span', class: classes.thumb }, {
                default: () => props.loading
                  ? h('span', { 'class': classes.spinner, 'aria-hidden': 'true' })
                  : null,
              }),
            ]),
          ],
        },
      )
    }
  },
})

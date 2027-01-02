// Generated from registry/components/button/button.ts; edit the Registry source.
import type { PropType, StyleValue } from 'vue'
import type { ClassValue } from './lib/cn'
import type { SlotClasses, VariantProps } from './lib/variants'
import type { PressableSize, PressableVariant } from '@varo/primitives-h5'
import { createVariantClass } from '@varo-ui/headless'
import { contrastSafeForeground } from '@varo-ui/theme'
import { computed, defineComponent, h } from 'vue'
import { cn } from './lib/cn'
import { ButtonRoot } from '@varo/primitives-h5'
import { createButtonRecipe } from './button.variants'
import './styles/varo.css'
import './styles/varo-button.css'

const buttonRecipe = createButtonRecipe((key, value) => createVariantClass('', { [key]: value }))
type ButtonVariants = VariantProps<typeof buttonRecipe>
type ButtonIconPosition = 'left' | 'right'
type ButtonNativeType = 'button' | 'submit' | 'reset'

export const VButton = defineComponent({
  name: 'VButton',
  inheritAttrs: false,
  props: {
    classNames: Object as PropType<SlotClasses<typeof buttonRecipe>>,
    disabled: Boolean,
    loading: Boolean,
    size: {
      type: String as PropType<PressableSize>,
      default: 'md',
    },
    variant: {
      type: String as PropType<PressableVariant>,
      default: 'solid',
    },
    tone: {
      type: String as PropType<NonNullable<ButtonVariants['tone']>>,
      default: 'primary',
    },
    shape: {
      type: String as PropType<NonNullable<ButtonVariants['shape']>>,
      default: 'default',
    },
    plain: Boolean,
    hairline: Boolean,
    block: Boolean,
    icon: {
      type: String,
      default: undefined,
    },
    iconPosition: {
      type: String as PropType<ButtonIconPosition>,
      default: 'left',
    },
    loadingText: {
      type: String,
      default: undefined,
    },
    color: {
      type: String,
      default: undefined,
    },
    foregroundColor: {
      type: String,
      default: undefined,
    },
    nativeType: {
      type: String as PropType<ButtonNativeType>,
      default: undefined,
    },
  },
  setup(props, { slots, attrs }) {
    const visualVariant = computed<PressableVariant>(() => (props.plain ? 'outline' : props.variant))
    const classes = computed(() =>
      buttonRecipe({
        size: props.size,
        variant: visualVariant.value,
        tone: props.tone,
        shape: props.shape,
        plain: props.plain,
        hairline: props.hairline,
        block: props.block,
        loading: props.loading,
        disabled: props.disabled,
      }, props.classNames),
    )
    const customColorStyle = computed<Record<string, string> | undefined>(() => {
      if (!props.color) {
        return undefined
      }

      const base = {
        '--varo-button-color': props.color,
      }

      if (visualVariant.value === 'solid') {
        return {
          ...base,
          background: props.color,
          borderColor: props.color,
          color: props.foregroundColor ?? contrastSafeForeground(props.color),
        }
      }

      return {
        ...base,
        borderColor: visualVariant.value === 'text' ? 'transparent' : props.color,
        color: props.color,
      }
    })

    function renderIcon() {
      const icon = slots.icon?.() ?? (props.icon ? [props.icon] : [])

      if (icon.length === 0) {
        return []
      }

      return [
        h(
          'span',
          {
            'class': classes.value.icon,
            'data-position': props.iconPosition,
            'aria-hidden': slots.icon ? undefined : 'true',
          },
          icon,
        ),
      ]
    }

    function renderContent() {
      const children = props.loading && props.loadingText ? [props.loadingText] : slots.default?.() ?? []
      const content = children.length
        ? [h('span', { class: classes.value.label }, children)]
        : children

      if (!props.loading) {
        const icon = renderIcon()
        return props.iconPosition === 'right' ? [...content, ...icon] : [...icon, ...content]
      }

      return [
        h('span', {
          'class': classes.value.loadingIcon,
          'aria-hidden': 'true',
        }),
        ...content,
      ]
    }

    return () =>
      h(
        ButtonRoot,
        {
          ...attrs,
          'disabled': props.disabled,
          'loading': props.loading,
          'nativeType': props.nativeType,
          'size': props.size,
          'variant': visualVariant.value,
          'class': cn(classes.value.root, attrs.class as ClassValue),
          'style': [attrs.style as StyleValue, customColorStyle.value],
          'data-tone': props.tone,
          'data-shape': props.shape,
          'data-plain': String(props.plain),
          'data-hairline': String(props.hairline),
          'data-block': String(props.block),
        },
        {
          default: renderContent,
        },
      )
  },
})

// Generated from registry/components/badge/badge.ts; edit the Registry source.
import type { PropType } from 'vue'
import type { SlotClasses, VariantProps } from './lib/variants'
import { computed, defineComponent, h, normalizeClass } from 'vue'
import { badgeRecipe } from './badge.variants'
import './styles/varo.css'
import './styles/varo-badge.css'

type BadgeVariants = Required<VariantProps<typeof badgeRecipe>>
export type BadgeTone = BadgeVariants['tone']
export type BadgeVariant = BadgeVariants['variant']

export const VBadge = defineComponent({
  name: 'VBadge',
  inheritAttrs: false,
  props: {
    classNames: Object as PropType<SlotClasses<typeof badgeRecipe>>,
    content: {
      type: [Number, String],
      default: undefined,
    },
    dot: Boolean,
    max: {
      type: Number,
      default: 99,
    },
    showZero: Boolean,
    size: { type: String as PropType<BadgeVariants['size']>, default: 'md' },
    tone: {
      type: String as PropType<BadgeTone>,
      default: 'danger',
    },
    variant: {
      type: String as PropType<BadgeVariant>,
      default: 'solid',
    },
  },
  setup(props, { attrs, slots }) {
    const displayContent = computed(() => {
      if (props.dot) { return '' }
      if (typeof props.content === 'number' && props.content > props.max) { return `${props.max}+` }
      return props.content
    })
    const visible = computed(() =>
      props.dot || displayContent.value === undefined || displayContent.value === null
        ? props.dot || Boolean(slots.default)
        : props.showZero || displayContent.value !== 0,
    )

    return () => {
      if (!visible.value) { return null }
      const classes = badgeRecipe({
        dot: props.dot,
        size: props.size,
        tone: props.tone,
        variant: props.variant,
      }, props.classNames, normalizeClass(attrs.class))
      const content = slots.default?.() ?? displayContent.value
      return h('span', {
        ...attrs,
        'class': classes.root,
        'role': 'status',
        'data-dot': String(props.dot),
        'data-size': props.size,
        'data-tone': props.tone,
        'data-variant': props.variant,
      }, props.dot ? content : h('span', { class: classes.content }, content))
    }
  },
})

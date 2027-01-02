// Generated from registry/components/card/card.ts; edit the Registry source.
import type { InjectionKey, PropType } from 'vue'
import type { SlotClasses, VariantProps } from './lib/variants'
import { computed, defineComponent, h, inject, normalizeClass, provide } from 'vue'
import { cn } from './lib/cn'
import { ButtonRoot } from '@varo/primitives-h5'
import { cardRecipe } from './card.variants'
import './styles/varo.css'
import './styles/varo-card.css'

type CardVariants = Required<VariantProps<typeof cardRecipe>>
type CardPart = Exclude<keyof SlotClasses<typeof cardRecipe>, 'root'>
export type CardVariant = CardVariants['variant']

const standaloneClasses = computed(() => cardRecipe({}))
const cardClassesKey: InjectionKey<typeof standaloneClasses> = Symbol('varo-card')

export const VCard = defineComponent({
  name: 'VCard',
  inheritAttrs: false,
  props: {
    as: { type: String, default: 'section' },
    classNames: Object as PropType<SlotClasses<typeof cardRecipe>>,
    interactive: Boolean,
    padding: { type: Boolean, default: true },
    size: { type: String as PropType<CardVariants['size']>, default: 'md' },
    variant: { type: String as PropType<CardVariant>, default: 'default' },
  },
  setup(props, { attrs, slots }) {
    const classes = computed(() => cardRecipe({
      interactive: props.interactive,
      padding: props.padding,
      size: props.size,
      variant: props.variant,
    }, props.classNames))
    provide(cardClassesKey, classes)

    return () => {
      const rootAttrs = {
        ...attrs,
        'class': cn(classes.value.root, normalizeClass(attrs.class)),
        'data-interactive': String(props.interactive),
        'data-size': props.size,
        'data-variant': props.variant,
      }
      return props.interactive
        ? h(ButtonRoot, { ...rootAttrs, as: props.as, size: props.size }, slots.default)
        : h(props.as, rootAttrs, slots.default?.())
    }
  },
})

function createCardPart(name: string, part: CardPart, defaultAs: string) {
  return defineComponent({
    name,
    inheritAttrs: false,
    props: { as: { type: String, default: defaultAs } },
    setup(props, { attrs, slots }) {
      const classes = inject(cardClassesKey, standaloneClasses)
      return () => h(props.as, {
        ...attrs,
        class: cn(classes.value[part], normalizeClass(attrs.class)),
      }, slots.default?.())
    },
  })
}

export const VCardHeader = createCardPart('VCardHeader', 'header', 'header')
export const VCardTitle = createCardPart('VCardTitle', 'title', 'h3')
export const VCardDescription = createCardPart('VCardDescription', 'description', 'p')
export const VCardContent = createCardPart('VCardContent', 'content', 'div')
export const VCardFooter = createCardPart('VCardFooter', 'footer', 'footer')

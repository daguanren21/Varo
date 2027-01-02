// Generated from registry/components/icon/icon.ts; edit the Registry source.
import type { PropType, StyleValue } from 'vue'
import type { IconTone } from './icon-paths'
import { computed, defineComponent, h } from 'vue'
import { iconPaths } from './icon-paths'
import './styles/varo.css'
import './styles/varo-icon.css'

export type { IconName, IconTone } from './icon-paths'

function renderBuiltInIcon(name: string) {
  const paths = iconPaths(name)
  if (!paths) {
    return null
  }

  return h(
    'svg',
    {
      'aria-hidden': 'true',
      'fill': 'none',
      'focusable': 'false',
      'height': '100%',
      'stroke': 'currentColor',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'stroke-width': 2,
      'viewBox': '0 0 24 24',
      'width': '100%',
    },
    paths.map((path, index) =>
      h('path', {
        d: path.d,
        fill: path.filled ? 'currentColor' : undefined,
        key: index,
        stroke: path.filled ? 'none' : undefined,
      }),
    ),
  )
}

export const VIcon = defineComponent({
  name: 'VIcon',
  props: {
    color: String,
    label: String,
    name: {
      type: String,
      required: true,
    },
    size: {
      type: [Number, String],
      default: 16,
    },
    spin: Boolean,
    tone: {
      type: String as PropType<IconTone>,
      default: 'default',
    },
  },
  setup(props, { attrs, slots }) {
    const dimension = computed(() => {
      const value = props.size ?? 16
      return typeof value === 'number' || /^\d+(?:\.\d+)?$/.test(value) ? `${value}px` : value
    })
    const style = computed<StyleValue>(() => ({
      color: props.color,
      fontSize: dimension.value,
      height: dimension.value,
      width: dimension.value,
    }))

    return () =>
      h(
        'span',
        {
          ...attrs,
          'class': ['varo-icon', attrs.class],
          'style': [style.value, attrs.style as StyleValue],
          'role': props.label ? 'img' : undefined,
          'aria-hidden': props.label ? undefined : 'true',
          'aria-label': props.label,
          'data-name': props.name,
          'data-spin': String(props.spin),
          'data-tone': props.tone,
        },
        slots.default?.() ?? renderBuiltInIcon(props.name) ?? [],
      )
  },
})

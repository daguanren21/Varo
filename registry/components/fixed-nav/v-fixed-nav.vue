<script setup lang="ts">
import type { FixedNavItem } from './fixed-nav.types'
import { computed, shallowRef, watchEffect } from 'wevu'

interface FixedNavRow {
  key: string
  text: string
  icon?: string
  badge: string | null
  ariaLabel: string
}

interface FixedNavTapEvent {
  currentTarget?: { dataset?: { index?: number | string, rowToken?: string } }
}

defineOptions({
  properties: {
    visible: { type: null, value: null },
  },
})

const props = withDefaults(
  defineProps<{
    activeText?: string
    defaultVisible?: boolean
    navList?: FixedNavItem[]
    position?: 'left' | 'right'
    visible?: boolean
  }>(),
  {
    activeText: '导航',
    defaultVisible: false,
    navList: () => [],
    position: 'right',
    visible: undefined,
  },
)

const emit = defineEmits<{
  'select': [payload: [item: FixedNavItem, index: number]]
  'update:visible': [visible: boolean]
  'visibleChange': [visible: boolean]
}>()

const localVisible = shallowRef(props.defaultVisible)
const open = computed(() => props.visible ?? localVisible.value)
const dataVisible = computed(() => String(open.value))
const list = shallowRef<{ token: string, rows: FixedNavRow[] }>({ token: '', rows: [] })
const listStyle = computed(() => `--varo-fixed-nav-item-count: ${list.value.rows.length}`)
let revision = 0

// A tap queued by the native view must not resolve an index against a newer list.
watchEffect(() => {
  if (!open.value) { return }

  const token = `list:${++revision}`
  const rows = props.navList.map(({ id, text, icon, num }, index) => {
    const badge = num == null ? null : String(num)
    return {
      key: id == null ? `${token}:${index}` : `${typeof id}:${id}`,
      text,
      icon,
      badge,
      ariaLabel: badge ? `${text} ${badge}` : text,
    }
  })
  list.value = { token, rows }
}, { flush: 'sync' })

function toggle() {
  const visible = !open.value
  if (props.visible == null) {
    localVisible.value = visible
  }
  emit('update:visible', visible)
  emit('visibleChange', visible)
}

function select(event: unknown) {
  const dataset = (event as FixedNavTapEvent).currentTarget?.dataset
  if (!open.value || dataset?.rowToken !== list.value.token) { return }

  const index = Number(dataset.index)
  const item = props.navList[index]
  if (item) {
    emit('select', [item, index])
  }
}
</script>

<template>
  <view class="varo-fixed-nav" :data-position="props.position" :data-visible="dataVisible">
    <button class="varo-fixed-nav__trigger" :aria-expanded="open" @click="toggle">
      {{ props.activeText }}
    </button>
    <scroll-view
      v-if="open"
      class="varo-fixed-nav__list"
      role="group"
      :aria-label="props.activeText"
      :style="listStyle"
      scroll-y
    >
      <button
        v-for="(row, index) in list.rows"
        :key="row.key"
        class="varo-fixed-nav__item"
        :aria-label="row.ariaLabel"
        :data-index="index"
        :data-row-token="list.token"
        @click="select"
      >
        <text v-if="row.icon" class="varo-fixed-nav__icon" aria-hidden="true">
          {{ row.icon }}
        </text>
        <text class="varo-fixed-nav__text">
          {{ row.text }}
        </text>
        <text v-if="row.badge != null" class="varo-fixed-nav__badge">
          {{ row.badge }}
        </text>
      </button>
    </scroll-view>
  </view>
</template>

<json lang="jsonc">
{
  "component": true,
  "styleIsolation": "apply-shared"
}
</json>

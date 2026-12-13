<script setup lang="ts">
import type { FixedNavItem } from '../../components/ui/fixed-nav.types'
import { computed, shallowRef } from 'wevu'
import DocsDemoPage from '../../components/DocsDemoPage.vue'
import VButton from '../../components/ui/v-button.vue'
import VFixedNav from '../../components/ui/v-fixed-nav.vue'
import { useDocsDemo } from '../../lib/docs-demo'

const { en, theme } = useDocsDemo('fixed-nav')
const visible = shallowRef(false)
const position = shallowRef<'left' | 'right'>('right')
const selected = shallowRef('')

const copy = computed(() => en.value
  ? {
      title: 'Quick navigation',
      description: 'Open the floating menu to choose a shortcut.',
      trigger: 'Quick actions',
      moveLeft: 'Move to left',
      moveRight: 'Move to right',
      selection: 'Selected shortcut',
      orders: 'Orders',
      messages: 'Messages',
      help: 'Help',
    }
  : {
      title: '悬浮导航',
      description: '展开悬浮菜单，选择一项快捷操作。',
      trigger: '快捷操作',
      moveLeft: '移到左侧',
      moveRight: '移到右侧',
      selection: '所选操作',
      orders: '订单',
      messages: '消息',
      help: '帮助',
    })
const navList = computed<FixedNavItem[]>(() => [
  { id: 'orders', text: copy.value.orders },
  { id: 'messages', text: copy.value.messages, num: 2 },
  { id: 'help', text: copy.value.help, num: 0 },
])
const moveLabel = computed(() => position.value === 'right' ? copy.value.moveLeft : copy.value.moveRight)

function move() {
  position.value = position.value === 'right' ? 'left' : 'right'
}

function selectItem([item]: [FixedNavItem, number]) {
  selected.value = item.text
  visible.value = false
}
</script>

<template>
  <DocsDemoPage component="fixed-nav" :theme="theme">
    <view class="docs-demo__stack box-border min-h-[360px] content-start p-4" data-docs-case="quick-navigation">
      <text class="docs-demo__heading">
        {{ copy.title }}
      </text>
      <text class="docs-demo__muted">
        {{ copy.description }}
      </text>
      <view>
        <VButton variant="outline" size="sm" @click="move">
          {{ moveLabel }}
        </VButton>
      </view>
      <view class="grid gap-1" aria-live="polite">
        <text class="docs-demo__muted">
          {{ copy.selection }}
        </text>
        <text class="docs-demo__value" data-docs-state="nav-selection">
          {{ selected }}
        </text>
      </view>
      <VFixedNav
        v-model:visible="visible"
        :nav-list="navList"
        :position="position"
        :active-text="copy.trigger"
        @select="selectItem"
      />
    </view>
  </DocsDemoPage>
</template>

<json lang="jsonc">
{
  "$schema": "https://vite.icebreaker.top/page.json",
  "navigationBarTitleText": "悬浮导航"
}
</json>

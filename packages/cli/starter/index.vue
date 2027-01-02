<script setup lang="ts">
import { computed, ref } from 'wevu'
import VBrandButton from '../../components/ui/v-brand-button.vue'

const saved = ref(false)
const saveClasses = { label: 'kit-label' }
const modes = ['system', 'light', 'dark'] as const
const labels = ['跟随系统', '浅色', '深色']
const mode = ref(0)
const scheme = computed(() => modes[mode.value])
const switchLabel = computed(() => `外观：${labels[mode.value]}`)
function cycle() {
  mode.value = (mode.value + 1) % modes.length
}
const tone = computed(() => saved.value ? 'quiet' : 'primary')
const label = computed(() => saved.value ? '已收藏' : '收藏路线')
</script>

<template>
  <view class="flex flex-wrap items-center gap-3 p-4">
    <VBrandButton
      :scheme="scheme"
      :tone="tone"
      size="lg"
      class-name="px-6"
      :class-names="saveClasses"
      @click="saved = !saved"
    >
      {{ label }}
    </VBrandButton>
    <VBrandButton tone="quiet" @click="cycle">
      {{ switchLabel }}
    </VBrandButton>
  </view>
</template>

<json lang="jsonc">
{ "navigationBarTitleText": "路线" }
</json>

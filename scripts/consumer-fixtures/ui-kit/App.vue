<script setup lang="ts">
import { ref } from 'vue'
import VBrandButton from './components/ui/v-brand-button.vue'

const saved = ref(false)
const modes = ['system', 'light', 'dark'] as const
const labels = ['跟随系统', '浅色', '深色']
const mode = ref(0)
</script>

<template>
  <main class="flex flex-wrap items-center gap-3 p-4">
    <VBrandButton :scheme="modes[mode]" :tone="saved ? 'quiet' : 'primary'" class-name="px-6" @click="saved = !saved">
      {{ saved ? '已收藏' : '收藏路线' }}
    </VBrandButton>
    <VBrandButton tone="quiet" @click="mode = (mode + 1) % modes.length">
      外观：{{ labels[mode] }}
    </VBrandButton>
  </main>
</template>

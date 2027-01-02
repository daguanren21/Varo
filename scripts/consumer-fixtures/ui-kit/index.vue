<script setup lang="ts">
import { computed, ref } from 'wevu'
import VBrandButton from '../../components/ui/v-brand-button.vue'

const saved = ref(false)
const tone = computed(() => saved.value ? 'quiet' : 'primary')
const label = computed(() => saved.value ? '已收藏' : '收藏路线')
</script>

<template>
  <VBrandButton :tone="tone" class-name="px-6" @click="saved = !saved">
    {{ label }}
  </VBrandButton>
</template>

<json lang="jsonc">
{ "navigationBarTitleText": "路线" }
</json>

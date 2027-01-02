<script setup lang="ts">
import { ref } from 'vue'
import VBrandButton from './components/ui/v-brand-button.vue'

const saved = ref(false)
</script>

<template>
  <VBrandButton :tone="saved ? 'quiet' : 'primary'" class-name="px-6" @click="saved = !saved">
    {{ saved ? '已收藏' : '收藏路线' }}
  </VBrandButton>
</template>

<script setup lang="ts">
import type { SlashOption } from './agent-slash-commands.types'
import VButton from '../ui/v-button.vue'

defineOptions({ properties: { option: { type: null, value: null } } })
const props = defineProps<{ option: SlashOption }>()
const emit = defineEmits<{ select: [option: SlashOption] }>()

// Wevu resolves inline v-for arguments by current index. Emit from the keyed row instead.
function select() {
  if (!props.option.disabled) { emit('select', props.option) }
}
</script>

<template>
  <view v-if="option" class="min-w-0" :data-command-id="option.id">
    <VButton block variant="ghost" :disabled="option.disabled" :aria-label="option.ariaLabel" @click="select">
      <view class="grid w-full min-w-0 grid-cols-1 gap-0.5 py-2 text-left">
        <text class="whitespace-normal break-all text-sm font-semibold leading-5">
          /{{ option.id }} {{ option.label }}<text v-if="option.disabled">
            （不可用）
          </text>
        </text>
        <text v-if="option.description" class="whitespace-pre-wrap break-all text-xs font-normal leading-4 text-[var(--varo-agent-text)]">
          {{ option.description }}
        </text>
      </view>
    </VButton>
  </view>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>

<script setup lang="ts">
import type { SlashEditor } from './agent-slash-commands.types'
import { computed } from 'wevu'
import VButton from '../ui/v-button.vue'
import VInput from '../ui/v-input.vue'

defineOptions({ properties: { form: { type: null, value: null } } })
const props = defineProps<{ session: number, form: SlashEditor }>()
const emit = defineEmits<{
  edit: [change: { session: number, name: string, value: string }]
  insert: [session: number]
}>()
// Never read a replacement editor's identity when a native event is delivered late.
const session = props.session
const insertDisabled = computed(() => !props.form || props.form.fields.some(field => !field.value.trim()))
function edit(name: string, value: string) { emit('edit', { session, name, value }) }
function insert() {
  if (!insertDisabled.value) { emit('insert', session) }
}
</script>

<template>
  <view v-if="form" class="grid min-w-0 grid-cols-1 gap-3 p-2" role="group" aria-label="命令参数" data-command-fields="true">
    <text class="whitespace-pre-wrap break-all text-sm text-[var(--varo-agent-text)]">
      {{ form.option.template }}
    </text>
    <view v-for="field in form.fields" :key="field.name" class="min-w-0 break-all" :data-command-param="field.name">
      <VInput :value="field.value" :label="field.name" :aria-label="field.name" placeholder="必填" @update:value="edit(field.name, $event)" />
    </view>
    <VButton block :disabled="insertDisabled" aria-label="插入草稿" data-command-insert="true" @click="insert">
      插入草稿
    </VButton>
  </view>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>

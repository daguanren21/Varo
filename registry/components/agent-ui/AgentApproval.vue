<script setup lang="ts">
import type { AgentApprovalPreview } from './presentation'
import type { AgentChoice } from './types'
import { computed, shallowRef } from 'wevu'
import VButton from '../ui/v-button.vue'
import VCard from '../ui/v-card.vue'
import { agentShieldAlertIcon } from './agent-icons'
import { agentApprovalChoiceAllowed, agentApprovalPreviewRows } from './presentation'

defineOptions({
  properties: {
    value: { type: null, value: null },
  },
})

const props = withDefaults(
  defineProps<{
    approveText?: string
    choices?: AgentChoice[]
    defaultValue?: string
    description?: string
    disabled?: boolean
    preview?: AgentApprovalPreview
    rejectText?: string
    statusText?: string
    title: string
    value?: string
    warning?: string
  }>(),
  {
    approveText: '确认执行',
    choices: () => [],
    defaultValue: '',
    description: '',
    disabled: false,
    rejectText: '拒绝',
    statusText: '需要你的确认',
    value: undefined,
    warning: '',
  },
)

const emit = defineEmits<{
  'approve': [value: string]
  'reject': []
  'update:value': [value: string]
}>()

const internalValue = shallowRef(props.value ?? props.defaultValue)
const currentValue = computed(() => props.value ?? internalValue.value)
const canApprove = computed(() => !props.disabled && agentApprovalChoiceAllowed(props.choices, currentValue.value))
const previewRows = computed(() => agentApprovalPreviewRows(props.preview))
const renderedChoices = computed(() =>
  props.choices.map((choice) => {
    const disabled = props.disabled || Boolean(choice.disabled)
    const selected = choice.value === currentValue.value
    let stateClass = ''
    if (selected) { stateClass = 'agent-approval__choice--selected' }
    if (disabled) { stateClass += `${stateClass ? ' ' : ''}agent-approval__choice--disabled` }
    return {
      ...choice,
      ariaChecked: selected,
      stateClass,
      disabled,
      disabledData: String(disabled),
      selectedData: String(selected),
    }
  }),
)

function select(value: string) {
  if (props.disabled || !props.choices.length || !agentApprovalChoiceAllowed(props.choices, value)) { return }
  if (props.value == null) { internalValue.value = value }
  emit('update:value', value)
}

function approve() {
  if (canApprove.value) { emit('approve', currentValue.value) }
}

function reject() {
  if (!props.disabled) { emit('reject') }
}
</script>

<template>
  <VCard class="agent-approval" :padding="false" variant="outline" role="group" :aria-label="title">
    <view class="agent-approval__body">
      <view class="agent-approval__header">
        <view class="agent-approval__icon" aria-hidden="true">
          <image class="agent-approval__icon-image" :src="agentShieldAlertIcon" mode="aspectFit" />
        </view>
        <view class="agent-approval__heading">
          <text class="agent-approval__eyebrow" role="status">
            {{ statusText }}
          </text>
          <text class="agent-approval__title">
            {{ title }}
          </text>
          <text v-if="description" class="agent-approval__description">
            {{ description }}
          </text>
        </view>
      </view>

      <view v-if="previewRows.length" class="flex min-w-0 flex-col gap-1">
        <text v-for="row in previewRows" :key="row" class="agent-approval__description whitespace-pre-wrap break-all">
          {{ row }}
        </text>
      </view>

      <view v-if="choices.length" class="agent-approval__choices" role="radiogroup">
        <button
          v-for="choice in renderedChoices"
          :key="choice.value"
          class="agent-native-button agent-approval__choice"
          :class="choice.stateClass"
          type="button"
          role="radio"
          :disabled="choice.disabled"
          :aria-checked="choice.ariaChecked"
          :data-disabled="choice.disabledData"
          :data-selected="choice.selectedData"
          hover-class="agent-approval__choice--pressed"
          :hover-start-time="20"
          :hover-stay-time="70"
          @click="select(choice.value)"
        >
          <text class="agent-approval__radio" aria-hidden="true" />
          <view class="agent-approval__choice-copy">
            <text class="agent-approval__choice-title">
              {{ choice.label }}
            </text>
            <text v-if="choice.description" class="agent-approval__choice-description">
              {{ choice.description }}
            </text>
          </view>
        </button>
      </view>

      <text v-if="warning" class="agent-approval__warning" role="alert">
        {{ warning }}
      </text>
      <slot />

      <view class="agent-approval__footer">
        <VButton class="agent-approval__reject" tone="default" variant="outline" :disabled="disabled" @click="reject">
          {{ rejectText }}
        </VButton>
        <VButton class="agent-approval__approve" :disabled="!canApprove" @click="approve">
          {{ approveText }}
        </VButton>
      </view>
    </view>
  </VCard>
</template>

<style>
.agent-approval {
  color: var(--varo-ui-text);
  background: var(--varo-ui-surface);
  border-color: var(--varo-ui-border);
  border-radius: 14px;
}

.agent-approval__body {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 14px;
  min-width: 0;
  padding: 16px;
  overflow-wrap: anywhere;
}

.agent-approval__header {
  display: flex;
  gap: 11px;
  align-items: flex-start;
}

.agent-approval__icon {
  display: grid;
  flex: none;
  place-items: center;
  width: 32px;
  height: 32px;
  font-weight: 850;
  color: var(--varo-ui-warning-dark);
  background: var(--varo-ui-warning-soft);
  border-radius: 9px;
}

.agent-approval__icon-image {
  width: 20px;
  height: 20px;
}

.agent-approval__heading,
.agent-approval__choice-copy {
  display: grid;
  min-width: 0;
}

.agent-approval__heading {
  gap: 2px;
}

.agent-approval__eyebrow {
  font-size: 10px;
  font-weight: 800;
  color: var(--varo-ui-warning);
  letter-spacing: 0.08em;
}

.agent-approval__title {
  font-size: 15px;
  font-weight: 760;
  line-height: 1.4;
  color: var(--varo-ui-text);
}

.agent-approval__description {
  font-size: 12px;
  line-height: 1.55;
  color: var(--varo-ui-text-regular);
}

.agent-approval__choices {
  display: grid;
  gap: 8px;
}

.agent-approval__choice {
  display: flex;
  gap: 10px;
  align-items: center;
  min-height: 52px;
  padding: 8px 11px;
  color: var(--varo-ui-text);
  text-align: left;
  background: var(--varo-ui-fill-light);
  border: 1px solid var(--varo-ui-border);
  border-radius: 10px;
}

.agent-approval__choice--selected {
  background: var(--varo-ui-primary-soft);
  border-color: var(--varo-ui-primary);
}

.agent-approval__choice--disabled {
  opacity: 0.5;
}

.agent-approval__choice--pressed {
  transform: scale(0.985);
}

.agent-approval__radio {
  box-sizing: border-box;
  width: 18px;
  height: 18px;
  background: var(--varo-ui-surface);
  border: 1px solid var(--varo-ui-border-strong);
  border-radius: 999px;
}

.agent-approval__choice--selected .agent-approval__radio {
  background: var(--varo-ui-primary);
  border: 4px solid var(--varo-ui-surface);
  box-shadow: 0 0 0 1px var(--varo-ui-primary);
}

.agent-approval__choice-copy {
  gap: 2px;
}

.agent-approval__choice-title {
  font-size: 13px;
  font-weight: 700;
  color: var(--varo-ui-text);
}

.agent-approval__choice-description {
  font-size: 11px;
  color: var(--varo-ui-text-muted);
}

.agent-approval__warning {
  padding: 8px 10px;
  font-size: 11px;
  line-height: 1.45;
  color: var(--varo-ui-danger-dark);
  background: var(--varo-ui-danger-soft);
  border-radius: 8px;
}

.agent-approval__footer {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: flex-end;
}

.agent-approval__reject,
.agent-approval__approve {
  min-height: 36px;
}

@media (prefers-reduced-motion: reduce) {
  .agent-approval__choice {
    transition: none;
  }
}
</style>

<json lang="jsonc">
{
  "component": true,
  "styleIsolation": "apply-shared"
}
</json>

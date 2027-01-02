<script setup lang="ts">
import type { AgentDecision, AgentDecisionIntent } from './agent-decision.types'
import { computed } from 'wevu'
import AgentDecisionEditor from './agent-decision-editor.vue'
import { decisionSubmission, visibleDecisions } from './agent-decision.types'

defineOptions({ options: { virtualHost: true }, properties: { decision: { type: null, value: null } } })

const props = withDefaults(defineProps<{
  decision: AgentDecision | readonly AgentDecision[]
  disabled?: boolean
}>(), { disabled: false })
const emit = defineEmits<{ answer: [intent: AgentDecisionIntent] }>()
const decisions = computed(() => visibleDecisions(props.decision))

function answer(intent: AgentDecisionIntent) {
  const current = decisions.value[decisions.value.length - 1]
  if (props.disabled || !current || intent.decisionId !== current.id) { return }
  const answer = decisionSubmission(current, intent.answer)
  if (answer) { emit('answer', { decisionId: current.id, answer }) }
}
</script>

<template>
  <AgentDecisionEditor
    v-for="item in decisions"
    :key="item.id"
    :decision="item"
    :disabled="disabled"
    @answer="answer"
  />
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>

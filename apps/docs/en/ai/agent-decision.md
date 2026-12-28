# Agent Decision Card

Collect single, multiple or custom answers in Vue H5 and Wevu mini programs. The card emits an answer request. Your application accepts and saves answers and controls progression.

## Installation

Choose one target, then install the npm dependencies reported by the CLI. Neither the Agent SDK nor the full `agent-ui` suite is required.

```bash
pnpm dlx @varo-ui/cli add --target h5 components/agent-decision
pnpm dlx @varo-ui/cli add --target weapp components/agent-decision
```

Both targets install `src/components/agent-ui/AgentDecisionCard.vue` and `agent-decision.types.ts`. H5 source imports its dependency styles. For mini programs, follow [Wevu Registry](/en/guide/shadcn-mode) to configure `weapp.styles` for `app.vue`: load `varo.css` first, then component CSS and `varo-agent.css`. Do not import global styles inside the component.

## API

- `decision`: one `AgentDecision` or an ordered `readonly AgentDecision[]`. Each question has a unique `id`, `title`, `status` and `options`, plus optional `description`, `multiple`, `allowCustom`, `error` and `answer`. Options have stable `id` and `label` fields and optional `description`, `recommended` and `disabled` fields. Recommendations do not preselect an answer.
- `disabled`: prevents editing and submission. `@answer` emits one `AgentDecisionIntent` (`{ decisionId, answer }`) only on explicit submission.
- Single selection emits `{ kind: 'option', optionId }`. Set `multiple: true` to toggle choices and submit `{ kind: 'options', optionIds }` with one or more distinct, enabled IDs in selection order.
- `allowCustom: true` enables `{ kind: 'text', text }` instead. Text must be nonempty after trimming. Typing clears choices; picking an option clears text.

A sequence displays the accepted prefix and the first unanswered question. `pending` is editable. Set `submitting` before asynchronous work to lock editing. `error` keeps valid drafts for correction without automatic retries. Supplying `answer` or setting `answered` displays a read-only result and reveals the next question. Removed options display their accepted IDs. Changing the question ID clears the draft.

## Sequential questions

Use this in an H5 page under `src/`. In Wevu, import `shallowRef` from `wevu` instead. Check the current question before `decisionSubmission` validates state, options and text. For asynchronous results, recheck the question and request before updating state. An answer does not grant approval or authorization.

```vue
<script setup lang="ts">
import type { AgentDecision, AgentDecisionIntent } from './components/agent-ui/agent-decision.types'
import { shallowRef } from 'vue'
import { decisionSubmission, isDecisionAnswered } from './components/agent-ui/agent-decision.types'
import AgentDecisionCard from './components/agent-ui/AgentDecisionCard.vue'

const questions = shallowRef<AgentDecision[]>([
  {
    id: 'sections',
    title: 'Which sections should we include?',
    multiple: true,
    status: 'pending',
    options: [{ id: 'summary', label: 'Summary' }, { id: 'risks', label: 'Risks' }],
  },
  {
    id: 'audience',
    title: 'Who will read the report?',
    allowCustom: true,
    status: 'pending',
    options: [{ id: 'team', label: 'Project team' }],
  },
])

function accept(intent: AgentDecisionIntent) {
  const current = questions.value.find(item => !isDecisionAnswered(item))
  if (!current || current.id !== intent.decisionId) { return }
  const answer = decisionSubmission(current, intent.answer)
  if (!answer) { return }
  questions.value = questions.value.map(item => item.id === current.id ? { ...item, status: 'answered', answer } : item)
}
</script>

<template>
  <AgentDecisionCard :decision="questions" @answer="accept" />
</template>
```

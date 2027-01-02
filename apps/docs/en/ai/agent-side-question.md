# Agent Side Question Block

Let users ask a separate question in a bottom drawer while a main task runs. `AgentSideQuestion` shows only the main task's status and short label. It does not read the main conversation. Completion or failure of the main task leaves the drawer, side draft and messages intact.

## Installation

Choose one target and install the npm dependencies reported by the CLI. This opt-in Block reuses `AgentAssistantSheet` and conversation components. It does not require the full `components/agent-ui` suite.

```bash
pnpm dlx @varo-ui/cli add --target h5 blocks/agent-side-question
pnpm dlx @varo-ui/cli add --target weapp blocks/agent-side-question
```

Both targets install `src/components/blocks/agent-side-question.vue` and `agent-side-question.types.ts`. If you already have the assistant sheet, merge the updated `agent-assistant-sheet.vue` with `isolated` support as well. Back up local changes first: `--force` overwrites files.

Let Tailwind scan `src/components/`. H5 source imports dependency styles. For WeChat, follow [Wevu Registry](/en/guide/shadcn-mode) to load installed global styles through `weapp.styles` in `app.vue` only, with `varo.css` first. Enable `weapp.vue.template.nativeSlotContext` and `scopedSlotsRequireProps` and keep the default attached setup.

## API

- Required `mainTaskStatus`: `'running' | 'completed' | 'failed'`. Use `mainTaskLabel?: string` for a short progress update. Both are display-only and never accompany the question.
- Required `open: boolean`, `draft: string` and `messages: readonly AgentSideQuestionMessage[]` are application-controlled. Use `v-model:draft` to accept `update:draft`. An empty string is a valid controlled value. Each side message has `{ id, role: 'user' | 'assistant', content }`, with a stable unique `id` and plain-text `content`.
- `quote?: AgentAssistantContext | null`: an explicitly selected `{ id, label, text }` from `agent-assistant-sheet.types.ts`. With no quote, or a blank `id` or `text`, the submission omits `quote`.
- `busy?: boolean` applies only to the side reply. While busy, users can stop or close but cannot edit, submit, reset or remove the quote. `disabled?: boolean` blocks opening and actions but still allows dismissal. Both default to `false`.

`@intent` receives one `AgentSideQuestionIntent` object at a time:

| `type`           | Other fields                       | Application response                                                                                                                          |
| ---------------- | ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `open` / `close` | None                               | Update `open`. Closing neither stops nor resets the conversation.                                                                             |
| `submit`         | `prompt: string`, optional `quote` | Only the current accepted, nonblank draft is submitted, with outer whitespace trimmed. Clear the draft and one-time quote after accepting it. |
| `stop`           | None                               | Cancel only the current side reply.                                                                                                           |
| `reset`          | None                               | Clear side messages, draft and quote without touching the main task.                                                                          |
| `remove-quote`   | `id: string`                       | Clear the quote after checking its ID.                                                                                                        |

## Answer in the side conversation only

This example under `src/` counts characters locally. Select **Quote selection** to attach the selected text. Otherwise it counts only the question. For WeChat, import `shallowRef` from `wevu` and use `import VButton from './components/ui/v-button.vue'`.

```vue
<script setup lang="ts">
import type { AgentAssistantContext } from './components/blocks/agent-assistant-sheet.types'
import type { AgentSideQuestionIntent, AgentSideQuestionMessage } from './components/blocks/agent-side-question.types'
import { shallowRef } from 'vue'
import AgentSideQuestion from './components/blocks/agent-side-question.vue'
import { VButton } from './components/ui/button'

const open = shallowRef(false)
const draft = shallowRef('How long is this text?')
const quote = shallowRef<AgentAssistantContext | null>(null)
const messages = shallowRef<AgentSideQuestionMessage[]>([])
let id = 0

function cite() {
  quote.value = { id: 'line', label: 'Selection', text: 'Today’s refunds have been checked.' }
  open.value = true
}
function handle(intent: AgentSideQuestionIntent) {
  if (intent.type === 'open' || intent.type === 'close') { open.value = intent.type === 'open' }
  if (intent.type === 'remove-quote' && intent.id === quote.value?.id) { quote.value = null }
  if (intent.type === 'submit') {
    const text = intent.quote?.text ?? intent.prompt
    messages.value = [
      ...messages.value,
      { id: String(++id), role: 'user', content: intent.prompt },
      { id: String(++id), role: 'assistant', content: `${Array.from(text).length} characters.` },
    ]
  }
  if (intent.type === 'reset') { messages.value = [] }
  if (intent.type === 'submit' || intent.type === 'reset') {
    draft.value = ''
    quote.value = null
  }
}
</script>

<template>
  <VButton variant="outline" aria-label="Quote selection" @click="cite">
    Quote selection
  </VButton>
  <AgentSideQuestion
    v-model:draft="draft" main-task-status="running" main-task-label="Checking refunds"
    :open="open" :messages="messages" :quote="quote" @intent="handle"
  />
</template>
```

## Isolation boundary

Do not supply main history, SDK snapshots or approval handlers. The isolated mode renders no draft insertion, history switching or approval controls and does not forward extra attributes or listeners. The Block creates no client, sends no requests and writes no history.

For a model-backed conversation, give the side thread its own client, conversation ID, storage and cancellation handle. Isolate server context too. Send only the question and authorized quote, never the main transcript. Bind `busy` to the side request. On stop or teardown, cancel that request, release subscriptions and discard late results from earlier turns. Do not key the component by main-task status.

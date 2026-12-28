# AgentChat Block

Combines a header, message history, event rendering, approvals, and prompt input in one conversation block.

## Install

```bash
pnpm dlx @varo-ui/cli add --target h5 blocks/agent-chat
# Use --target weapp in a native Wevu project
```

There is no `components/agent-ui` prerequisite. This Block installs conversation and its required dependencies, without advanced, RAG, fine-tune, or workspace UI. Install the npm dependencies listed by the CLI separately; configure native global styles through [Wevu Registry](/en/guide/shadcn-mode). Handle approval, rejection, retry, and cancellation events in your application. The Block does not perform network requests or process approvals automatically.

### Updating installed native source {#native-source-upgrade}

Upgrading `@varo-ui/cli` does not update files copied into your project. To upgrade an existing Wevu install, install `blocks/agent-chat` with `--target weapp` in a clean project, then review and merge the updated block and its conversation dependencies into your app. Back up any customizations before using `--force`: it replaces existing destination files instead of merging them.

## Demo

Open `/?demo=chat-blocks` on H5 or `/pages/chat-blocks/index` on WeChat. Expand 场景设置 (Scenario settings) to switch layouts, disable input or simulate a failed request. Quote text below the chat to open the assistant. Only 插入到草稿 (Insert into draft) changes the draft.

<AgentComponentDemo component="agent-chat" locale="en" />

`AgentAssistantSheet` emits an `insert` request. Set `:inserted="true"` only after applying the current response. The button then reads 已插入草稿 (Inserted) and prevents another insertion. Clear the flag when switching responses or removing the inserted text.

## Basic Usage

```vue
<script setup lang="ts">
import type { AgentConversationMessage } from '@/components/agent-ui/types'
import { shallowRef } from 'vue' // Import from wevu in native pages
import AgentChat from '@/components/blocks/agent-chat.vue'

const open = shallowRef(true)
const prompt = shallowRef('')
const messages = shallowRef<AgentConversationMessage[]>([])
let sequence = 0
function send(content: string) {
  messages.value = [...messages.value, { id: String(++sequence), role: 'user', content }]
  prompt.value = ''
}
function newConversation() {
  messages.value = []
  prompt.value = ''
}
</script>

<template>
  <AgentChat v-if="open" v-model="prompt" :messages="messages" @submit="send" @new-conversation="newConversation" @close="open = false" />
  <button v-else @click="open = true">
    Open conversation
  </button>
</template>
```

`v-model` is optional: without it, the Block keeps an initially empty draft; with it, the parent manages the draft, including an empty string. `submit` emits trimmed text without clearing it. The parent can set the bound value to `''` after accepting submission. Busy, disabled, or whitespace-only input does not submit.

Both renderers check whether `modelValue` is supplied. With only `:model-value="''"` and no update listener, the draft remains controlled and unaccepted edits cannot submit.

Native input remains editable while `busy` but cannot submit; `disabled` also blocks editing. H5 disables input while busy. Native playground `pages/chat-prompt/index` uses native components to demonstrate local drafts, parent rejection/acceptance, external reset, and draft retention while busy, without jsdom layout simulation.

This example stores static local messages only and does not connect a model. For active chat, TanStack AI owns messages and abort. Pass the actual `ChatClientSnapshot` from `client.getSnapshot()` or its subscription to `snapshot`. Import `agentInputBlocked` from `src/components/agent-ui/presentation` and bind `busy` to `agentInputBlocked(snapshot)`. A client tool can block new input even when no approval is visible. When upgrading an existing project, update `@tanstack/ai-client` as reported by the CLI so that `interruptState` provides `hasPendingInterrupts`.

Wire `submit`, `stop`, and `retry` to SDK `sendMessage`, `stop`, and `reload`; the application decides new-conversation and close policy. Do not add a UI reducer. `messages` keeps the static-history presentation contract, not a second active transcript. Disabled input does not disable stopping active work. The Block follows content growth only within 64px of the bottom and preserves the position while reading above. See the [AI guide](./index) and [AgentEventRenderer](./event-renderer).

### Native tool previews {#native-tool-previews}

Wevu shows tool names and statuses by default. To opt into details, bind your app's [`toolCallPreviews` map](./event-renderer) to the native block:

```vue
<AgentChat :messages="messages" :snapshot="snapshot" :tool-call-previews="toolCallPreviews" />
```

The block uses the map for both the active message and history. Key entries by `toolCallId`, provide only bounded text safe for the current user, and switch the map when switching conversations. Do not copy raw arguments or results into it. This does not change the SDK snapshot or scrub data sent to the client. H5 keeps displaying actual SDK results.

## Props

| Prop               | Type                                             | Default      | Description                                                        |
| ------------------ | ------------------------------------------------ | ------------ | ------------------------------------------------------------------ |
| `modelValue`       | `string`                                         | `—`          | Controlled when provided; otherwise an initially empty local draft |
| `busy`             | `boolean`                                        | `false`      | Busy                                                               |
| `disabled`         | `boolean`                                        | `false`      | Disable editing, submission and history changes, not stop          |
| `closeLabel`       | `string`                                         | `关闭 Agent` | Close button name                                                  |
| `layout`           | `'panel' \| 'page'`                              | `'panel'`    | Panel or page layout                                               |
| `history`          | `AgentChatHistoryItem[]`                         | `[]`         | Application-supplied `{ id, title }` history entries               |
| `activeHistoryId`  | `string`                                         | `—`          | Currently selected entry                                           |
| `messages`         | `readonly AgentConversationEntry[]`              | `[]`         | Static messages or SDK history with intact parts                   |
| `snapshot`         | `ChatClientSnapshot`                             | `—`          | Actual TanStack SDK snapshot, not a display-state object           |
| `toolCallPreviews` | `Readonly<Record<string, AgentToolCallPreview>>` | `—`          | Wevu only: application-supplied display details by `toolCallId`    |
| `subtitle`         | `string`                                         | `—`          | Subtitle                                                           |
| `suggestions`      | `string[]`                                       | `[]`         | Suggestions                                                        |
| `title`            | `string`                                         | `Varo Agent` | Title                                                              |

## Events

| Event               | Payload  | Description                                                                                 |
| ------------------- | -------- | ------------------------------------------------------------------------------------------- |
| `approve`           | `string` | Request approval of this interrupt ID; application resolves the SDK interrupt               |
| `close`             | `void`   | Close                                                                                       |
| `historySelect`     | `string` | Ask the application to select a history id; blocked while busy/disabled or already selected |
| `newConversation`   | `void`   | Ask the application to clear the current conversation                                       |
| `stop`              | `void`   | Ask the application to cancel generation (shown only while busy)                            |
| `reject`            | `string` | Request denial of this interrupt ID; application resolves the SDK interrupt                 |
| `retry`             | `void`   | Retry                                                                                       |
| `retryInterrupts`   | `void`   | Retry the current recoverable approval transaction, not regeneration                        |
| `cancelInterrupts`  | `void`   | Cancel the current interrupt transaction                                                    |
| `submit`            | `string` | Submit                                                                                      |
| `update:modelValue` | `string` | Update prompt                                                                               |

Find the matching `tool-approval` or `server-tool-approval` in `client.getInterrupts()` and check current eligibility and payload requirements as described in [AgentEventRenderer](./event-renderer). The UI does not substitute a choice value or tool name for the interrupt ID, perform requests, or execute tools. Business authorization remains with the application and server.

::: info Target notes

| Target | Import                               |
| ------ | ------------------------------------ |
| H5     | `@/components/blocks/agent-chat.vue` |
| weapp  | `@/components/blocks/agent-chat.vue` |

:::

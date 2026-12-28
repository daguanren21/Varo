# AgentEventRenderer

Read-only rendering of ordered active-message parts, tool results, and approval transactions from an actual TanStack `ChatClientSnapshot`. Chat errors and interrupt validation/resume errors are displayed separately. Approval actions bind the displayed interrupt ID, thread, run and generation, rejecting stale controls. AgentConversation retains full history; the UI owns neither messages, execution nor authorization policy.

## Demo

<AgentComponentDemo component="event-renderer" locale="en" />

## Basic Usage

```vue
<script setup lang="ts">
import type { ChatClientSnapshot } from '@tanstack/ai-client'
import { ChatClient, fetchServerSentEvents } from '@tanstack/ai-client'
import { toolDefinition } from '@tanstack/ai/client'
import { onMounted, onUnmounted, shallowRef } from 'wevu'
import AgentEventRenderer from '@/components/agent-ui/AgentEventRenderer.vue'
import { agentCanResolveApproval, agentInputBlocked, agentSnapshotProjection } from '@/components/agent-ui/presentation'

const props = defineProps<{ endpoint: string, threadId: string }>()

// Match the server's tool name and schemas; do not register a client executor here.
const applyChange = toolDefinition({ name: 'apply_change', description: 'Apply an application change after approval', needsApproval: true }).client()

const client = new ChatClient({
  connection: fetchServerSentEvents(props.endpoint),
  threadId: props.threadId,
  tools: [applyChange],
})
const snapshot = shallowRef<ChatClientSnapshot>(client.getSnapshot())
const unsubscribe = client.subscribeSnapshot(() => {
  snapshot.value = client.getSnapshot()
})

function resolveApproval(id: string, approved: boolean) {
  const interrupt = client.getInterrupts().find(item => item.id === id)
  if (interrupt?.kind !== 'tool-approval' && interrupt?.kind !== 'server-tool-approval') { return }
  if (agentCanResolveApproval(client.getSnapshot(), interrupt)) { interrupt.resolveInterrupt(approved) }
}
function approve(id: string) { resolveApproval(id, true) }
function reject(id: string) { resolveApproval(id, false) }
async function retry() {
  if (!agentInputBlocked(client.getSnapshot())) { await client.reload() }
}
function retryInterrupts() {
  if (agentSnapshotProjection(client.getSnapshot()).canRetryInterrupts) { client.retryInterrupts() }
}
function cancelInterrupts() {
  if (agentSnapshotProjection(client.getSnapshot()).canCancelInterrupts) { client.cancelInterrupts() }
}

onMounted(() => client.attach())
onUnmounted(() => {
  client.stop()
  unsubscribe()
  client.detach()
  client.dispose()
})
</script>

<template>
  <AgentEventRenderer :snapshot="snapshot" @approve="approve" @reject="reject" @retry="retry" @retry-interrupts="retryInterrupts" @cancel-interrupts="cancelInterrupts" />
</template>
```

This is a native Wevu example. Supply an actual application-owned absolute HTTPS `endpoint` and enable [Web Runtime](./index#native-ai-client-wevu) in the compiler configuration. Your composer calls `client.sendMessage(text)`; stop calls `client.stop()`. This example chooses to stop on unmount. If work may continue in the background, explicitly distinguish stopping execution from detaching a view. H5 normally uses the [Vue binding](./index#h5-use-the-vue-binding). For a direct H5 client, import lifecycle APIs from `vue` and the named component from `@/components/agent-ui/conversation`.

`subscribeSnapshot` does not emit immediately, so read `getSnapshot()` first. Do not synthesize a snapshot, copy the active transcript or add another reducer. Native props may be serialized. Use the **interrupt ID** to get a live object from `client.getInterrupts()` in the application, not methods on component props.

### Tool approvals on both targets

- `tool-approval`: a client tool matches the server name and schemas. The example handles decisions without extra data. For a custom approval schema, the application supplies a validated `payload` for the selected branch.
- `server-tool-approval`: only the server knows the tool and neither decision requires a payload. Do not register a client tool for it. Server-only tools requiring a custom payload become `generic`; neither these nor `unbound` interrupts get approval buttons. A hidden client tool can still block input even with an empty interrupt list.
- Each card accepts [six optional strings](./approval) in `metadata.varoApprovalPreview`. Supply only redacted text the viewer may see. The card never extracts parameters from `originalArgs`, schemas or other metadata. Reject targets one ID; cancel targets the transaction.
- Expired, stale, validating, staged, submitting and resuming decisions are disabled. Correct invalid arguments or payloads before resubmitting. On resume failure, call `retryInterrupts()` only when the latest projection sets `canRetryInterrupts`, rather than regenerating with `reload()`. An expired approval or a `stale`, `expired` or `conflict` error blocks retry of the entire batch.

If the application allows edits, retain the displayed interrupt when opening a dedicated form and recheck its identity on submit. In this example `quantity` is the tool's entire argument set:

```ts
import type { ServerToolApprovalInterrupt } from '@tanstack/ai-client'

function confirmQuantity(shown: ServerToolApprovalInterrupt, quantity: number) {
  if (shown.toolName !== 'set_quantity' || !Number.isSafeInteger(quantity) || quantity < 1) { return }
  if (!agentCanResolveApproval(client.getSnapshot(), shown)) { return }
  const live = client.getInterrupts().find(item => item.id === shown.id)
  if (live?.kind === 'server-tool-approval') { live.resolveInterrupt(true, { editedArgs: { quantity } }) }
}
```

`editedArgs` replaces the full argument set, not a patch. Send it only on approval. Do not expose an unrestricted JSON editor. The UI does not authorize or execute tools. The server must verify identity, expiry, permissions and all arguments as part of the [official approval flow](https://tanstack.com/ai/latest/docs/tools/tool-approval).

### Native WeChat: tool details

Consecutive tool calls in one message form a collapsed group without changing transcript order. Names and statuses come from the SDK. Arguments, results, errors, and durations appear only through application-supplied `toolCallPreviews`; raw SDK payloads are not shown in the disclosure. Key redacted, bounded display text by `toolCallId` within the current conversation:

```ts
import type { AgentToolCallPreview } from '@/components/agent-ui/types'

const toolCallPreviews: Record<string, AgentToolCallPreview> = {
  'lookup-1': { parameters: 'Public docs only', result: 'Found two sources', duration: '0.2s' },
}
```

Native `AgentConversation`, `AgentChat`, and `AgentAssistantSheet` accept the same prop. Model Compare takes it per `left` / `right` state. Switch the preview map when switching conversations. Missing details do not hide tool status. This is display control, not removal of sensitive data already sent to the client; the server must still limit returned content.

A subagent only shows its name and status, not its nested messages, tool arguments, or results. Structured responses still show SDK `raw` text; keep sensitive data out of responses.

Native `AgentChat` tracks disclosure by each group's first `toolCallId`, so naming a streamed message or moving it into history does not close the group. New calls on retry start collapsed. Update `activeHistoryId` when switching conversations so disclosure does not carry across threads.

The native Mall demo also keeps tool details open when a message moves from the current reply into history.

## Props

| Prop               | Type                                             | Default    | Description                                              |
| ------------------ | ------------------------------------------------ | ---------- | -------------------------------------------------------- |
| `snapshot`         | `ChatClientSnapshot`                             | `required` | Actual snapshot from `@tanstack/ai-client`               |
| `retryable`        | `boolean`                                        | `true`     | Allow regeneration retry; interrupt recovery is separate |
| `toolCallPreviews` | `Readonly<Record<string, AgentToolCallPreview>>` | `—`        | Native only; redacted details keyed by `toolCallId`      |

## Events

| Event              | Payload  | Description                                                        |
| ------------------ | -------- | ------------------------------------------------------------------ |
| `approve`          | `string` | Request approval of this interrupt ID; application resolves `true` |
| `reject`           | `string` | Request denial of this interrupt ID; application resolves `false`  |
| `retry`            | `void`   | Request regeneration when no interrupt is pending                  |
| `retryInterrupts`  | `void`   | Request retry of an SDK-retryable approval transaction             |
| `cancelInterrupts` | `void`   | Ask the application to cancel the current interrupt transaction    |

## Slots

| Slot      | Description        |
| --------- | ------------------ |
| `actions` | Completion actions |
| `default` | Trailing content   |

::: info Target notes

| Target | Import                                                 |
| ------ | ------------------------------------------------------ |
| H5     | Named export from `@/components/agent-ui/conversation` |
| weapp  | `@/components/agent-ui/AgentEventRenderer.vue`         |

:::

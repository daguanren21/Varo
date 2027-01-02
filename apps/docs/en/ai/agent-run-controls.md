# Agent Run Controls

Show pending messages beside your existing input and let users wait, stop, or interrupt the current response. The components emit requests only. Your application owns the draft, permissions, and `ChatClient`. No full chat installation is required.

## Install

```bash
pnpm dlx @varo-ui/cli add --target h5 components/agent-run-controls
pnpm dlx @varo-ui/cli add --target weapp components/agent-run-controls
```

Choose one target and install the npm dependencies reported by the CLI separately. The only Registry dependency is Button and its underlying utilities and styles. Native projects load global styles as described in [Wevu Registry](/en/guide/shadcn-mode).

## API

`AgentMessageQueue` requires `items: readonly AgentQueueItem[]` and accepts `disabled?: boolean`. Each item is `{ id: string, text: string, disabled?: boolean }`. Use unique, stable IDs. An empty queue is hidden. Otherwise it shows the count and full text. `cancel(id: string)` fires only if the item still exists and neither the list nor the item is disabled. The component does not remove messages itself.

`agentQueueItems(snapshot.queue)` keeps the SDK queue ID and plain text from strings or multimodal messages. Media-only entries display “无文本消息” (no text). It does not read media URLs, file handles, or metadata. User text is displayed literally; redact it in the application if necessary.

All `AgentRunControls` props are optional booleans defaulting to `false`. All events have no payload.

| Button                          | Visible when                 | Event       | Application action                                   |
| ------------------------------- | ---------------------------- | ----------- | ---------------------------------------------------- |
| 停止生成 (Stop)                 | `running`                    | `stop`      | `client.stop()`                                      |
| 重试 (Retry)                    | Idle and `retryable`         | `retry`     | `client.reload()` for an ordinary generation failure |
| 加入队列 (Queue)                | `running` and `canQueue`     | `queue`     | Send after the current run succeeds                  |
| 中断并发送 (Interrupt and send) | `running` and `canInterrupt` | `interrupt` | Cancel the current stream and send the new draft now |

`disabled` locks the entire action group. Do not bind it to the ordinary input lock. Revoke `canQueue` and `canInterrupt` to block new messages while keeping Stop available.

## Connect an existing session

This H5 example mounts once per session and uses the application's existing client. The application manages its lifecycle and remounts the view when replacing the client. Weapp uses the same component paths. Import reactivity and lifecycle APIs from `wevu` and hold the client in page logic instead of passing SDK objects through native properties. See [native Web Runtime configuration](./index#native-ai-client-wevu).

```vue
<script setup lang="ts">
import type { ChatClient, ChatClientSnapshot } from '@tanstack/ai-client'
import { computed, onUnmounted, shallowRef } from 'vue'
import { agentQueueItems } from '@/components/agent-ui/agent-run-controls.types'
import AgentMessageQueue from '@/components/agent-ui/AgentMessageQueue.vue'
import AgentRunControls from '@/components/agent-ui/AgentRunControls.vue'

const props = defineProps<{ client: ChatClient, draft: string, allowQueue: boolean, allowInterrupt: boolean }>()
const client = props.client
const snapshot = shallowRef(client.getSnapshot())
const unsubscribe = client.subscribeSnapshot(() => { snapshot.value = client.getSnapshot() })
onUnmounted(unsubscribe)
const items = computed(() => agentQueueItems(snapshot.value.queue))

function grants({ isLoading, status, interruptState: tx }: ChatClientSnapshot) {
  const blocked = tx.hasPendingInterrupts || tx.resuming || tx.interrupts.length > 0 || tx.interruptErrors.length > 0
  const canSend = isLoading && !blocked && Boolean(props.draft.trim())
  return {
    canQueue: canSend && props.allowQueue,
    canInterrupt: canSend && props.allowInterrupt,
    retryable: !isLoading && !blocked && status === 'error',
  }
}
const actions = computed(() => grants(snapshot.value))
async function send(whenBusy: 'queue' | 'interrupt') {
  const current = grants(client.getSnapshot())
  if (whenBusy === 'queue' ? current.canQueue : current.canInterrupt) {
    await client.sendMessage(props.draft, undefined, { whenBusy })
  }
}
async function retry() {
  if (grants(client.getSnapshot()).retryable) { await client.reload() }
}
function stop() {
  if (client.getSnapshot().isLoading) { client.stop() }
}
</script>

<template>
  <AgentMessageQueue :items="items" @cancel="client.cancelQueued($event)" />
  <AgentRunControls
    :running="snapshot.isLoading" :retryable="actions.retryable"
    :can-queue="actions.canQueue" :can-interrupt="actions.canInterrupt"
    @stop="stop" @retry="retry" @queue="send('queue')" @interrupt="send('interrupt')"
  />
</template>
```

`whenBusy: 'queue'` lets the current response finish. Use `snapshot.queue` as the only queue; a resolved promise does not establish delivery. `cancelQueued(id)` removes only entries that have not started sending. `whenBusy: 'interrupt'` performs cancel-and-send in one call and keeps existing queued messages. Calling `stop()` before sending would clear them. A local stop does not guarantee a remote rollback.

Interrupt-and-send does not resolve a pending approval or client tool. Check `interruptState.hasPendingInterrupts` even when there is no visible approval card. While an interrupt is pending, resuming, or awaiting recovery, do not send new input or replace a resume with an ordinary retry. Follow the [interrupt flow](./event-renderer) to finish that transaction.

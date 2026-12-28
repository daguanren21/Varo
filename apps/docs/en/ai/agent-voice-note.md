# Agent Voice Note

Set `enabled` explicitly. Only a user pressing **开始录音** (Start recording) can request the microphone. Each take lasts up to 60 seconds. Pressing **结束录音** (Stop recording) or reaching the limit opens review: inspect the duration and recent volume history, edit an optional note, then discard or confirm. The component does not upload, transcribe or persist recordings.

## Install on demand

Choose one target and install the npm dependencies reported by the CLI. The full `agent-ui` unit is not required.

```bash
pnpm dlx @varo-ui/cli add --target h5 components/agent-voice-note
pnpm dlx @varo-ui/cli add --target weapp components/agent-voice-note
```

Include `src/components/agent-ui` in Tailwind scanning. H5 source imports the component styles. On WeChat, follow [Wevu Registry](/en/guide/shadcn-mode) and load `varo.css`, `varo-button.css`, `varo-icon.css`, `varo-input.css` and `varo-agent.css` globally from `src/styles/`, with `varo.css` first.

- **H5:** Use HTTPS or localhost with `getUserMedia`, `MediaRecorder` and Web Audio. Recording stops just before the limit. If a blocked browser misses the deadline, the recording is discarded rather than reporting a shorter duration. Embedded pages also need microphone permission from their host. Volume comes from time-domain samples. The browser selects the encoding; inspect `blob.type`.
- **WeChat mini programs:** Declare the microphone purpose, obtain privacy consent and allow `scope.record` as required by WeChat. The host must support `wx.getRecorderManager()`, PCM frame events and interruption notifications. Recording uses 16 kHz mono audio; volume is derived from 16-bit PCM samples. Do not use another recording flow concurrently with the global recorder. WeChat does not attach a recording ID to callbacks. Repeated file paths and results inconsistent with the capture window are excluded from review. Verify permission, interruptions and capture on an authorized WeChat host, not just a browser preview.

## API

| Input or event                          | Contract                                                                                                                                                                                                                                                                |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `enabled?: boolean`                     | Defaults to `false`. Enabling the control does not grant system permission. Setting it back to `false` cancels capture and clears unsent content.                                                                                                                       |
| `@send(payload: AgentVoiceNotePayload)` | Fires once on **确认发送** (Confirm send) with one object. H5: `{ blob: Blob, duration: number, note: string }`. WeChat: `{ tempFilePath: string, duration: number, note: string }`. `duration` is in milliseconds. `note` contains the user's text as entered or `''`. |

## Receive a recording locally

This example under `src/` displays the duration without retaining audio. For a mini program, import `shallowRef` from `wevu`, replace `p` with `text` and use the page's JSON configuration.

```vue
<script setup lang="ts">
import type { AgentVoiceNotePayload } from './components/agent-ui/agent-voice-note.types'
import { shallowRef } from 'vue'
import AgentVoiceNote from './components/agent-ui/AgentVoiceNote.vue'

const enabled = shallowRef(true)
const receipt = shallowRef('')
function receive(payload: AgentVoiceNotePayload) {
  if (!enabled.value) { return }
  receipt.value = `Received ${payload.duration / 1000} seconds on this page`
}
</script>

<template>
  <AgentVoiceNote :enabled="enabled" @send="receive" />
  <p v-if="receipt" role="status">
    {{ receipt }}
  </p>
</template>
```

Recheck the active conversation and permissions before accepting a recording. The application owns subsequent handling. The event is not a server acknowledgement, and `tempFilePath` is a temporary path managed by WeChat. Disable or unmount the old component when switching conversations.

Unsupported hosts show **当前环境不支持录音** (Recording unavailable). Permission denial, errors and interruptions do not trigger automatic retries. Cancelling, discarding, hiding the page or unmounting never sends a recording. A system permission prompt may remain visible, but a late grant cannot produce a reviewable recording. WeChat normally needs to report a stop or error before another take can start. If the system interrupts startup or the stop callback never arrives, the user can retry after five seconds.

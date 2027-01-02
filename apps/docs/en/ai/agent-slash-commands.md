# AgentSlashCommands

Type `/` at the start of a message to choose a command. This wrapper around `AgentComposer` proposes controlled draft edits and reports intent. It never makes a request or runs a command.

## Install

Choose one target and install the npm dependencies reported by the CLI. For native global styles, see [Wevu Registry](/en/guide/shadcn-mode). The full `agent-ui` suite is not required.

```bash
pnpm dlx @varo-ui/cli add --target h5 components/agent-slash-commands
pnpm dlx @varo-ui/cli add --target weapp components/agent-slash-commands
```

## Controlled draft

This example records submitted text locally. On Weapp, import `shallowRef` from `wevu` instead of `vue`. The component and type paths are identical.

```vue
<script setup lang="ts">
import type { AgentSlashCommand } from '@/components/agent-ui/agent-slash-commands.types'
import { shallowRef } from 'vue'
import AgentSlashCommands from '@/components/agent-ui/AgentSlashCommands.vue'

const draft = shallowRef('/')
const submitted = shallowRef('')
const commands: readonly AgentSlashCommand[] = [
  { id: 'summary', label: 'Summarize', template: 'Summarize {text} in {count} words.' },
  { id: 'plan', label: 'Plan', template: 'List the next steps.' },
  { id: 'clear', label: 'Clear input' },
]
</script>

<template>
  <AgentSlashCommands
    :model-value="draft"
    :commands="commands"
    @update:model-value="draft = $event"
    @submit="submitted = $event"
  />
</template>
```

## API and interaction

- Required: `modelValue: string` and `commands: readonly AgentSlashCommand[]`. Each command has a unique, nonempty `id: string` without `/`, a `label: string`, and optional `description: string`, `template: string` and `disabled: boolean`.
- `placeholder?: string` sets the input hint. `disabled?: boolean` or `busy?: boolean` blocks editing, selection and submission. `submitDisabled?: boolean` blocks only submission, not draft edits. Booleans default to `false`.
- Command detection ignores leading whitespace. The keyword after `/` matches IDs, labels and descriptions case-insensitively. On H5, Up/Down skip disabled commands, Enter chooses the highlighted command and Escape dismisses the menu. IME input retains its keys. On Weapp, tap to choose or dismiss. Dismissal keeps the draft. A leading `/` blocks sending even when there are no matches.
- Each `{name}` is required. Repeated names share one input. Choose **插入草稿** (Insert draft) to insert trimmed values as literal text. Changing the query, removing or disabling the command, or changing its template cancels the editor.
- Selecting a command without fields or completing the editor emits `update:modelValue(string)` followed by `command(id: string)`. A command without a template clears the query. The application must accept the draft update. `command` does not authorize execution.
- A separate send action on ordinary nonblank text emits `submit(string)` with trimmed text. The application decides whether to accept, transmit and clear the draft.

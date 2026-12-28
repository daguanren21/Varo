# AgentApproval

A card for human approval, with choices, rejection, and confirmation.

## Demo

<AgentComponentDemo component="approval" locale="en" />

## Basic Usage

```vue
<script setup lang="ts">
import type { AgentApprovalPreview } from '@/components/agent-ui/presentation'
import { ref } from 'vue'
import { AgentApproval } from '@/components/agent-ui/conversation'

const value = ref('')
const choices = [{ label: 'Publish today', value: 'today' }, { label: 'Publish tomorrow', value: 'tomorrow' }]
const preview: AgentApprovalPreview = {
  requestedBy: 'Content team',
  action: 'Publish a notice',
  parameters: 'One homepage notice',
  impact: 'All visitors',
  riskLevel: 'Medium',
  reversibility: 'Can unpublish, but cannot recall notifications',
}
</script>

<template>
  <AgentApproval v-model:value="value" title="Confirm publication" :choices="choices" :preview="preview" />
</template>
```

## Props

| Prop           | Type                   | Default             | Description                                                                                           |
| -------------- | ---------------------- | ------------------- | ----------------------------------------------------------------------------------------------------- |
| `approveText`  | `string`               | `确认` / `确认执行` | Approve label (H5 / Weapp)                                                                            |
| `choices`      | `AgentChoice[]`        | `[]`                | Approval choices                                                                                      |
| `defaultValue` | `string`               | `''`                | Initial choice when `value` is absent. An explicit empty string remains controlled.                   |
| `warning`      | `string`               | `—`                 | Warning displayed before the action buttons                                                           |
| `description`  | `string`               | `—`                 | Description                                                                                           |
| `disabled`     | `boolean`              | `false`             | Prevent selection, approval and rejection for ineligible or submitting transactions                   |
| `preview`      | `AgentApprovalPreview` | `—`                 | Both targets accept the six optional strings above. Blank, non-string and unknown fields are ignored. |
| `statusText`   | `string`               | `需要你的确认`      | Status label; does not change `disabled`                                                              |
| `rejectText`   | `string`               | `拒绝`              | Reject label                                                                                          |
| `title`        | `string`               | `required`          | Approval title                                                                                        |
| `value`        | `string`               | `—`                 | Controlled selection; changes when accepted by the host                                               |

## Events

| Event          | Payload  | Description   |
| -------------- | -------- | ------------- |
| `approve`      | `string` | Approved      |
| `reject`       | `void`   | Rejected      |
| `update:value` | `string` | Update choice |

The standalone card emits the selected value on `approve` and no payload on `reject`. Import `AgentChoice` from `@/components/agent-ui/types`. The card displays redacted, application-approved text. It does not infer risk or execute tools.

With choices, the selection must match a currently enabled option to confirm. Replace revoked selections and clear the old value when switching to a decision without choices.

For SDK approvals, use [AgentEventRenderer](./event-renderer). It passes `metadata.varoApprovalPreview` from `tool-approval` and `server-tool-approval` to `preview`. Both decisions emit only the interrupt ID. Look up the live interrupt with `client.getInterrupts()`; a choice value is not an ID.

## Slots

| Slot      | Description        |
| --------- | ------------------ |
| `default` | Additional content |

::: info Target notes

| Target | Import                                                 |
| ------ | ------------------------------------------------------ |
| H5     | Named export from `@/components/agent-ui/conversation` |
| weapp  | `@/components/agent-ui/AgentApproval.vue`              |

:::

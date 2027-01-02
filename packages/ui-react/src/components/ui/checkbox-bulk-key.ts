// Generated from registry/components/checkbox/checkbox-bulk-key.ts; edit the Registry source.
import type { CheckboxGroupItem, CheckboxValue } from '@varo-ui/headless'

// A delayed native tap must not select a replacement page. JSON keeps typed
// values and punctuation distinct without putting row data in the host tree.
export function checkboxBulkKey(items: readonly CheckboxGroupItem[]) {
  const eligible: CheckboxValue[] = []
  for (const item of items) {
    if (!item.disabled && !item.readonly) { eligible.push(item.value) }
  }
  return JSON.stringify(eligible)
}

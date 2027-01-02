# Searchbar

## Demo

<FormComponentDemo example="searchbar" locale="en" />

## React on WeChat {#weapp-react}

Install editable source with `varo add --target weapp-react searchbar` or import from `@varo-ui/react`. Register [varoReactHosts()](/en/guide/installation#weapp-react-hosts) for keyboard confirmation and native input attributes:

```tsx
import { VSearchbar } from '@varo-ui/react'

export function Search({ find }: { find: (query: string) => void }) {
  return (
    <VSearchbar
      inputAriaLabel="Search items"
      confirmType="search"
      maxLength={24}
      onSearch={find}
      onClear={() => find('')}
    />
  )
}
```

`onSearch` submits the same accepted value from the button and keyboard. When supplying `value`, update it from `onChange`. `onFocus` and `onBlur` receive host events. `autoFocus` and `focus` follow [VInput](/en/components/input#weapp-react). Without the plugin, omit extended attributes and submit with the search button.

`adjustPosition`, `cursorSpacing`, `confirmHold`, `holdKeyboard` and `onKeyboardHeightChange` are forwarded to [VInput](/en/components/input#weapp-react). Height changes never submit a search.

For [suggestions and history](/en/components/search-suggestions), render `VSearchSuggestions` alongside the search bar. Update the draft and candidates in `onChange`. Share submission logic between `onSearch` and the panel's `onSelect`, updating the controlled `value` on selection too. Call `record` from `useSearchHistory` only for searches you want to remember.

## Props

| Prop             | Type      | Default     | Description                          |
| ---------------- | --------- | ----------- | ------------------------------------ |
| `value`          | `string`  | `''`        | Search value                         |
| `placeholder`    | `string`  | `'Search'`  | Placeholder                          |
| `inputAriaLabel` | `string`  | `undefined` | Accessible name for the search input |
| `actionText`     | `string`  | `''`        | Action button text                   |
| `clearable`      | `boolean` | `true`      | Show a clear button                  |
| `disabled`       | `boolean` | `false`     | Disable input                        |

## Events

DOM event types below apply only to H5. Native event payloads follow the corresponding SFC and host contract, not browser `MouseEvent` / `FocusEvent`.

| Event          | Payload      | Description   |
| -------------- | ------------ | ------------- |
| `update:value` | `string`     | Value changed |
| `search`       | `string`     | Submit search |
| `clear`        | `MouseEvent` | Clear value   |
| `cancel`       | `void`       | Click action  |
| `focus`        | `FocusEvent` | Input focused |
| `blur`         | `FocusEvent` | Input blurred |

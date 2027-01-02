# Notify

`VNotify` is available only on WeChat `weapp-react`. Follow the [setup guide](/en/guide/installation#weapp-react) to enable dynamic rendering and load global styles. No extended host plugin is required.

```bash
pnpm dlx @varo-ui/cli add --target weapp-react notify
```

For source installation, import from `src/components/ui/notify`. The example uses the npm package. A notification is fixed at the top and reserves no layout space. Use inline [TextEllipsis](/en/components/text-ellipsis) for longer instructions.

## Show and replace a notification

```tsx
import { VNotify } from '@varo-ui/react'
import { Button } from '@weapp-vite/react'
import { useState } from 'react'

export function Departure() {
  const [notice, setNotice] = useState<'info' | 'warning'>()
  return (
    <>
      <VNotify
        visible={notice != null}
        type={notice}
        message={notice === 'warning' ? 'Use the east gate in rain' : 'Meet at the south gate at 8:30'}
        onClose={() => setNotice(undefined)}
      />
      <Button onTap={() => setNotice('info')}>Meeting point</Button>
      <Button onTap={() => setNotice('warning')}>Rain plan</Button>
    </>
  )
}
```

## API

- `message: string | number` is required. An empty string hides the notice and cancels its timer. Numeric `0` is displayed. `type` accepts `info` (default), `success`, `warning` or `danger`. Describe the outcome in the text, not just through color.
- `visible` controls visibility. Omit it to initialize from `defaultVisible` (default `false`). Changing the message does not reopen a dismissed uncontrolled notification. Change its React `key` to mount a new instance.
- `duration` defaults to `3000` ms and accepts integers from `0` to `2147483647`. Set `0` to disable automatic dismissal. Changing `message`, `type` or `duration` while visible restarts the timer; changing callbacks alone does not. Hiding or unmounting cancels the timer.
- `closeable` defaults to `true`. The native button uses `closeText` or the configured `messages.close`. If both the button and timer are disabled, the parent must hide the notice.
- A manual dismissal or timeout calls `onVisibleChange(false)`, then `onClose('manual' | 'timeout')`. In controlled mode these are requests: the owner must update `visible`. A manual request cancels the current timer. Parent visibility changes do not emit requests.
- `id`, `className` and `style` apply to `.varo-notify`. Each instance presents one message, not a global queue.

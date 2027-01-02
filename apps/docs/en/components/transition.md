# Transition

`VTransition` is available only on WeChat `weapp-react`. Follow the [setup guide](/en/guide/installation#weapp-react) to enable dynamic rendering and load global styles. No extended host plugin is required.

```bash
pnpm dlx @varo-ui/cli add --target weapp-react transition
```

For source installation, import from `src/components/ui/transition`. The example uses the npm package.

## Keep content mounted for exit

```tsx
import { VTransition } from '@varo-ui/react'
import { Button, Text } from '@weapp-vite/react'
import { useState } from 'react'

export function Directions() {
  const [visible, setVisible] = useState(false)
  return (
    <>
      <Button onTap={() => setVisible(!visible)}>{visible ? 'Hide route' : 'Show route'}</Button>
      <VTransition visible={visible}>
        <Text>Start at the south gate and walk east along the lake.</Text>
      </VTransition>
    </>
  )
}
```

Keep `VTransition` mounted and toggle only `visible`. Conditionally removing the wrapper or its children leaves nothing to fade out. Put the trigger outside the transition.

## API

- `visible: boolean` is required. The first reveal fades in from transparent using `.varo-transition--enter-from`, `--enter`, then `--entered`. The `--leave` phase blocks pointer taps. Reversing direction cancels the previous phase and retargets the current opacity.
- `duration` defaults to `180` ms and accepts integers from `0` to `2147483647` per fade. The initial reveal publishes its starting style separately. Timers drive completion without requiring native animation events.
- `reducedMotion` inherits the global setting. Set it to `true` or use `duration={0}` to settle immediately without a timer. Hosts that support the system motion media query also suppress CSS motion. Set `reducedMotion` explicitly to shorten the component lifecycle as well.
- `unmountOnExit` defaults to `true`, removing the subtree after exit. Set `false` to hide it with `.varo-transition--hidden` and preserve local state. Child effects remain active.
- `onAfterEnter()` and `onAfterLeave()` run after the corresponding final state commits. Initial hidden state, interrupted phases and direct unmount do not emit completion callbacks. Unmount cancels timers.
- `id`, `className` and `style` apply to `.varo-transition`. The wrapper adds one host `View` around `children`; account for [template depth](/en/guide/installation#weapp-react-depth) when nesting it.

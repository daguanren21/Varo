# CountDown

`VCountDown` displays time-limited notices for `weapp-react` on WeChat. Pass the remaining duration in milliseconds as `time`, not a timestamp. The timer is for presentation. Your service still determines order, inventory, and promotion validity.

## Setup

Follow [React on WeChat](/en/guide/installation#weapp-react) and load global styles. Built-in hosts are sufficient; no `varoReactHosts()` is needed. Run `varo add --target weapp-react countdown` and import from `src/components/ui/countdown` for editable source. With npm:

```tsx
import type { CountDownInstance } from '@varo-ui/react'
import { VCountDown } from '@varo-ui/react'
import { Button } from '@weapp-vite/react'
import { useRef } from 'react'

export function Offer({ expire }: { expire: () => void }) {
  const clock = useRef<CountDownInstance>(null)
  return (
    <>
      <VCountDown ref={clock} time={90000} format="mm:ss" autoStart={false} onEnd={expire} />
      <Button onTap={() => clock.current?.start()}>Start or resume</Button>
      <Button onTap={() => clock.current?.pause()}>Pause</Button>
      <Button onTap={() => clock.current?.reset()}>Reset</Button>
    </>
  )
}
```

## Timing and controls

- `time` must be a non-negative safe integer. `autoStart` defaults to `true`. Changing `time` or calling `reset()` restores the full duration and follows `autoStart`.
- `pause()` preserves the actual remaining duration. `start()` resumes from that point. Reset before starting a completed timer again. Unmounting clears scheduled work.
- `format` defaults to `HH:mm:ss`. Use `DD`, `HH`, `mm`, `ss`, and fractional seconds `S`, `SS`, or `SSS`. Omitted larger units accumulate in the next unit: 90 minutes displays as `90:00` with `mm:ss`.
- `onChange(remaining)` receives remaining milliseconds. `onEnd()` fires once per completed run, including when a zero-duration timer starts. Display rounds up to the smallest visible unit. Fractional updates use a cadence of at least 50ms. The clock corrects for elapsed time on refresh and may skip intermediate ticks.

## Custom display

To render time inside another control, call `useCountDown({ time, format, autoStart, onChange, onEnd })`. It returns `text`, `remaining`, `running`, `start`, `pause`, and `reset`. Each call creates an independent timer; use one instance per countdown.

The WeChat React playground's locker fee calculator combines the timer with [Price](/en/components/price) to restore the original amount on expiry.

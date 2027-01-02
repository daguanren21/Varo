// Generated from registry/components/countdown/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { Ref } from 'react'
import type { ClassValue } from '../../lib/cn'
import { Text } from '@weapp-vite/react'
import { useImperativeHandle, useLayoutEffect, useMemo, useState } from 'react'
import { cn } from '../../lib/cn'

export interface CountDownOptions {
  autoStart?: boolean
  format?: string
  onChange?: (remainingMs: number) => void
  onEnd?: () => void
  time: number
}

export interface CountDownInstance {
  start: () => void
  pause: () => void
  reset: () => void
}

export interface CountDownState extends CountDownInstance {
  remaining: number
  running: boolean
  text: string
}

export interface VCountDownProps extends CountDownOptions {
  className?: ClassValue
  id?: string
  ref?: Ref<CountDownInstance>
  style?: MiniProgramHostProps['style']
}

const units: [RegExp, number][] = [[/DD/g, 86400000], [/HH/g, 3600000], [/mm/g, 60000], [/ss/g, 1000]]

function parseFormat(format: string) {
  if (typeof format !== 'string' || !/DD|HH|mm|ss|S/.test(format) || /SSSS/.test(format)) {
    throw new RangeError('VCountDown format requires DD, HH, mm, ss, S, SS or SSS')
  }
  const fields = units.filter(([token]) => format.includes(token.source))
  const digits = format.includes('SSS') ? 3 : format.includes('SS') ? 2 : format.includes('S') ? 1 : 0
  const precision = digits ? 10 ** (3 - digits) : fields[fields.length - 1][1]
  return {
    cadence: Math.max(50, Math.min(1000, precision)),
    text(remaining: number) {
      // Round up once at the smallest visible unit, before carrying into larger units.
      let rest = Math.ceil(remaining / precision)
      let text = format
      for (const [token, size] of fields) {
        const scale = size / precision
        text = text.replace(token, String(Math.floor(rest / scale)).padStart(token.source.length, '0'))
        rest %= scale
      }
      if (!digits) { return text }
      const fraction = String(rest).padStart(digits, '0')
      return text.replace(/S+/g, token => fraction.slice(0, fraction.length - digits + token.length))
    },
  }
}

interface Snapshot {
  time: number
  remaining: number
  running: boolean
}

function createClock(initial: Snapshot, publish: (next: Snapshot) => void) {
  let state = initial
  let options: CountDownOptions
  let cadence: number
  let connected = false
  let ended = false
  let sampledAt: number
  let timer: ReturnType<typeof setTimeout> | undefined
  let revision = 0

  function cancel() {
    revision++
    if (timer !== undefined) {
      clearTimeout(timer)
      timer = undefined
    }
  }

  function update(remaining: number, running: boolean) {
    cancel()
    if (state.time !== options.time || state.remaining !== remaining || state.running !== running) {
      state = { time: options.time, remaining, running }
      publish(state)
    }
    if (running) {
      const current = revision
      const boundary = remaining % cadence || cadence
      // A late fractional tick can land just before a boundary. Skip that
      // boundary instead of issuing back-to-back renders, but never defer zero.
      const delay = cadence < 1000 ? Math.min(remaining, Math.max(50, boundary)) : boundary
      timer = setTimeout(() => {
        if (current === revision) { tick() }
      }, delay)
    }
  }

  function tick(pause = false) {
    // Charge elapsed time, not timer firings. Rebase a backwards clock change
    // without extending the countdown or waiting for the old timestamp.
    const now = Date.now()
    const remaining = Math.max(0, state.remaining - Math.max(0, now - sampledAt))
    sampledAt = now
    const changed = remaining !== state.remaining
    ended = remaining === 0
    // onChange(0) may reset the clock. The completed run still owns its
    // notification, but must not change the new run's state or timer.
    const notifyEnd = ended ? options.onEnd : undefined
    update(remaining, !pause && !ended)
    if (changed) { options.onChange?.(remaining) }
    if (connected) { notifyEnd?.() }
  }

  function begin(remaining: number, play: boolean) {
    ended = play && remaining === 0
    if (play) { sampledAt = Date.now() }
    update(remaining, play && !ended)
    if (ended) { options.onEnd?.() }
  }

  function start() {
    if (connected && !state.running && !ended) { begin(state.remaining, true) }
  }

  function pause() {
    if (connected && state.running) { tick(true) }
  }

  function reset() {
    if (connected) { begin(options.time, options.autoStart !== false) }
  }

  return {
    start,
    pause,
    reset,
    connect(next: CountDownOptions, interval: number) {
      const replace = !options || next.time !== options.time
      const refresh = !connected || interval !== cadence
      options = next
      cadence = interval
      connected = true
      if (replace) { reset() }
      else if (refresh && state.running) { tick() }
    },
    disconnect() {
      // Activity hides effects, not elapsed time. Preserve the last observation.
      connected = false
      cancel()
    },
  }
}

export function useCountDown(options: CountDownOptions): CountDownState {
  const { time, autoStart = true, format = 'HH:mm:ss' } = options
  if (!Number.isSafeInteger(time) || time < 0) {
    throw new RangeError('VCountDown time must be a non-negative safe integer in milliseconds')
  }
  const display = useMemo(() => parseFormat(format), [format])
  const [state, publish] = useState(() => ({ time, remaining: time, running: autoStart && time > 0 }))
  const [clock] = useState(() => createClock(state, publish))
  useLayoutEffect(() => { clock.connect(options, display.cadence) })
  useLayoutEffect(() => clock.disconnect, [clock])

  const remaining = state.time === time ? state.remaining : time
  const running = state.time === time ? state.running : autoStart && time > 0
  const { start, pause, reset } = clock
  return { text: display.text(remaining), remaining, running, start, pause, reset }
}

export function VCountDown(props: VCountDownProps) {
  const { text, start, pause, reset } = useCountDown(props)
  useImperativeHandle(props.ref, () => ({ start, pause, reset }), [start, pause, reset])
  return <Text id={props.id} className={cn('varo-countdown', props.className)} style={props.style}>{text}</Text>
}

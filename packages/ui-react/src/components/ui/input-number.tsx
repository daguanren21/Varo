// Generated from registry/components/input-number/react.tsx; edit the Registry source.
import type { HostEventHandler, MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import type { ChangeGuardOptions, TextFieldBinding } from '../../lib/varo-primitives'
import { ref, useNumberFieldRoot } from '@varo-ui/headless'
import { Button, Input, View } from '@weapp-vite/react'
import { useLayoutEffect, useRef, useState } from 'react'
import { cn } from '../../lib/cn'
import { useChangeGuard, useControllableValue, useNativeInput } from '../../lib/varo-primitives'
import { NativeTouchView } from '../../lib/varo-react-host'

export interface VInputNumberProps extends ChangeGuardOptions<number> {
  className?: ClassValue
  defaultValue?: number
  disabled?: boolean
  id?: string
  longPress?: boolean
  max?: number
  min?: number
  onChange?: (value: number) => void
  precision?: number
  readOnly?: boolean
  step?: number
  style?: MiniProgramHostProps['style']
  value?: number
}

type Step = 'increment' | 'decrement'

interface Point {
  clientX: number
  clientY: number
  identifier?: number
}

interface Press {
  action: Step
  start: Point
  repeated: boolean
  expected?: number
  timer?: ReturnType<typeof setTimeout>
}

function points(event: Parameters<HostEventHandler>[0], name: 'touches' | 'changedTouches'): Point[] {
  const list: unknown = Reflect.get(event.nativeEvent, name) ?? event.detail[name]
  return Array.isArray(list) ? list : []
}

export function VInputNumber(props: VInputNumberProps) {
  const control = useControllableValue(props.value, props.defaultValue ?? 0, props.onChange)
  const press = useRef<Press | null>(null)
  const skipTap = useRef<Step | null>(null)
  const { state, events } = useNumberFieldRoot({
    value: control.value,
    onValueChange: next => request(next),
    disabled: ref(props.disabled),
    max: ref(props.max),
    min: ref(props.min),
    precision: ref(props.precision),
    readonly: ref(props.readOnly),
    step: ref(props.step),
  })
  const { request, cancel } = useChangeGuard(() => state.value.value, (next) => {
    if (press.current?.repeated) { press.current.expected = next }
    control.onUpdate(next)
  }, props, !state.interactive.value)
  const latest = useRef(events)
  const current = state.value.value
  const canDecrease = state.canDecrease.value
  const canIncrease = state.canIncrease.value

  function stop(interrupted: boolean) {
    const active = press.current
    if (!active) { return }
    if (active.timer !== undefined) { clearTimeout(active.timer) }
    if (active.repeated) { cancel() }
    if (interrupted || active.repeated) { skipTap.current = active.action }
    press.current = null
  }

  function schedule(active: Press, delay: number) {
    active.timer = setTimeout(() => {
      if (press.current !== active) { return }
      active.timer = undefined
      // A hold owns its step even when an earlier tap proposed the same value.
      if (!active.repeated) { cancel() }
      active.repeated = true
      latest.current[active.action]()
    }, delay)
  }

  useLayoutEffect(() => { latest.current = events })
  useLayoutEffect(() => () => {
    stop(true)
    cancel()
  }, [props.disabled, props.readOnly, props.min, props.max, props.step, props.precision, props.longPress, !!props.beforeChange, props.value === undefined])
  useLayoutEffect(() => {
    cancel()
    const active = press.current
    if (!active) { return }
    // Repeat only after React commits the proposed value. A pending validator
    // or a controlled parent that declined the step must never be polled.
    if (active.expected !== current || !(active.action === 'increment' ? canIncrease : canDecrease)) {
      stop(true)
      return
    }
    active.expected = undefined
    schedule(active, 150)
  }, [current, props.value])

  const binding = useNativeInput(state, (text) => {
    stop(true)
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text.trim()) || !events.input(Number(text))) {
      cancel()
    }
  })
  // Erasing the last digit starts a replacement, not a commit of zero. Keep
  // the accepted number as a hint even on hosts without blur/confirm events.
  const [erasedValue, setErasedValue] = useState<number>()
  const erased = !binding.disabled && erasedValue === state.value.value
  if (erasedValue !== undefined && !erased) { setErasedValue(undefined) }
  const finish = () => setErasedValue(undefined)
  const edit: HostEventHandler = (event) => {
    if (binding.disabled) { return }
    if (event.type === 'input' && event.detail.value === '') {
      stop(true)
      cancel()
      setErasedValue(state.value.value)
      return
    }
    if (erased) { finish() }
    if (event.type === 'change') { binding.onChange(event) }
    else { binding.onInput(event) }
  }

  const input = {
    value: erased ? '' : binding.value,
    disabled: binding.disabled,
    onInput: edit,
    onChange: edit,
    onBlur: erased ? finish : undefined,
    onConfirm: erased ? finish : undefined,
  } satisfies Partial<TextFieldBinding['input']>

  const classes = cn(
    'varo-input-number',
    `varo-disabled-${state.disabled.value}`,
    `varo-readonly-${state.readonly.value}`,
    props.className,
  )

  function button(action: Step, enabled: boolean) {
    const name = action === 'increment' ? 'plus' : 'minus'
    const key = `${name}:${enabled}`
    const className = cn(`varo-input-number__${name}`, !enabled && 'varo-input-number__control--disabled')
    if (!props.longPress || !enabled) {
      return <Button key={key} className={className} disabled={!enabled} onTap={events[action]} />
    }

    const start: HostEventHandler = (event) => {
      if (press.current) { return }
      const touches = points(event, 'touches')
      const point = touches[0] ?? points(event, 'changedTouches')[0]
      if (touches.length > 1 || !Number.isFinite(point?.clientX) || !Number.isFinite(point?.clientY)) { return }
      skipTap.current = null
      const active: Press = { action, start: point, repeated: false }
      press.current = active
      schedule(active, 500)
    }
    const track: HostEventHandler = (event) => {
      const active = press.current
      if (active?.action !== action) { return }
      const changed = points(event, 'changedTouches')
      const moving = event.type === 'touchmove'
      const list = changed.length ? changed : points(event, 'touches')
      const point = list.find(touch => touch.identifier === active.start.identifier)
      if ((moving || changed.length) ? !point : point) { return }
      if (!moving) { stop(event.type === 'touchcancel') }
      else if (point && Math.hypot(point.clientX - active.start.clientX, point.clientY - active.start.clientY) > 10) { stop(true) }
    }
    function tap() {
      if (skipTap.current === action) { skipTap.current = null; return }
      if (press.current) { return }
      events[action]()
    }
    return (
      <NativeTouchView
        key={key}
        className="varo-input-number__hold"
        value={{}}
        onTap={tap}
        onTouchStart={start}
        onTouchMove={track}
        onTouchEnd={track}
        onTouchCancel={track}
      >
        <Button className={className} />
      </NativeTouchView>
    )
  }

  return (
    <View className={classes} style={props.style}>
      {button('decrement', canDecrease)}
      <Input
        key={binding.disabled ? 'locked' : 'editable'}
        {...input}
        id={props.id}
        className="varo-input-number__input"
        type="digit"
        placeholder={erased ? binding.value : undefined}
      />
      {button('increment', canIncrease)}
    </View>
  )
}

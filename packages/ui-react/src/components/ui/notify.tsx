// Generated from registry/components/notify/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import { Button, Text, View } from '@weapp-vite/react'
import { useEffectEvent, useLayoutEffect, useRef } from 'react'
import { cn } from '../../lib/cn'
import { useVaroConfig } from '../../lib/varo-config'
import { useControllableValue } from '../../lib/varo-primitives'

export interface VNotifyProps {
  className?: ClassValue
  closeable?: boolean
  closeText?: string
  defaultVisible?: boolean
  duration?: number
  id?: string
  message: string | number
  onClose?: (reason: 'manual' | 'timeout') => void
  onVisibleChange?: (visible: boolean) => void
  style?: MiniProgramHostProps['style']
  type?: 'info' | 'success' | 'warning' | 'danger'
  visible?: boolean
}

export function VNotify({
  className,
  closeable = true,
  closeText,
  defaultVisible = false,
  duration = 3000,
  id,
  message,
  onClose,
  onVisibleChange,
  style,
  type = 'info',
  visible,
}: VNotifyProps) {
  const { messages } = useVaroConfig()
  const control = useControllableValue(visible, defaultVisible, onVisibleChange)
  const shown = control.value.value && message !== ''
  const cancelTimer = useRef<(() => void) | undefined>(undefined)
  if (!Number.isInteger(duration) || duration < 0 || duration > 2147483647) {
    throw new RangeError('VNotify duration must be an integer from 0 to 2147483647 ms')
  }

  function dismiss(reason: 'manual' | 'timeout') {
    if (!control.value.value) { return }
    cancelTimer.current?.()
    control.onUpdate(false)
    onClose?.(reason)
  }

  // Callback changes should neither extend a message nor call a retired owner.
  const expire = useEffectEvent(() => dismiss('timeout'))
  useLayoutEffect(() => {
    if (!shown || !duration) { return }
    const handle = setTimeout(() => {
      if (cancelTimer.current === cancel) { expire() }
    }, duration)
    function cancel() {
      if (cancelTimer.current !== cancel) { return }
      clearTimeout(handle)
      cancelTimer.current = undefined
    }
    cancelTimer.current = cancel
    return cancel
  }, [shown, message, type, duration])

  if (!shown) { return null }
  return (
    <View id={id} className={cn('varo-notify', `varo-notify--${type}`, className)} style={style} onTap={event => event.stopPropagation()}>
      <Text className="varo-notify__message">{message}</Text>
      {closeable && (
        <Button
          key={`${type}:${message}`}
          className="varo-notify__close"
          onTap={(event) => {
            event.stopPropagation()
            dismiss('manual')
          }}
        >
          {closeText?.trim() || messages.close}
        </Button>
      )}
    </View>
  )
}

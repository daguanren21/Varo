// Generated from registry/components/transition/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { View } from '@weapp-vite/react'
import { useLayoutEffect, useRef, useState } from 'react'
import { cn } from '../../lib/cn'
import { useVaroConfig } from '../../lib/varo-config'
import { mergeStyle } from '../../lib/varo-style'

type Phase = 'hidden' | 'enter-from' | 'enter' | 'entered' | 'leave'

export interface VTransitionProps {
  children?: ReactNode
  className?: ClassValue
  duration?: number
  id?: string
  onAfterEnter?: () => void
  onAfterLeave?: () => void
  reducedMotion?: boolean
  style?: MiniProgramHostProps['style']
  unmountOnExit?: boolean
  visible: boolean
}

export function VTransition({
  children,
  className,
  duration = 180,
  id,
  onAfterEnter,
  onAfterLeave,
  reducedMotion,
  style,
  unmountOnExit = true,
  visible,
}: VTransitionProps) {
  const config = useVaroConfig()
  const ms = (reducedMotion ?? config.reducedMotion) ? 0 : duration
  const [phase, setPhase] = useState<Phase>(visible ? 'enter-from' : 'hidden')
  const previous = useRef(phase)
  if (!Number.isInteger(duration) || duration < 0 || duration > 2147483647) {
    throw new RangeError('VTransition duration must be an integer from 0 to 2147483647 ms')
  }

  useLayoutEffect(() => {
    const target = visible ? 'entered' : 'hidden'
    if (phase === target) { return }
    if (!ms || (!visible && phase === 'enter-from')) { setPhase(target); return }
    if (visible && phase === 'hidden') { setPhase('enter-from'); return }
    if (visible && phase === 'leave') { setPhase('enter'); return }
    if (!visible && phase !== 'leave') { setPhase('leave'); return }

    // Publish the starting style separately. Reversals retarget the current opacity.
    const starting = phase === 'enter-from'
    let active = true
    const timer = setTimeout(() => {
      if (active) { setPhase(starting ? 'enter' : target) }
    }, starting ? 16 : ms)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [visible, phase, ms])

  useLayoutEffect(() => {
    if (previous.current === phase) { return }
    previous.current = phase
    if (visible && phase === 'entered') { onAfterEnter?.() }
    if (!visible && phase === 'hidden') { onAfterLeave?.() }
  }, [visible, phase, onAfterEnter, onAfterLeave])

  if (phase === 'hidden' && unmountOnExit) { return null }
  return (
    <View
      id={id}
      className={cn('varo-transition', `varo-transition--${phase}`, className)}
      style={mergeStyle({ '--varo-transition-duration': `${ms}ms` }, style)}
    >
      {children}
    </View>
  )
}

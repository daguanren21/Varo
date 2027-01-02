import type { HostEventHandler } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { ref, usePressableRoot } from '@varo-ui/headless'
import { Button } from '@weapp-vite/react'
import * as stylex from 'weapp-stylex'
import { cn } from '../../lib/cn'
import { brand } from './brand.styles'

export interface BrandButtonProps {
  children: ReactNode
  className?: ClassValue
  disabled?: boolean
  onClick?: HostEventHandler
  tone?: 'primary' | 'quiet'
}

export function BrandButton({ children, className, disabled, onClick, tone }: BrandButtonProps) {
  const { state, events } = usePressableRoot({ disabled: ref(disabled) })
  const locked = !state.interactive.value
  const sx = stylex.props(brand.base, tone === 'quiet' ? brand.quiet : brand.primary, locked && brand.disabled)
  return (
    <Button
      className={cn('brand-button inline-flex min-h-11 items-center justify-center px-4 font-semibold', sx.className, className)}
      style={sx.style}
      disabled={locked}
      onTap={(event) => { if (events.click(event)) { onClick?.(event) } }}
    >
      {children}
    </Button>
  )
}

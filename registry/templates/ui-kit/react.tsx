import type { HostEventHandler } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import type { BrandScheme, BrandTone } from './brand.styles'
import { ref, usePressableRoot } from '@varo-ui/headless'
import { Button } from '@weapp-vite/react'
import * as stylex from 'weapp-stylex'
import { cn } from '../../lib/cn'
import { brand, brandTone } from './brand.styles'

export interface BrandButtonProps {
  children: ReactNode
  className?: ClassValue
  disabled?: boolean
  onClick?: HostEventHandler
  scheme?: BrandScheme
  tone?: BrandTone
}

export function BrandButton({ children, className, disabled, onClick, scheme, tone }: BrandButtonProps) {
  const { state, events } = usePressableRoot({ disabled: ref(disabled) })
  const locked = !state.interactive.value
  const sx = stylex.props(brand.base, brandTone(tone, scheme), locked && brand.disabled)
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

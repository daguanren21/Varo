import type { HostEventHandler } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import type { BrandScheme, BrandTone } from './brand.styles'
import { ref, usePressableRoot } from '@varo-ui/headless'
import { Button } from '@weapp-vite/react'
import { brandClasses } from './brand.styles'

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
  return (
    <Button
      className={brandClasses(tone, scheme, locked, className)}
      disabled={locked}
      onTap={(event) => { if (events.click(event)) { onClick?.(event) } }}
    >
      {children}
    </Button>
  )
}

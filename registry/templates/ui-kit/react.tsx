import type { HostEventHandler } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import type { SlotClasses } from '../../lib/variants'
import type { BrandVariants } from './brand.variants'
import { ref, usePressableRoot } from '@varo-ui/headless'
import { Button, View } from '@weapp-vite/react'
import { brandRecipe } from './brand.variants'

export interface BrandButtonProps extends BrandVariants {
  children: ReactNode
  className?: ClassValue
  classNames?: SlotClasses<typeof brandRecipe>
  onClick?: HostEventHandler
}

export function BrandButton({ children, className, classNames, disabled, onClick, scheme, size, tone, variant }: BrandButtonProps) {
  const { state, events } = usePressableRoot({ disabled: ref(disabled) })
  const locked = !state.interactive.value
  const classes = brandRecipe({ scheme, size, tone, variant, disabled: locked }, classNames, className)
  return (
    <Button
      className={classes.root}
      disabled={locked}
      onTap={(event) => { if (events.click(event)) { onClick?.(event) } }}
    >
      <View className={classes.label}>{children}</View>
    </Button>
  )
}

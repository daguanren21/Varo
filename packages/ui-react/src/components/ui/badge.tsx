// Generated from registry/components/badge/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import type { SlotClasses, VariantProps } from '../../lib/variants'
import { View } from '@weapp-vite/react'
import { badgeRecipe } from './badge.variants'

export interface VBadgeProps extends VariantProps<typeof badgeRecipe> {
  children?: ReactNode
  className?: ClassValue
  classNames?: SlotClasses<typeof badgeRecipe>
  content?: number | string
  id?: string
  max?: number
  showZero?: boolean
  style?: MiniProgramHostProps['style']
}

export function VBadge({
  children,
  className,
  classNames,
  content,
  dot = false,
  id,
  max = 99,
  showZero = false,
  size,
  style,
  tone,
  variant,
}: VBadgeProps) {
  const label = children ?? content
  if (!dot && (label == null || typeof label === 'boolean' || (!showZero && label === 0))) {
    return null
  }
  const classes = badgeRecipe({ dot, size, tone, variant }, classNames, className)
  const displayContent = typeof label === 'number' && label > max ? `${max}+` : label
  // Plain counts in navigation already reach the final stock template level.
  // Stateful children must keep their parent when overrides change.
  const bareText = classNames?.content == null && (typeof displayContent === 'string' || typeof displayContent === 'number')
  return (
    <View id={id} className={classes.root} style={style}>
      {!dot && (bareText ? displayContent : <View className={classes.content}>{displayContent}</View>)}
    </View>
  )
}

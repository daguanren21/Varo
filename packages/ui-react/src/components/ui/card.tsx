// Generated from registry/components/card/react.tsx; edit the Registry source.
import type { HostEventHandler, MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import type { SlotClasses, VariantProps } from '../../lib/variants'
import { View } from '@weapp-vite/react'
import { cardRecipe } from './card.variants'

export interface VCardProps extends VariantProps<typeof cardRecipe> {
  children?: ReactNode
  className?: ClassValue
  classNames?: SlotClasses<typeof cardRecipe>
  description?: ReactNode
  disabled?: boolean
  footer?: ReactNode
  header?: ReactNode
  id?: string
  onClick?: HostEventHandler
  style?: MiniProgramHostProps['style']
  title?: ReactNode
}

export function VCard({
  children,
  className,
  classNames,
  description,
  disabled = false,
  footer,
  header,
  id,
  interactive = false,
  onClick,
  padding,
  size,
  style,
  title,
  variant,
}: VCardProps) {
  const clickable = interactive && !disabled
  const classes = cardRecipe({ interactive: clickable, padding, size, variant }, classNames, className)
  return (
    <View
      id={id}
      className={classes.root}
      style={style}
      onTap={clickable ? onClick : undefined}
    >
      {(header != null || title != null || description != null) && (
        <View className={classes.header}>
          {header ?? (
            <>
              {title != null && <View className={classes.title}>{title}</View>}
              {description != null && <View className={classes.description}>{description}</View>}
            </>
          )}
        </View>
      )}
      <View className={classes.content}>{children}</View>
      {footer != null && <View className={classes.footer}>{footer}</View>}
    </View>
  )
}

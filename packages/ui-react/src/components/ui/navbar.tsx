// Generated from registry/components/navbar/react.tsx; edit the Registry source.
import type { HostEventHandler, MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { Button, Text, View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'

export interface VNavbarProps {
  border?: boolean
  className?: ClassValue
  fixed?: boolean
  id?: string
  left?: ReactNode
  leftArrow?: boolean
  leftText?: string
  onClickLeft?: HostEventHandler
  onClickRight?: HostEventHandler
  placeholder?: boolean
  right?: ReactNode
  rightText?: string
  style?: MiniProgramHostProps['style']
  title?: ReactNode
}

export function VNavbar({
  border = true,
  className,
  fixed = false,
  id,
  left,
  leftArrow = false,
  leftText,
  onClickLeft,
  onClickRight,
  placeholder = false,
  right,
  rightText,
  style,
  title,
}: VNavbarProps) {
  return (
    <>
      <View
        id={id}
        className={cn('varo-navbar', border && 'varo-border-true', fixed && 'varo-fixed-true', className)}
        style={style}
      >
        {left != null || leftArrow || leftText
          ? (
              <Button className="varo-navbar__left" onTap={onClickLeft}>
                {left == null && leftArrow && <View className="varo-navbar__arrow" />}
                {left ?? (leftText && <Text className="varo-navbar__label">{leftText}</Text>)}
              </Button>
            )
          : null}
        <View className="varo-navbar__title">{title}</View>
        {right != null || rightText
          ? (
              <Button className="varo-navbar__right" onTap={onClickRight}>
                {right ?? <Text className="varo-navbar__label">{rightText}</Text>}
              </Button>
            )
          : null}
      </View>
      {fixed && placeholder && <View className="varo-navbar__placeholder" />}
    </>
  )
}

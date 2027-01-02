// Generated from registry/components/text-ellipsis/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import { Button, View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { useVaroConfig } from '../../lib/varo-config'
import { useControllableValue } from '../../lib/varo-primitives'

export interface VTextEllipsisProps {
  className?: ClassValue
  collapseText?: string
  defaultExpanded?: boolean
  disabled?: boolean
  expandable?: boolean
  expanded?: boolean
  expandText?: string
  id?: string
  onExpandedChange?: (expanded: boolean) => void
  rows?: number
  style?: MiniProgramHostProps['style']
  text: string
}

export function VTextEllipsis({
  className,
  collapseText,
  defaultExpanded = false,
  disabled = false,
  expandable = true,
  expanded,
  expandText,
  id,
  onExpandedChange,
  rows = 2,
  style,
  text,
}: VTextEllipsisProps) {
  const { messages } = useVaroConfig()
  const control = useControllableValue(expanded, defaultExpanded, onExpandedChange)
  const open = control.value.value
  if (!Number.isSafeInteger(rows) || rows < 1) { throw new RangeError('VTextEllipsis rows must be a positive integer') }

  return (
    <View id={id} className={cn('varo-text-ellipsis', className)} style={style}>
      <View
        className={cn('varo-text-ellipsis__text', !open && 'varo-text-ellipsis__text--clamped')}
        style={open ? undefined : `-webkit-line-clamp:${rows}`}
      >
        {text}
      </View>
      {expandable && text.trim() !== '' && (
        <Button
          key={`${open}:${disabled}:${text}`}
          className="varo-text-ellipsis__toggle"
          disabled={disabled}
          onTap={disabled
            ? undefined
            : (event) => {
                event.stopPropagation()
                if (control.value.value === open) { control.onUpdate(!open) }
              }}
        >
          {open ? collapseText?.trim() || messages.collapse : expandText?.trim() || messages.expand}
        </Button>
      )}
    </View>
  )
}

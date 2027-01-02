// Generated from registry/components/floating-bubble/react.tsx; edit the Registry source.
import type { DragBounds, VDragProps } from './drag'
import { useVaroConfig } from '../../lib/varo-config'
import { VDrag } from './drag'
import { FloatingViewport } from './drag-gesture'

export interface VFloatingBubbleProps extends Omit<VDragProps, 'bounds'> {
  /** Omit to use the visible WeChat page's window. */
  bounds?: DragBounds
}

export function VFloatingBubble({ bounds, children, className, defaultPosition, disabled, snap = 'x', ...props }: VFloatingBubbleProps) {
  const { messages } = useVaroConfig()
  function bubble(area: DragBounds, hidden = false) {
    return (
      <VDrag
        {...props}
        bounds={area}
        className={['varo-floating-bubble', className]}
        defaultPosition={defaultPosition ?? { x: area.right, y: area.bottom }}
        disabled={disabled || hidden}
        snap={snap}
      >
        {children ?? messages.more}
      </VDrag>
    )
  }
  return bounds ? bubble(bounds) : <FloatingViewport width={52} height={52}>{bubble}</FloatingViewport>
}

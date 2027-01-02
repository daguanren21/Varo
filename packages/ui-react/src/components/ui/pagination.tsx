// Generated from registry/components/pagination/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { Ref } from 'react'
import type { PaginationInstance, PaginationOptions } from '../../hooks/use-pagination'
import type { ClassValue } from '../../lib/cn'
import { Button, Text, View } from '@weapp-vite/react'
import { useImperativeHandle } from 'react'
import { usePagination } from '../../hooks/use-pagination'
import { cn } from '../../lib/cn'
import { getPaginationTokens } from '../../lib/pagination-utils'
import { useVaroConfig } from '../../lib/varo-config'

export type { PaginationInstance } from '../../hooks/use-pagination'

export interface VPaginationProps extends Omit<PaginationOptions, 'pageCount'> {
  className?: ClassValue
  id?: string
  mode?: 'simple' | 'multi'
  nextText?: string
  pageCount?: number
  prevText?: string
  ref?: Ref<PaginationInstance>
  style?: MiniProgramHostProps['style']
}

export function VPagination(props: VPaginationProps) {
  const { className, id, nextText, pageCount = 1, prevText, ref, style } = props
  const { defaults, messages } = useVaroConfig()
  const mode = props.mode ?? defaults.pagination?.mode ?? 'multi'
  const { page: current, canPrev, canNext, prev, next, goTo } = usePagination({ ...props, pageCount })
  const disabled = Boolean(props.disabled || props.readOnly)
  useImperativeHandle(ref, () => ({ prev, next, goTo }), [prev, next, goTo])

  return (
    <View id={id} className={cn('varo-pagination', `varo-mode-${mode}`, className)} style={style}>
      <Button
        className={cn('varo-pagination__prev', !canPrev && 'varo-disabled-true')}
        disabled={!canPrev}
        onTap={prev}
      >
        {prevText ?? messages.previous}
      </Button>
      {mode === 'simple'
        ? <Text className="varo-pagination__simple">{`${current}/${pageCount}`}</Text>
        : getPaginationTokens(pageCount, current).map(page => typeof page === 'string'
            ? <View key={page} className="varo-pagination__ellipsis" />
            : (
                <Button
                  key={page}
                  className={cn('varo-pagination__page', `varo-active-${page === current}`, disabled && 'varo-disabled-true')}
                  disabled={disabled}
                  onTap={() => goTo(page)}
                >
                  {String(page)}
                </Button>
              ))}
      <Button
        className={cn('varo-pagination__next', !canNext && 'varo-disabled-true')}
        disabled={!canNext}
        onTap={next}
      >
        {nextText ?? messages.next}
      </Button>
    </View>
  )
}

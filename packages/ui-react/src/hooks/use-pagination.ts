// Generated from registry/hooks/use-pagination/react.ts; edit the Registry source.
import type { ChangeGuardOptions } from '../lib/varo-primitives'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { isAvailablePage } from '../lib/pagination-utils'
import { useChangeGuard, useControllableValue } from '../lib/varo-primitives'

export interface PaginationOptions extends ChangeGuardOptions<number> {
  defaultValue?: number
  disabled?: boolean
  onChange?: (page: number) => void
  pageCount: number
  readOnly?: boolean
  value?: number
}

export interface PaginationInstance {
  prev: () => void
  next: () => void
  goTo: (page: number) => void
}

export interface PaginationState extends PaginationInstance {
  page: number
  pageCount: number
  canPrev: boolean
  canNext: boolean
}

export function usePagination(options: PaginationOptions): PaginationState {
  const { value, defaultValue = 1, pageCount, onChange } = options
  const controlled = value !== undefined
  const locked = Boolean(options.disabled || options.readOnly)
  const control = useControllableValue(value, defaultValue)
  const local = control.value.value
  const page = value ?? (isAvailablePage(1, pageCount)
    ? Math.min(pageCount, Math.max(1, Number.isSafeInteger(local) ? local : 1))
    : 0)

  const { request, cancel } = useChangeGuard(() => control.value.value, (next) => {
    control.onUpdate(next)
    onChange?.(next)
  }, options, locked)
  useLayoutEffect(() => cancel, [cancel, controlled, pageCount])

  // Retained methods need the committed bounds and the latest accepted page, even between renders.
  const latest = useRef(control.value)
  const limit = useRef(pageCount)
  useLayoutEffect(() => {
    if (!controlled && page !== local) { control.onUpdate(page) }
    latest.current = control.value
    limit.current = pageCount
  })
  const actions = useMemo<PaginationInstance>(() => {
    function goTo(target: number) {
      if (isAvailablePage(target, limit.current)) { request(target) }
    }
    return {
      prev: () => goTo(latest.current.value - 1),
      next: () => goTo(latest.current.value + 1),
      goTo,
    }
  }, [request])

  return {
    page,
    pageCount,
    canPrev: !locked && isAvailablePage(page - 1, pageCount),
    canNext: !locked && isAvailablePage(page + 1, pageCount),
    ...actions,
  }
}

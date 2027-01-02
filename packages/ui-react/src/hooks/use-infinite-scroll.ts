// Generated from registry/hooks/use-infinite-scroll/react.ts; edit the Registry source.
import type { RequestService } from './use-request'
import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { useRequest } from './use-request'

export interface InfiniteScrollPage<Item, Cursor> {
  items: readonly Item[]
  nextCursor: Cursor | null
}

export interface InfiniteScrollOptions<Cursor> {
  initialCursor: Cursor
}

export interface UseInfiniteScrollResult<Item> {
  items: readonly Item[]
  finished: boolean
  loading: boolean
  error: unknown
  loadMore: () => Promise<void>
  retry: () => Promise<void>
  refresh: () => Promise<void>
  cancel: () => void
  reset: () => void
}

interface Attempt<Cursor> {
  cursor: Cursor
  replace: boolean
  promise?: Promise<void>
}

const empty: readonly never[] = []

function append<Item>(previous: readonly Item[] | undefined, items: readonly Item[]) {
  if (!previous?.length) { return items }
  return items.length ? previous.concat(items) : previous
}

/** Load manually; a successful refresh replaces the list, never a failed one. */
export function useInfiniteScroll<Item, Cursor>(
  service: RequestService<InfiniteScrollPage<Item, Cursor>, [cursor: Cursor]>,
  options: InfiniteScrollOptions<Cursor>,
): UseInfiniteScrollResult<Item> {
  const { run, loading, error, cancel: cancelRequest, reset: resetRequest } = useRequest(service)
  const [page, setPage] = useState<InfiniteScrollPage<Item, Cursor> | null>(null)
  const current = useRef<InfiniteScrollOptions<Cursor> | null>(null)
  const active = useRef<Attempt<Cursor> | null>(null)
  const failed = useRef<Attempt<Cursor> | null>(null)
  // Consecutive awaits can advance more than once before React commits the list.
  const accepted = useRef<InfiniteScrollPage<Item, Cursor> | null>(null)

  useLayoutEffect(() => { current.current = options }, [options])
  useLayoutEffect(() => () => {
    current.current = null
    active.current = null
  }, [])

  const start = useCallback((attempt: Attempt<Cursor>) => {
    active.current = attempt
    failed.current = null
    attempt.promise = run(attempt.cursor).then((result) => {
      if (active.current !== attempt) { return }
      active.current = null
      if (result === undefined) {
        failed.current = attempt
        return
      }
      const next = {
        items: attempt.replace ? result.items : append(accepted.current?.items, result.items),
        nextCursor: Object.is(result.nextCursor, attempt.cursor) ? null : result.nextCursor,
      }
      accepted.current = next
      setPage(next)
    })
    return attempt.promise
  }, [run])

  const loadMore = useCallback(() => {
    if (active.current) { return active.current.promise ?? Promise.resolve() }
    if (!current.current) { return Promise.resolve() }
    const previous = accepted.current
    if (!previous) { return start({ cursor: current.current.initialCursor, replace: false }) }
    if (previous.nextCursor === null) { return Promise.resolve() }
    return start({ cursor: previous.nextCursor, replace: false })
  }, [start])

  const refresh = useCallback(() => {
    if (!current.current) { return Promise.resolve() }
    return start({ cursor: current.current.initialCursor, replace: true })
  }, [start])

  const retry = useCallback(() => {
    if (!current.current || !failed.current) { return Promise.resolve() }
    return start(failed.current)
  }, [start])

  const cancel = useCallback(() => {
    active.current = null
    cancelRequest()
  }, [cancelRequest])

  const reset = useCallback(() => {
    if (!current.current) { return }
    active.current = null
    failed.current = null
    accepted.current = null
    setPage(null)
    resetRequest()
  }, [resetRequest])

  return { items: page?.items ?? empty, finished: page?.nextCursor === null, loading, error, loadMore, retry, refresh, cancel, reset }
}

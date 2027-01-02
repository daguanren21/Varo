// Generated from registry/hooks/use-request/react.ts; edit the Registry source.
import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { abortTask } from '../lib/varo-abort'

export interface RequestTask<Data> {
  promise: Promise<Data>
  abort: () => void | Promise<void>
}

export type RequestService<Data, Params extends unknown[] = []> = (...params: Params) => Promise<Data> | RequestTask<Data>

interface RequestState<Data> {
  data: Data | undefined
  error: unknown
  loading: boolean
}

export interface UseRequestResult<Data, Params extends unknown[] = []> extends RequestState<Data> {
  /** Resolves with accepted data, or undefined for failure or cancellation. */
  run: (...params: Params) => Promise<Data | undefined>
  refresh: () => Promise<void>
  cancel: () => void
  reset: () => void
}

interface Operation<Data> {
  resolve: (data: Data | undefined) => void
  task?: RequestTask<Data>
}

const idle = { data: undefined, error: null, loading: false }

function retire<Data>(operation: Operation<Data> | null) {
  // An aborted transport need not ever settle its promise. Release page actions now.
  operation?.resolve(undefined)
  if (operation?.task) { void abortTask(operation.task) }
}

/** Manual requests only. Keep the last successful data through retries and failures. */
export function useRequest<Data, Params extends unknown[] = []>(service: RequestService<Data, Params>): UseRequestResult<Data, Params> {
  const [state, setState] = useState<RequestState<Data>>(idle)
  const current = useRef<RequestService<Data, Params> | null>(null)
  const active = useRef<Operation<Data> | null>(null)
  const last = useRef<Params | null>(null)

  const cancel = useCallback(() => {
    const previous = active.current
    if (!previous) { return }
    active.current = null
    setState(state => ({ ...state, loading: false }))
    retire(previous)
  }, [])

  const reset = useCallback(() => {
    if (!current.current) { return }
    const previous = active.current
    active.current = null
    last.current = null
    setState(idle)
    retire(previous)
  }, [])

  useLayoutEffect(() => { current.current = service }, [service])
  useLayoutEffect(() => () => {
    current.current = null
    last.current = null
    const previous = active.current
    active.current = null
    retire(previous)
  }, [])

  const run = useCallback((...params: Params): Promise<Data | undefined> => {
    const invoke = current.current
    if (!invoke) { return Promise.resolve(undefined) }
    return new Promise<Data | undefined>((resolve) => {
      const operation: Operation<Data> = { resolve }
      const previous = active.current
      active.current = operation
      last.current = params
      setState(state => state.loading ? state : { ...state, loading: true, error: null })
      // Abort can synchronously call back into run, cancel or reset.
      retire(previous)
      if (active.current !== operation) { return }

      function succeed(data: Data) {
        if (active.current !== operation) { return }
        active.current = null
        setState({ data, loading: false, error: null })
        resolve(data)
      }
      function fail(error: unknown) {
        if (active.current !== operation) { return }
        active.current = null
        setState(state => ({ ...state, loading: false, error }))
        resolve(undefined)
      }
      try {
        const result = invoke(...params)
        if ('promise' in result) {
          operation.task = result
          result.promise.then(succeed, fail)
          // The service itself may have retired this operation before returning its task.
          if (active.current !== operation) { void abortTask(result) }
        }
        else { result.then(succeed, fail) }
      }
      catch (error) { fail(error) }
    })
  }, [])

  const refresh = useCallback(async () => {
    if (last.current) { await run(...last.current) }
  }, [run])

  return { ...state, run, refresh, cancel, reset }
}

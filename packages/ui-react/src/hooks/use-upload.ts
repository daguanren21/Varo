// Generated from registry/hooks/use-upload/react.ts; edit the Registry source.
import { useLayoutEffect, useMemo, useSyncExternalStore } from 'react'
import { abortTask } from '../lib/varo-abort'

export interface UploaderFile {
  id?: string | number
  mimeType?: string
  name: string
  path?: string
  progress?: number
  size?: number
  status?: 'ready' | 'uploading' | 'done' | 'failed'
  type?: 'file' | 'image' | 'video'
}

export interface UploaderTask {
  promise: Promise<unknown>
  abort: () => void
}

export type UploaderAdapter = (file: Readonly<UploaderFile>, onProgress: (percent: number) => void) => UploaderTask

export type UploaderUploadEvent
  = | { status: 'uploading', progress: number }
    | { status: 'done', result: unknown }
    | { status: 'failed', error: unknown }
    | { status: 'canceled' }

export interface UseUploadOptions {
  upload?: UploaderAdapter
  disabled?: boolean
  readOnly?: boolean
  onUploadChange?: (file: UploaderFile, event: UploaderUploadEvent) => void
}

export interface UseUploadResult {
  status: NonNullable<UploaderFile['status']>
  progress: number
  canCancel: boolean
  start: () => void
  retry: () => void
  cancel: () => void
}

type Snapshot = Pick<UseUploadResult, 'status' | 'progress' | 'canCancel'>

function createUpload(file: UploaderFile, upload: UploaderAdapter | undefined) {
  const status = file.status ?? 'ready'
  const progress = file.progress ?? 0
  const initial: Snapshot = {
    status,
    progress: Number.isFinite(progress) ? Math.max(0, Math.min(progress, 100)) : 0,
    canCancel: false,
  }
  let current = initial
  let publish: (() => void) | undefined
  let active: { task?: UploaderTask } | undefined
  let locked = true
  let notify: UseUploadOptions['onUploadChange']

  // Update the action guards synchronously, even when React batches multiple calls.
  function update(next: Snapshot, event?: UploaderUploadEvent) {
    current = next
    publish?.()
    if (event) { notify?.({ ...file }, event) }
  }

  function begin(from: 'ready' | 'failed') {
    if (locked || !upload || current.status !== from) { return }
    const operation: { task?: UploaderTask } = {}
    active = operation
    function report(value: number) {
      if (active !== operation || !Number.isFinite(value) || value <= current.progress || current.progress === 100) { return }
      const progress = Math.min(value, 100)
      update({ status: 'uploading', progress, canCancel: true }, { status: 'uploading', progress })
    }
    function fail(error: unknown) {
      if (active !== operation) { return }
      active = undefined
      update({ status: 'failed', progress: 0, canCancel: false }, { status: 'failed', error })
    }
    update({ status: 'uploading', progress: 0, canCancel: true }, { status: 'uploading', progress: 0 })
    if (active !== operation) { return }
    try {
      const task = upload({ ...file }, report)
      operation.task = task
      void task.promise.then((result) => {
        if (active !== operation) { return }
        active = undefined
        update({ status: 'done', progress: 100, canCancel: false }, { status: 'done', result })
      }, fail)
      // A synchronous progress callback can cancel before the adapter returns.
      if (active !== operation) { void abortTask(task) }
    }
    catch (error) { fail(error) }
  }

  function stop(reason: 'cancel' | 'lock' | 'dispose') {
    const operation = active
    if (!operation) { return }
    // Invalidate the attempt before abort: transport callbacks may fire synchronously.
    active = undefined
    if (operation.task) { void abortTask(operation.task) }
    if (reason === 'cancel') { update({ status: 'ready', progress: 0, canCancel: false }, { status: 'canceled' }) }
    else if (reason === 'lock') { update(initial) }
    else { current = initial }
  }

  return {
    getSnapshot: () => current,
    subscribe(listener: () => void) {
      publish = listener
      return () => { publish = undefined }
    },
    start: () => begin('ready'),
    retry: () => begin('failed'),
    cancel() { if (!locked) { stop('cancel') } },
    configure(isLocked: boolean, listener: UseUploadOptions['onUploadChange']) {
      notify = listener
      locked = isLocked
      if (locked) { stop('lock') }
    },
    dispose() {
      locked = true
      notify = undefined
      stop('dispose')
    },
  }
}

export function useUpload(file: UploaderFile, options: UseUploadOptions): UseUploadResult {
  const { upload, onUploadChange } = options
  const locked = Boolean(options.disabled || options.readOnly)
  // Equivalent file copies and changing listeners must not restart a transfer.
  const transfer = useMemo(() => createUpload(file, upload), [
    upload,
    file.id,
    file.path,
    file.name,
    file.size,
    file.type,
    file.mimeType,
    file.status,
    file.progress,
  ])
  useLayoutEffect(() => transfer.dispose, [transfer])
  useLayoutEffect(() => { transfer.configure(locked, onUploadChange) }, [transfer, locked, onUploadChange])
  const { start, retry, cancel, subscribe, getSnapshot } = transfer
  const snapshot = useSyncExternalStore(subscribe, getSnapshot)
  return { ...snapshot, start, retry, cancel }
}

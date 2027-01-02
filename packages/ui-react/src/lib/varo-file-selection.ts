// Generated from registry/utils/react-file-selection/varo-file-selection.ts; edit the Registry source.
import { useLayoutEffect, useRef, useState } from 'react'
import { useControllableValue } from './varo-primitives'

export interface FileSelectionProps<T extends object> {
  value?: readonly T[]
  defaultValue?: readonly T[]
  multiple?: boolean
  maxCount?: number
  deletable?: boolean
  disabled?: boolean
  readOnly?: boolean
  onCancel?: () => void
  onChange?: (items: T[]) => void
  onDelete?: (item: T, index: number) => void
  onError?: (error: unknown) => void
}

export function chooseMessageFiles(options: {
  count: number
  extension?: string[]
  type: 'all' | 'file' | 'image' | 'video'
}): Promise<readonly WechatMiniprogram.ChooseFile[] | null> {
  return new Promise((resolve, reject) => {
    if (typeof wx === 'undefined' || typeof wx.chooseMessageFile !== 'function') {
      reject(new Error('wx.chooseMessageFile is unavailable'))
      return
    }
    wx.chooseMessageFile({
      ...options,
      success: ({ tempFiles }) => resolve(tempFiles),
      fail(error) {
        if (/\bcancel\b/i.test(error.errMsg)) { resolve(null) }
        else { reject(error) }
      },
    })
  })
}

export function useFileSelection<T extends object>(
  props: FileSelectionProps<T>,
  chooser: (count: number, files: readonly T[]) => Promise<readonly T[] | null>,
) {
  const { maxCount = Infinity, multiple = false } = props
  if (maxCount !== Infinity && (!Number.isSafeInteger(maxCount) || maxCount < 0)) {
    throw new RangeError('maxCount must be a non-negative integer or Infinity')
  }
  const control = useControllableValue<readonly T[]>(props.value, props.defaultValue ?? [])
  const files = control.value.value
  const locked = Boolean(props.disabled || props.readOnly)
  const count = Math.min(multiple ? 100 : 1, maxCount - files.length)
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)
  // Native dispatch looks up the latest handler by host ID, even for a queued tap.
  // Retire edit targets on a new list or policy, without remounting loaded images.
  const [target, setTarget] = useState(() => ({ files, chooser, locked, maxCount, multiple, revision: 0 }))
  if (target.files !== files || target.chooser !== chooser || target.locked !== locked
    || target.maxCount !== maxCount || target.multiple !== multiple) {
    setTarget({ files, chooser, locked, maxCount, multiple, revision: target.revision + 1 })
    if (failed) { setFailed(false) }
  }
  const request = useRef<{ stale: boolean } | null>(null)
  const callbacks = useRef(props)
  useLayoutEffect(() => { callbacks.current = props })
  useLayoutEffect(() => () => { request.current = null }, [])
  // The system picker cannot be aborted. Retire its result on reset or policy changes,
  // but keep the single-flight lock until the host dismisses it.
  useLayoutEffect(() => () => {
    if (request.current) { request.current.stale = true }
  }, [target])

  function update(next: T[]) {
    control.onUpdate(next)
    callbacks.current.onChange?.(next.map(file => ({ ...file })))
  }

  async function choose() {
    if (locked || count <= 0 || request.current) { return }
    const operation = { stale: false }
    request.current = operation
    setPending(true)
    setFailed(false)
    let selected: readonly T[] | null
    try {
      selected = await chooser(count, files)
      if (request.current !== operation || operation.stale) { return }
    }
    catch (error) {
      if (request.current === operation && !operation.stale) {
        setFailed(true)
        callbacks.current.onError?.(error)
      }
      return
    }
    finally {
      if (request.current === operation) {
        request.current = null
        setPending(false)
      }
    }
    if (!selected?.length) {
      callbacks.current.onCancel?.()
      return
    }
    const next = files.slice()
    for (const file of selected) {
      if (next.length - files.length >= count) { break }
      next.push(file)
    }
    update(next)
  }

  function remove(index: number) {
    if (locked || request.current || props.deletable === false) { return }
    const next = files.slice()
    const [removed] = next.splice(index, 1)
    props.onDelete?.({ ...removed }, index)
    update(next)
  }

  return { files, pending, failed, choose, remove, actionKey: target.revision }
}

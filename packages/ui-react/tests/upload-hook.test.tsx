// @vitest-environment node
import type { UploaderAdapter, UploaderFile, UploaderUploadEvent } from '../src'
import type { UseUploadOptions, UseUploadResult } from '../src/hooks/use-upload'
import { act, useLayoutEffect } from 'react'
import { expect, it, vi } from 'vitest'
import { useUpload } from '../src/hooks/use-upload'
import { mount } from './host'

const file = { id: 1, name: 'ticket.pdf', path: 'wxfile://ticket' }

function task() {
  let resolve!: (value: unknown) => void
  let reject!: (error: unknown) => void
  const promise = new Promise<unknown>((ok, fail) => { resolve = ok; reject = fail })
  return { promise, resolve, reject, abort: vi.fn() }
}

function renderUpload(options: UseUploadOptions) {
  let current!: UseUploadResult
  function Row({ item, options }: { item: UploaderFile, options: UseUploadOptions }) {
    const upload = useUpload(item, options)
    useLayoutEffect(() => { current = upload })
    return null
  }
  const { root } = mount(<Row item={file} options={options} />)
  return {
    get current() { return current },
    update: (next: UseUploadOptions, item: UploaderFile = file) => root.render(<Row item={item} options={next} />),
    unmount: () => root.render(null),
  }
}

it('keeps a single attempt across equivalent input copies and notifies the latest listener', async () => {
  const pending = task()
  const upload = vi.fn<UploaderAdapter>(() => pending)
  const original = vi.fn()
  const latest = vi.fn()
  const row = renderUpload({ upload, onUploadChange: original })
  const { start, retry } = row.current
  await act(async () => { retry(); start(); start(); retry() })
  expect(upload).toHaveBeenCalledOnce()
  const report = upload.mock.calls[0][1]
  await act(async () => { report(26); report(26); report(12); report(Infinity) })
  row.update({ upload, onUploadChange: latest }, { ...file })
  expect(row.current).toMatchObject({ status: 'uploading', progress: 26, canCancel: true })
  expect(pending.abort).not.toHaveBeenCalled()
  await act(async () => { report(130); report(105) })
  expect(row.current).toMatchObject({ status: 'uploading', progress: 100 })
  await act(async () => { pending.resolve('receipt') })
  expect(row.current).toMatchObject({ status: 'done', progress: 100, canCancel: false })
  await act(async () => { start(); retry(); row.current.cancel() })
  expect(upload).toHaveBeenCalledOnce()
  expect(original.mock.calls).toEqual([
    [file, { status: 'uploading', progress: 0 }],
    [file, { status: 'uploading', progress: 26 }],
  ])
  expect(latest.mock.calls).toEqual([
    [file, { status: 'uploading', progress: 100 }],
    [file, { status: 'done', result: 'receipt' }],
  ])
})

it.each(['throw', 'reject'])('releases the upload for a new attempt when abort fails by %s', async (mode) => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  try {
    const error = new Error('private receipt')
    const old = task()
    const next = task()
    old.abort.mockImplementation(() => {
      if (mode === 'throw') { throw error }
      return Promise.reject(error)
    })
    const upload = vi.fn<UploaderAdapter>().mockReturnValueOnce(old).mockReturnValueOnce(next)
    const notify = vi.fn()
    let row!: ReturnType<typeof renderUpload>
    await act(async () => { row = renderUpload({ upload, onUploadChange: notify }) })
    await act(async () => { row.current.start(); row.current.cancel() })
    expect(old.abort).toHaveBeenCalledOnce()
    expect(row.current).toMatchObject({ status: 'ready', canCancel: false })
    expect(notify).toHaveBeenLastCalledWith(file, { status: 'canceled' })
    await act(async () => { row.current.start(); old.resolve('old'); next.resolve('new') })
    expect(notify).toHaveBeenLastCalledWith(file, { status: 'done', result: 'new' })
    expect(log).toHaveBeenCalledOnce()
    expect(log.mock.calls.flat()).not.toContain(error)
  }
  finally {
    log.mockRestore()
    vi.unstubAllGlobals()
  }
})

it('retries synchronous failures and honors cancellation before the adapter returns its task', async () => {
  const first = task()
  const next = task()
  const failure = new Error('invalid file')
  const upload = vi.fn<UploaderAdapter>()
    .mockImplementationOnce(() => { throw failure })
    .mockImplementationOnce((_, report) => { report(15); return first })
    .mockReturnValueOnce(next)
  const events: UploaderUploadEvent[] = []
  const row = renderUpload({
    upload,
    onUploadChange(_, event) {
      events.push(event)
      if (event.status === 'uploading' && event.progress === 15) { row.current.cancel() }
    },
  })
  await act(async () => { row.current.start(); row.current.start() })
  expect(row.current.status).toBe('failed')
  await act(async () => { row.current.retry(); row.current.cancel() })
  expect(first.abort).toHaveBeenCalledOnce()
  expect(row.current).toMatchObject({ status: 'ready', progress: 0 })
  await act(async () => { row.current.start(); first.reject('aborted'); next.resolve('accepted') })
  expect(events).toEqual([
    { status: 'uploading', progress: 0 },
    { status: 'failed', error: failure },
    { status: 'uploading', progress: 0 },
    { status: 'uploading', progress: 15 },
    { status: 'canceled' },
    { status: 'uploading', progress: 0 },
    { status: 'done', result: 'accepted' },
  ])
})

it.each(['file', 'adapter', 'disabled', 'readOnly', 'unmount'])('silently retires work and retained commands on %s', async (reason) => {
  const pending = task()
  const upload = vi.fn<UploaderAdapter>(() => pending)
  const replacement = vi.fn<UploaderAdapter>()
  const onUploadChange = vi.fn()
  const options = { upload, onUploadChange }
  const row = renderUpload(options)
  const commands = row.current
  await act(async () => { commands.start() })
  const report = upload.mock.calls[0][1]
  pending.abort.mockImplementation(() => report(80))
  if (reason === 'unmount') { row.unmount() }
  else if (reason === 'file') { row.update(options, { ...file, path: 'wxfile://new' }) }
  else if (reason === 'adapter') { row.update({ ...options, upload: replacement }) }
  else { row.update({ ...options, disabled: reason === 'disabled', readOnly: reason === 'readOnly' }) }
  expect(pending.abort).toHaveBeenCalledOnce()
  await act(async () => { commands.cancel(); commands.start(); commands.retry(); report(99); pending.resolve('old') })
  expect(upload).toHaveBeenCalledOnce()
  expect(replacement).not.toHaveBeenCalled()
  expect(onUploadChange).toHaveBeenCalledExactlyOnceWith(file, { status: 'uploading', progress: 0 })
  if (reason !== 'unmount') { expect(row.current).toMatchObject({ status: 'ready', progress: 0 }) }
})

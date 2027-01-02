// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { UploaderAdapter } from '../src'
import { act } from 'react'
import { expect, it, vi } from 'vitest'
import { VImagePreview, VUploader } from '../src'
import { mount } from './host'

function media(element: ReactNode) {
  const page = mount(element)
  function part(name: string, index = 0) {
    const nodes = [...page.nodes()]
    for (const node of nodes) {
      if (node.cn) { nodes.push(...node.cn) }
    }
    return nodes.filter(node => node.nn === name || node.cl?.split(' ').some(token => token === name || token.endsWith(`__${name}`)))[index]
  }
  function fire(node: SerializedHostNode, type: string, detail: Record<string, unknown>, timeStamp?: number) {
    const event = { type, detail, timeStamp, currentTarget: { dataset: { sid: node.sid } } }
    page.root.dispatchEvent(event)
  }
  return { ...page, part, fire, tap: (name: string) => page.dispatch(part(name)) }
}

function task() {
  let resolve!: (value: unknown) => void
  let reject!: (error: unknown) => void
  const promise = new Promise<unknown>((ok, fail) => { resolve = ok; reject = fail })
  return { promise, resolve, reject, abort: vi.fn() }
}

const file = { name: 'sunset.jpg', id: 'first', path: 'wxfile://temporary/first' }
const second = { name: 'sunset.jpg', id: 'second', path: 'wxfile://temporary/second' }

it('deduplicates adapter selections and never starts a transfer merely because a file was chosen', async () => {
  const upload = vi.fn<UploaderAdapter>()
  const onChange = vi.fn()
  const chooseFiles = async () => [file, second, { ...second }]
  const page = media(<VUploader upload={upload} defaultValue={[file]} chooseFiles={chooseFiles} multiple onChange={onChange} />)
  await act(async () => { page.tap('trigger') })
  expect(onChange).toHaveBeenCalledExactlyOnceWith([file, { ...second, status: 'ready' }])
  await act(async () => { page.tap('trigger') })
  expect(onChange).toHaveBeenCalledOnce()
  expect(upload).not.toHaveBeenCalled()
  expect(JSON.stringify(page.nodes())).not.toContain('wxfile:')
})

it('ignores queued taps, duplicate or backward progress, canceled requests and stale retry completions', async () => {
  const first = task()
  const retry = task()
  const final = task()
  const upload = vi.fn<UploaderAdapter>().mockReturnValueOnce(first).mockReturnValueOnce(retry).mockReturnValueOnce(final)
  const notify = vi.fn()
  const page = media(<VUploader defaultValue={[file]} upload={upload} onUploadChange={notify} />)
  const start = page.part('upload')
  page.dispatch(start)
  page.dispatch(start)
  expect(upload).toHaveBeenCalledOnce()
  const report = upload.mock.calls[0][1]
  await act(async () => { report(35); report(35); report(-1); report(Number.NaN) })
  expect(page.part('status').cn![0].v).toBe('35%')
  const cancel = page.part('cancel')
  first.abort.mockImplementation(() => report(90))
  page.dispatch(cancel)
  expect(first.abort).toHaveBeenCalledOnce()
  page.tap('upload')
  page.dispatch(cancel)
  expect(retry.abort).not.toHaveBeenCalled()
  await act(async () => { report(80); first.resolve('late') })
  expect(page.part('status').cn![0].v).toBe('0%')
  const error = new Error('unavailable')
  await act(async () => { retry.reject(error) })
  expect(page.part('status').cn![0].v).toBe('上传失败')
  page.tap('retry')
  await act(async () => { upload.mock.calls[1][1](60); upload.mock.calls[2][1](120) })
  expect(page.part('status').cn![0].v).toBe('100%')
  expect(page.part('cancel')).toBeDefined()
  await act(async () => { final.resolve('private receipt') })
  expect(page.part('cancel')).toBeUndefined()
  expect(page.part('status').cn![0].v).toBe('完成')
  expect(JSON.stringify(page.nodes())).not.toContain('private receipt')
  expect(notify.mock.calls.map(([, event]) => event)).toEqual([
    { status: 'uploading', progress: 0 },
    { status: 'uploading', progress: 35 },
    { status: 'canceled' },
    { status: 'uploading', progress: 0 },
    { status: 'failed', error },
    { status: 'uploading', progress: 0 },
    { status: 'uploading', progress: 100 },
    { status: 'done', result: 'private receipt' },
  ])
})

it('locks actions during a picker without canceling the transfer or changing the selection', async () => {
  const transfer = task()
  const picker = task()
  const upload = vi.fn<UploaderAdapter>(() => transfer)
  const onChange = vi.fn()
  const chooseFiles = async () => { await picker.promise; return null }
  const page = media(<VUploader value={[file]} chooseFiles={chooseFiles} upload={upload} onChange={onChange} />)
  page.tap('upload')
  page.tap('trigger')
  page.tap('cancel')
  expect(transfer.abort).not.toHaveBeenCalled()
  await act(async () => { upload.mock.calls[0][1](65); picker.resolve(null) })
  expect(page.part('status').cn![0].v).toBe('65%')
  page.tap('cancel')
  expect(transfer.abort).toHaveBeenCalledOnce()
  expect(page.part('upload')).toBeDefined()
  expect(onChange).not.toHaveBeenCalled()
})

it('preserves an externally supplied uploading state without offering cancellation for an unowned task', () => {
  const upload = vi.fn<UploaderAdapter>()
  const page = media(<VUploader value={[{ ...file, status: 'uploading', progress: 50 }]} upload={upload} />)
  expect(page.part('status').cn![0].v).toBe('50%')
  expect(page.part('action')).toBeUndefined()
})

it('lets owners replace a throwing adapter and retires its queued retry action', () => {
  const error = new Error('validation failed')
  const upload = vi.fn<UploaderAdapter>(() => { throw error })
  const next = vi.fn<UploaderAdapter>()
  const notify = vi.fn()
  const page = media(<VUploader defaultValue={[file]} upload={upload} onUploadChange={notify} />)
  page.tap('upload')
  const retry = page.part('retry')
  expect(notify).toHaveBeenLastCalledWith(file, { status: 'failed', error })
  page.root.render(<VUploader upload={next} />)
  page.dispatch(retry)
  expect(next).not.toHaveBeenCalled()
  expect(page.part('upload')).toBeDefined()
})

it('leaves rejected deletions running and aborts only the removed file on a controlled update', async () => {
  const a = task()
  const b = task()
  const upload = vi.fn<UploaderAdapter>().mockReturnValueOnce(a).mockReturnValueOnce(b)
  const change = vi.fn()
  const notify = vi.fn()
  const props = { upload, onChange: change, onUploadChange: notify }
  const page = media(<VUploader value={[file, second]} {...props} />)
  page.tap('upload')
  page.tap('upload')
  page.tap('delete')
  expect(change).toHaveBeenCalledExactlyOnceWith([second])
  expect(a.abort).not.toHaveBeenCalled()
  page.root.render(<VUploader value={[{ ...second }]} {...props} />)
  expect(a.abort).toHaveBeenCalledOnce()
  expect(b.abort).not.toHaveBeenCalled()
  await act(async () => { a.reject('late'); b.resolve('ok') })
  expect(notify).toHaveBeenCalledTimes(3)
  expect(notify).toHaveBeenLastCalledWith(second, { status: 'done', result: 'ok' })
})

it.each(['remove', 'replace', 'adapter', 'disabled', 'readOnly', 'unmount'])('retires active uploads on %s', async (reason) => {
  const pending = task()
  const upload = vi.fn<UploaderAdapter>().mockReturnValue(pending)
  const onUploadChange = vi.fn()
  const props = { upload, onUploadChange }
  const page = media(<VUploader defaultValue={[file]} {...props} />)
  page.tap('upload')
  if (reason === 'remove') { page.tap('delete') }
  else if (reason === 'replace') { page.root.render(<VUploader {...props} value={[{ ...file, path: second.path }]} />) }
  else if (reason === 'adapter') { page.root.render(<VUploader {...props} upload={vi.fn<UploaderAdapter>()} />) }
  else if (reason === 'unmount') { page.root.render(null) }
  else {
    page.root.render(<VUploader {...props} disabled={reason === 'disabled'} readOnly={reason === 'readOnly'} />)
    if (reason === 'disabled') { page.tap('upload') }
    else { expect(page.part('upload')).toBeUndefined() }
  }
  expect(pending.abort).toHaveBeenCalledOnce()
  await act(async () => { upload.mock.calls[0][1](80); pending.resolve('retired') })
  expect(onUploadChange).toHaveBeenCalledExactlyOnceWith(file, { status: 'uploading', progress: 0 })
})

const images = ['/a.jpg', '/b.jpg']

it('scales from the initial two-finger distance, clamps both limits, and suppresses competing native swipes', () => {
  const change = vi.fn()
  const zoom = vi.fn()
  const page = media(<VImagePreview defaultVisible images={images} zoomable maxZoom={3} onZoomChange={zoom} onChange={change} />)
  const touch = (type: string, distance: number) => page.fire(page.part('varo-modal-view'), type, {
    touches: [{ clientX: 10, clientY: 0 }, { clientX: 10, clientY: distance }],
  })
  const swipe = () => page.fire(page.part('varo-swiper'), 'change', { current: 1, source: 'touch' })
  touch('touchstart', 50)
  swipe()
  touch('touchmove', 100)
  expect(page.part('varo-image').st).toContain('scale(2)')
  touch('touchmove', 250)
  touch('touchmove', 280)
  page.tap('zoom-in')
  expect(page.part('zoom').cn![0].v).toBe('300%')
  touch('touchend', 0)
  swipe()
  expect(page.part('varo-swiper').p?.value).toMatchObject({ current: 0 })
  touch('touchstart', 90)
  touch('touchmove', 15)
  touch('touchcancel', 0)
  touch('touchmove', 120)
  swipe()
  expect(change).not.toHaveBeenCalled()
  expect(zoom.mock.calls).toEqual([[2, 0], [3, 0], [1, 0]])
  page.fire(page.part('varo-modal-view'), 'touchstart', { touches: [{ clientX: 30, clientY: 40 }] })
  swipe()
  expect(change).toHaveBeenCalledExactlyOnceWith(1, 'touch')
})

it('honors native touch lists and keeps zoom when a controlled owner declines navigation and dismissal', () => {
  const onChange = vi.fn()
  const onClose = vi.fn()
  const page = media(<VImagePreview visible current={0} images={images} zoomable onChange={onChange} onClose={onClose} />)
  const currentTarget = { dataset: { sid: page.part('varo-modal-view').sid } }
  function native(type: string, distance: number) {
    const event = { type, currentTarget, touches: [{ pageX: 0, pageY: 0 }, { pageX: distance, pageY: 0 }] }
    page.root.dispatchEvent(event)
  }
  native('touchstart', 0)
  native('touchmove', 20)
  expect(page.part('zoom').cn![0].v).toBe('100%')
  native('touchstart', 20)
  native('touchmove', 30)
  page.tap('next')
  page.tap('close')
  expect(onChange).toHaveBeenCalledExactlyOnceWith(1, 'api')
  expect(onClose).toHaveBeenCalledExactlyOnceWith(0)
  expect(page.part('zoom').cn![0].v).toBe('150%')
  page.root.render(<VImagePreview visible current={0} images={images} zoomable={false} />)
  expect(page.part('zoom')).toBeUndefined()
  native('touchmove', 40)
  expect(page.part('varo-image').st).not.toContain('scale(')
})

it('requires nearby, timely image taps and discards zoom and stale controls after navigation and close', () => {
  const props = { images, zoomable: true, maxZoom: 2.5 }
  const page = media(<VImagePreview {...props} visible />)
  const image = page.part('varo-image')
  const tap = (stamp: number, x: number) => page.fire(image, 'tap', { x, y: 30 }, stamp)
  tap(10, 10)
  tap(500, 10)
  tap(560, 90)
  expect(page.part('zoom').cn![0].v).toBe('100%')
  tap(610, 92)
  expect(page.part('zoom').cn![0].v).toBe('200%')
  tap(700, 90)
  tap(780, 90)
  expect(page.part('zoom').cn![0].v).toBe('100%')
  const previous = page.part('zoom-in')
  page.tap('zoom-in')
  page.tap('zoom-in')
  expect(page.part('zoom').cn![0].v).toBe('250%')
  page.tap('next')
  page.dispatch(previous)
  expect(page.part('zoom').cn![0].v).toBe('100%')
  page.tap('zoom-in')
  page.root.render(<VImagePreview {...props} visible images={['/a.jpg', '/c.jpg']} />)
  expect(page.part('zoom').cn![0].v).toBe('100%')
  page.tap('zoom-in')
  page.root.render(<VImagePreview {...props} visible={false} />)
  page.root.render(<VImagePreview {...props} visible />)
  expect(page.part('zoom').cn![0].v).toBe('100%')
  page.tap('zoom-out')
  expect(page.part('zoom').cn![0].v).toBe('100%')
})

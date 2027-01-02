// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { UploaderChooser, UploaderFile, VUploaderProps } from '../src'
import { View } from '@weapp-vite/react'
import { act } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { VUploader } from '../src'
import { mount } from './host'

const file = { name: 'Ticket.pdf', path: 'wxfile://private/ticket', size: 100 }
const choice = { name: 'Photo.png', path: 'wxfile://private/photo' }

function uploader(props: VUploaderProps) {
  const page = mount(<VUploader {...props} />)
  function parts(name: string) {
    const nodes = [...page.nodes()]
    for (const node of nodes) {
      if (node.cn) { nodes.push(...node.cn) }
    }
    return nodes.filter(node => node.cl?.split(' ').includes(`varo-uploader__${name}`))
  }
  return {
    ...page,
    parts,
    tap: (name: string) => page.dispatch(parts(name)[0]),
    update: (next: VUploaderProps) => page.root.render(<VUploader {...props} {...next} />),
  }
}

afterEach(() => { vi.unstubAllGlobals() })

describe('WeChat React file selection', () => {
  it('uses the native chooser, preserves file metadata off the host tree and never marks selection as uploaded', async () => {
    const chooseMessageFile = vi.fn((options: WechatMiniprogram.ChooseMessageFileOption) => {
      options.success?.({ errMsg: 'chooseMessageFile:ok', tempFiles: [{ ...file, type: 'file', time: 0 }] })
    })
    vi.stubGlobal('wx', { chooseMessageFile })
    const change = vi.fn()
    const page = uploader({ extension: ['pdf'], multiple: true, maxCount: 2, onChange: change })
    page.tap('trigger')
    await vi.waitFor(() => expect(change).toHaveBeenCalledOnce())
    expect(chooseMessageFile).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ type: 'file', count: 2, extension: ['pdf'] }))
    expect(change.mock.calls[0][0]).toEqual([expect.objectContaining({ ...file, status: 'ready' })])
    expect(page.parts('name')[0].cn![0].v).toBe(file.name)
    expect(JSON.stringify(page.nodes())).not.toContain('wxfile:')
  })

  it('distinguishes cancellation, unavailable APIs and retryable chooser failures', async () => {
    const onError = vi.fn()
    const onCancel = vi.fn()
    const onChange = vi.fn()
    const page = uploader({ onError, onCancel, onChange, errorText: 'Try again' })
    page.tap('trigger')
    await vi.waitFor(() => expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: 'wx.chooseMessageFile is unavailable' })))
    expect(page.parts('error')[0].cn![0].v).toBe('Try again')
    const error = { errMsg: 'chooseMessageFile:fail permission denied' }
    vi.stubGlobal('wx', { chooseMessageFile: (options: WechatMiniprogram.ChooseMessageFileOption) => options.fail?.(error) })
    page.tap('trigger')
    await vi.waitFor(() => expect(onError).toHaveBeenCalledWith(error))
    error.errMsg = 'chooseMessageFile:fail cancel'
    page.tap('trigger')
    await vi.waitFor(() => expect(onCancel).toHaveBeenCalledOnce())
    expect(page.parts('error')).toHaveLength(0)
    expect(onError).toHaveBeenCalledTimes(2)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('locks concurrent edits, limits results, and isolates consumer mutations from the accepted list', async () => {
    let finish!: (files: UploaderFile[]) => void
    const chooseFiles = vi.fn<UploaderChooser>(() => new Promise((resolve) => { finish = resolve }))
    const onDelete = vi.fn()
    const changed = vi.fn()
    const page = uploader({
      chooseFiles,
      defaultValue: [file],
      multiple: true,
      maxCount: 2,
      onDelete,
      onChange(files) {
        changed(files.map(item => item.name))
        files[0].name = 'Changed'
        files.pop()
      },
    })
    page.tap('trigger')
    page.tap('trigger')
    page.tap('delete')
    expect(chooseFiles).toHaveBeenCalledExactlyOnceWith({ type: 'all', count: 1 })
    expect(onDelete).not.toHaveBeenCalled()
    finish([choice, file])
    await vi.waitFor(() => expect(page.parts('trigger')).toHaveLength(0))
    expect(page.parts('name').map(node => node.cn![0].v)).toEqual([file.name, choice.name])
    page.tap('delete')
    expect(onDelete).toHaveBeenCalledExactlyOnceWith(file, 0)
    expect(changed.mock.calls).toEqual([[[file.name, choice.name]], [[choice.name]]])
    expect(page.parts('trigger')).toHaveLength(1)
    expect(page.parts('name')[0].cn![0].v).toBe(choice.name)
  })

  it('keeps file labels and progress within the template budget inside a page section', () => {
    const page = mount(<View><VUploader defaultValue={[{ ...file, status: 'uploading', progress: 42 }]} /></View>)
    const labels: string[] = []
    function inspect(node: SerializedHostNode, depth: number) {
      expect(depth).toBeLessThanOrEqual(4)
      if (node.v) { labels.push(node.v) }
      node.cn?.forEach(child => inspect(child, depth + 1))
    }
    inspect(page.nodes()[0], 0)
    expect(labels).toEqual(expect.arrayContaining(['PDF', '42%', file.name, '移除']))
  })

  it('retires delete and filter targets even when adjacent attachments share a name', () => {
    const chooseFiles = vi.fn<UploaderChooser>().mockResolvedValue(null)
    const onDelete = vi.fn()
    const page = uploader({ defaultValue: [{ name: 'ticket', size: 1 }, { name: 'ticket', size: 2 }], extension: ['pdf'], chooseFiles, onDelete })
    const remove = page.parts('delete')[0]
    page.dispatch(remove)
    page.dispatch(remove)
    expect(onDelete).toHaveBeenCalledExactlyOnceWith({ name: 'ticket', size: 1 }, 0)
    const trigger = page.parts('trigger')[0]
    page.update({ extension: ['jpg'] })
    page.dispatch(trigger)
    expect(chooseFiles).not.toHaveBeenCalled()
    page.tap('delete')
    expect(onDelete).toHaveBeenLastCalledWith({ name: 'ticket', size: 2 }, 0)
  })

  it('keeps the pending selection when a rerender provides equivalent trimmed extensions', async () => {
    const chooseFiles = vi.fn<UploaderChooser>().mockResolvedValue([file])
    const onChange = vi.fn()
    const page = uploader({ extension: [' pdf '], chooseFiles, onChange })
    page.tap('trigger')
    page.update({ extension: ['pdf'] })
    expect(chooseFiles).toHaveBeenCalledExactlyOnceWith({ count: 1, type: 'file', extension: ['pdf'] })
    await vi.waitFor(() => expect(onChange).toHaveBeenCalledExactlyOnceWith([{ ...file, status: 'ready' }]))
  })

  it.each(['disabled', 'reset', 'chooser', 'extension', 'unmount'] as const)('retires a pending chooser on %s', async (reason) => {
    let finish!: (files: UploaderFile[]) => void
    const result = new Promise<UploaderFile[]>((resolve) => { finish = resolve })
    const onChange = vi.fn()
    const original = [file]
    const page = uploader({ value: original, extension: ['pdf'], chooseFiles: () => result, onChange })
    page.tap('trigger')
    if (reason === 'unmount') { page.root.render(null) }
    else if (reason === 'reset') { page.update({ value: [] }) }
    else if (reason === 'chooser') { page.update({ chooseFiles: async () => [] }) }
    else if (reason === 'extension') { page.update({ extension: ['png'] }) }
    else {
      page.update({ disabled: true })
      page.update({ disabled: false })
    }
    await act(async () => { finish([choice]) })
    expect(onChange).not.toHaveBeenCalled()
  })

  it('preserves controlled rejection, disabled guards and bounded progress, including cards', async () => {
    const chooseFiles = vi.fn<UploaderChooser>().mockResolvedValue([choice])
    const onChange = vi.fn()
    const value: UploaderFile[] = [{ ...file, status: 'uploading', progress: 112 }]
    const page = uploader({ chooseFiles, value, onChange, listType: 'card', disabled: true })
    page.tap('trigger')
    page.tap('delete')
    expect(chooseFiles).not.toHaveBeenCalled()
    expect(onChange).not.toHaveBeenCalled()
    expect(page.parts('status')[0].cn![0].v).toBe('100%')
    page.update({ disabled: false })
    page.tap('delete')
    expect(onChange).toHaveBeenCalledWith([])
    page.tap('trigger')
    await vi.waitFor(() => expect(onChange).toHaveBeenCalledTimes(2))
    expect(page.parts('name').map(node => node.cn![0].v)).toEqual([file.name])
    page.update({ readOnly: true, value: [{ ...file, status: 'failed' }] })
    expect(page.parts('trigger')).toHaveLength(0)
    expect(page.parts('delete')).toHaveLength(0)
    expect(page.parts('status')[0].cn![0].v).toBe('失败')
  })

  it('rejects invalid limits and filter combinations rather than opening an unfiltered chooser', () => {
    expect(() => act(() => { uploader({ maxCount: -1 }) })).toThrow(RangeError)
    expect(() => act(() => { uploader({ extension: ['pdf'], fileType: 'image' }) })).toThrow(TypeError)
  })
})

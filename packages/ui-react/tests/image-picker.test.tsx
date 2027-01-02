// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { ImagePickerItem, VImagePickerProps } from '../src'
import { act } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { VImagePicker } from '../src'
import { mount } from './host'

type ChooseImages = NonNullable<VImagePickerProps['chooseImages']>

const photo: WechatMiniprogram.ChooseMediaSuccessCallbackResult = {
  errMsg: 'chooseMedia:ok',
  type: 'image',
  tempFiles: [{
    fileType: 'image',
    tempFilePath: 'wxfile://lake.jpg',
    size: 640,
    duration: 0,
    width: 480,
    height: 320,
    thumbTempFilePath: '',
  }],
}

function picker(props: VImagePickerProps) {
  const page = mount(<VImagePicker {...props} />)
  function parts(name: string, roots: readonly SerializedHostNode[] = page.nodes()) {
    const nodes = [...roots]
    for (const node of nodes) {
      if (node.cn) { nodes.push(...node.cn) }
    }
    return nodes.filter(node => node.nn === name || node.cl?.split(' ').some(
      token => token === `varo-image-picker__${name}` || token === `varo-image-preview__${name}`,
    ))
  }
  return {
    ...page,
    parts,
    image: (index = 0) => parts('varo-image', parts('thumb')[index].cn ?? [])[0],
    tap: (name: string, index = 0) => page.dispatch(parts(name)[index]),
    update: (next: VImagePickerProps) => page.root.render(<VImagePicker {...props} {...next} />),
  }
}

afterEach(() => { vi.unstubAllGlobals() })

describe('WeChat React image picker', () => {
  it.each([
    { source: 'media', sourceType: ['album', 'camera'], maxCount: 15, count: 9 },
    { source: 'album', sourceType: ['album'], maxCount: 4, count: 3 },
    { source: 'camera', sourceType: ['camera'], maxCount: 4, count: 1 },
  ] as const)('restricts $source to images and appends the temporary photo without inventing an ID', async ({ source, sourceType, maxCount, count }) => {
    const chooseMedia = vi.fn((options: WechatMiniprogram.ChooseMediaOption) => options.success?.(photo))
    vi.stubGlobal('wx', { chooseMedia })
    const first = { src: '/first.jpg', id: 'first', caption: 'Sunrise' }
    const onChange = vi.fn<(items: ImagePickerItem[]) => void>()
    const page = picker({ source, maxCount, defaultValue: [first], onChange })
    page.tap('trigger')
    await vi.waitFor(() => expect(page.parts('thumb')).toHaveLength(2))
    expect(chooseMedia).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ count, mediaType: ['image'], sourceType }))
    expect(onChange).toHaveBeenCalledExactlyOnceWith([first, { src: 'wxfile://lake.jpg', size: 640 }])
    expect(page.image(1).p?.value).toMatchObject({ src: 'wxfile://lake.jpg' })
  })

  it('selects only message images within the native cap and uses the filename as alternative text', async () => {
    const file = { path: 'wxfile://message', size: 108, name: 'Sunset.png' }
    const chooseMessageFile = vi.fn((options: WechatMiniprogram.ChooseMessageFileOption) => {
      options.success?.({ errMsg: 'chooseMessageFile:ok', tempFiles: [{ ...file, type: 'image', time: 0 }] })
    })
    vi.stubGlobal('wx', { chooseMessageFile })
    const onChange = vi.fn<(items: ImagePickerItem[]) => void>()
    const page = picker({ source: 'message', maxCount: 150, onChange })
    page.tap('trigger')
    await vi.waitFor(() => expect(page.parts('thumb')).toHaveLength(1))
    expect(chooseMessageFile).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ type: 'image', count: 100 }))
    expect(onChange).toHaveBeenCalledExactlyOnceWith([{ src: file.path, size: file.size, alt: file.name }])
    expect(page.image().p?.value).toMatchObject({ src: file.path, alt: file.name })
  })

  it('never switches APIs on failure, separates cancellation from denial and allows retry', async () => {
    const chooseMessageFile = vi.fn()
    const chooseImage = vi.fn()
    vi.stubGlobal('wx', { chooseMessageFile, chooseImage })
    const onError = vi.fn<(error: unknown) => void>()
    const onCancel = vi.fn()
    const onChange = vi.fn<(items: ImagePickerItem[]) => void>()
    const page = picker({ source: 'album', errorText: 'Try again', onError, onCancel, onChange })
    page.tap('trigger')
    await vi.waitFor(() => expect(onError).toHaveBeenCalledOnce())
    expect(page.parts('error')[0].cn![0].v).toBe('Try again')
    const denied = { errMsg: 'chooseMedia:fail permission denied' }
    const chooseMedia = vi.fn<(options: WechatMiniprogram.ChooseMediaOption) => void>()
      .mockImplementationOnce(options => options.fail?.({ errMsg: 'chooseMedia:fail cancel' }))
      .mockImplementationOnce(options => options.fail?.(denied))
      .mockImplementationOnce(options => options.success?.(photo))
    vi.stubGlobal('wx', { chooseMedia, chooseMessageFile, chooseImage })
    page.tap('trigger')
    await vi.waitFor(() => expect(onCancel).toHaveBeenCalledOnce())
    expect(page.parts('error')).toHaveLength(0)
    page.tap('trigger')
    await vi.waitFor(() => expect(onError).toHaveBeenLastCalledWith(denied))
    expect(page.parts('error')[0].cn![0].v).toBe('Try again')
    expect(onChange).not.toHaveBeenCalled()
    page.tap('trigger')
    await vi.waitFor(() => expect(onChange).toHaveBeenCalledOnce())
    expect(page.parts('error')).toHaveLength(0)
    expect(onError).toHaveBeenCalledTimes(2)
    expect(onCancel).toHaveBeenCalledOnce()
    expect(chooseMessageFile).not.toHaveBeenCalled()
    expect(chooseImage).not.toHaveBeenCalled()
  })

  it('locks edits in flight, trims excess results and isolates accepted thumbnails from consumer mutations', async () => {
    const first = { src: '/first.jpg' }
    const second = { src: '/second.jpg', alt: 'Second' }
    const chooseImages = vi.fn<ChooseImages>().mockResolvedValue([second, { src: '/overflow.jpg' }])
    const onDelete = vi.fn<(item: ImagePickerItem, index: number) => void>()
    const onChange = vi.fn<(items: ImagePickerItem[]) => void>()
    const page = picker({ defaultValue: [first], maxCount: 2, chooseImages, onChange, onDelete })
    page.tap('trigger')
    page.tap('trigger')
    page.tap('delete')
    expect(chooseImages).toHaveBeenCalledExactlyOnceWith({ count: 1, source: 'media' })
    expect(onDelete).not.toHaveBeenCalled()
    await vi.waitFor(() => expect(page.parts('trigger')).toHaveLength(0))
    expect(onChange).toHaveBeenCalledExactlyOnceWith([first, second])
    const [items] = onChange.mock.calls[0]
    items[0].src = '/mutated.jpg'
    items.pop()
    second.src = '/reused.jpg'
    page.update({})
    expect(page.image().p?.value).toMatchObject({ src: '/first.jpg' })
    expect(page.image(1).p?.value).toMatchObject({ src: '/second.jpg' })
    page.tap('delete', 1)
    expect(onDelete).toHaveBeenCalledExactlyOnceWith({ src: '/second.jpg', alt: 'Second' }, 1)
    expect(onChange).toHaveBeenLastCalledWith([{ src: '/first.jpg' }])
    expect(page.parts('counter')).toHaveLength(0)
    expect(page.parts('trigger')).toHaveLength(1)
  })

  it.each(['source', 'value', 'unmount'] as const)('retires a selection before its continuation runs: %s', async (reason) => {
    const result = Promise.resolve([{ src: '/late.jpg' }])
    const chooseImages = vi.fn<ChooseImages>().mockReturnValue(result)
    const value = [{ src: '/first.jpg' }]
    const notify = vi.fn()
    const page = picker({ value, source: 'album', chooseImages, onChange: notify, onError: notify, onCancel: notify })
    page.tap('trigger')
    expect(chooseImages).toHaveBeenCalledOnce()
    if (reason === 'unmount') { page.root.render(null) }
    else if (reason === 'value') { page.update({ value: [...value] }) }
    else {
      page.update({ source: 'message' })
      page.update({ source: 'album' })
    }
    await act(async () => { await result })
    expect(notify).not.toHaveBeenCalled()
  })

  it('ignores stale taps after deleting a duplicate image or changing from album to camera', async () => {
    const repeated = { src: '/ticket.jpg' }
    const chooseImages = vi.fn<ChooseImages>().mockResolvedValue(null)
    const onChange = vi.fn()
    const page = picker({ source: 'album', defaultValue: [repeated, repeated], chooseImages, onChange })
    const remove = page.parts('delete')[0]
    page.dispatch(remove)
    page.dispatch(remove)
    expect(onChange).toHaveBeenCalledExactlyOnceWith([repeated])
    const add = page.parts('trigger')[0]
    page.update({ source: 'camera' })
    page.dispatch(add)
    expect(chooseImages).not.toHaveBeenCalled()
    await act(async () => { page.tap('trigger') })
    expect(chooseImages).toHaveBeenCalledExactlyOnceWith({ count: 1, source: 'camera' })
  })

  it.each(['cancel', 'error'] as const)('ignores a stale %s after a source switch', async (outcome) => {
    const notify = vi.fn()
    const chooseImages = vi.fn<ChooseImages>(async () => {
      if (outcome === 'error') { throw new Error('denied') }
      return null
    })
    const page = picker({ chooseImages, onError: notify, onCancel: notify, source: 'album' })
    page.tap('trigger')
    page.update({ source: 'message' })
    await vi.waitFor(() => expect(page.parts('trigger')[0].p?.disabled).not.toBe(true))
    expect(notify).not.toHaveBeenCalled()
    expect(page.parts('error')).toHaveLength(0)
  })

  it('rejects a malformed batch before opening a preview and clears errors when the source changes', async () => {
    const original = { id: 'first', src: '/original.jpg' }
    const chooseImages = vi.fn<ChooseImages>()
      .mockResolvedValueOnce([{ src: '/good.jpg' }, { src: '  ' }])
      .mockResolvedValueOnce([{ ...original, src: '/different.jpg' }])
      .mockResolvedValueOnce([{ id: 'repeat', src: '/1' }, { id: 'repeat', src: '/2' }])
    const onError = vi.fn()
    const onChange = vi.fn()
    const page = picker({ defaultValue: [original], chooseImages, onError, onChange })
    for (let i = 1; i <= 3; i++) {
      page.tap('trigger')
      await vi.waitFor(() => expect(onError).toHaveBeenCalledTimes(i))
      expect(page.parts('error')).toHaveLength(1)
    }
    page.update({ source: 'message' })
    expect(page.parts('error')).toHaveLength(0)
    expect(onChange).not.toHaveBeenCalled()
    expect(page.parts('thumb')).toHaveLength(1)
    expect(page.image().p?.value).toMatchObject({ src: original.src })
  })

  it('retains previews when capacity drops below the list and ignores retired delete targets', () => {
    const value = [{ src: '/one' }, { src: '/two' }]
    const onChange = vi.fn()
    const page = picker({ value, onChange })
    const previous = page.parts('delete')[0]
    page.update({ value: [value[1]], maxCount: 0 })
    page.dispatch(previous)
    expect(onChange).not.toHaveBeenCalled()
    expect(page.parts('trigger')).toHaveLength(0)
    page.tap('thumb')
    expect(page.parts('counter')[0].cn![0].v).toBe('1 / 1')
    page.tap('close')
    page.update({ deletable: false })
    expect(page.parts('delete')).toHaveLength(0)
  })

  it('keeps rejected controlled edits out of the gallery and closes it on an external replacement', async () => {
    const value = [{ src: '/a.jpg' }, { src: '/b.jpg' }]
    const next = { src: '/c.jpg' }
    const chooseImages = vi.fn<ChooseImages>().mockResolvedValue([next, { src: '/extra.jpg' }])
    const onChange = vi.fn<(items: ImagePickerItem[]) => void>()
    const onDelete = vi.fn<(item: ImagePickerItem, index: number) => void>()
    const page = picker({ value, multiple: false, chooseImages, onChange, onDelete })
    page.tap('thumb', 1)
    expect(page.parts('counter')[0].cn![0].v).toBe('2 / 2')
    page.tap('delete')
    page.tap('trigger')
    expect(onDelete).not.toHaveBeenCalled()
    expect(onChange).not.toHaveBeenCalled()
    expect(chooseImages).not.toHaveBeenCalled()
    page.tap('close')
    page.tap('delete')
    expect(onDelete).toHaveBeenCalledExactlyOnceWith(value[0], 0)
    expect(onChange).toHaveBeenCalledExactlyOnceWith([value[1]])
    onDelete.mock.calls[0][0].src = '/removed.jpg'
    page.tap('trigger')
    await vi.waitFor(() => expect(onChange).toHaveBeenCalledTimes(2))
    expect(chooseImages).toHaveBeenCalledExactlyOnceWith({ count: 1, source: 'media' })
    expect(onChange).toHaveBeenLastCalledWith([{ src: '/a.jpg' }, { src: '/b.jpg' }, next])
    expect(page.parts('thumb')).toHaveLength(2)
    page.tap('thumb')
    expect(page.parts('counter')[0].cn![0].v).toBe('1 / 2')
    page.update({ value: [{ src: '/replacement.jpg' }] })
    expect(page.parts('counter')).toHaveLength(0)
    expect(page.image().p?.value).toMatchObject({ src: '/replacement.jpg' })
    expect(onChange).toHaveBeenCalledTimes(2)
  })

  it('blocks disabled taps but lets a read-only thumbnail open and navigate from its own index', () => {
    const value = [{ src: '/a.jpg' }, { src: '/b.jpg' }, { src: '/c.jpg' }]
    const chooseImages = vi.fn<ChooseImages>()
    const onChange = vi.fn()
    const onDelete = vi.fn()
    const page = picker({ value, disabled: true, chooseImages, onChange, onDelete })
    page.tap('thumb', 1)
    page.tap('trigger')
    page.tap('delete')
    expect(page.parts('counter')).toHaveLength(0)
    page.update({ disabled: false, readOnly: true })
    expect(page.parts('trigger')).toHaveLength(0)
    expect(page.parts('delete')).toHaveLength(0)
    page.dispatch(page.image(1))
    expect(page.parts('counter')[0].cn![0].v).toBe('2 / 3')
    page.tap('next')
    expect(page.parts('counter')[0].cn![0].v).toBe('3 / 3')
    page.tap('close')
    expect(page.parts('counter')).toHaveLength(0)
    expect(chooseImages).not.toHaveBeenCalled()
    expect(onChange).not.toHaveBeenCalled()
    expect(onDelete).not.toHaveBeenCalled()
  })
})

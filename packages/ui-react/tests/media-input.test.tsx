// @vitest-environment node
import type { ReactMiniProgramRoot, SerializedHostNode } from '@weapp-vite/react'
import { describe, expect, it, vi } from 'vitest'
import { VImage, VTextarea } from '../src'
import { mount } from './host'

function fire({ root }: { root: ReactMiniProgramRoot }, node: SerializedHostNode, type: string, detail: Record<string, unknown>) {
  root.dispatchEvent({ type, currentTarget: { dataset: { sid: node.sid } }, detail })
}

function body({ root }: { root: ReactMiniProgramRoot }) {
  return root.getSnapshot().cn[0].cn!.find(node => node.cl === 'varo-textarea__body')!.cn!
}

describe('WeChat React image', () => {
  it('routes native dimensions once and preserves the loaded image across presentation changes', () => {
    const onLoad = vi.fn()
    const onError = vi.fn()
    const props = { src: '/portrait.png', alt: 'Ada', onLoad, onError }
    const page = mount(
      <VImage {...props} width={96} height="80rpx" radius={8} fit="cover" lazyLoad loadingText="Loading" style="opacity:0.9" />,
    )
    const [frame] = page.nodes()
    expect(frame.st).toContain('width:96px;height:80rpx;border-radius:8px;opacity:0.9')
    const [image, loading] = frame.cn!
    expect(image.nn).toBe('varo-image')
    expect(image.p?.value).toEqual({ src: '/portrait.png', mode: 'aspectFill', lazyLoad: true, alt: 'Ada' })
    expect(loading.v).toBe('Loading')
    const detail = { width: 480, height: 360 }
    fire(page, image, 'load', detail)
    page.root.render(<VImage {...props} fit="contain" round radius={3} />)
    fire(page, image, 'load', detail)
    fire(page, image, 'error', { errMsg: 'late' })
    expect(onLoad).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ type: 'load', detail }))
    expect(onError).not.toHaveBeenCalled()
    expect(page.nodes()[0].st).toContain('border-radius:999px')
    expect(page.nodes()[0].cn).toHaveLength(1)
    expect(page.nodes()[0].cn![0].sid).toBe(image.sid)
    expect(page.nodes()[0].cn![0].p?.value).toMatchObject({ mode: 'aspectFit', lazyLoad: false })
  })

  it('drops retired requests, resets failures and handles missing sources without a native request', () => {
    const onLoad = vi.fn()
    const onError = vi.fn()
    const props = { loadingText: 'Pending', errorText: 'Failed', onLoad, onError }
    const page = mount(<VImage {...props} src="/a.png" />)
    const original = page.nodes()[0].cn![0]
    page.root.render(<VImage {...props} src="/b.png" showLoading={false} />)
    const second = page.nodes()[0].cn![0]
    expect(page.nodes()[0].cn).toHaveLength(1)
    page.root.render(<VImage {...props} src="/a.png" />)
    const current = page.nodes()[0].cn![0]
    fire(page, original, 'load', { width: 20, height: 10 })
    fire(page, second, 'error', { errMsg: 'stale' })
    expect(page.nodes()[0].cn![1].v).toBe('Pending')
    expect(onLoad).not.toHaveBeenCalled()
    expect(onError).not.toHaveBeenCalled()
    const detail = { errMsg: 'image not found' }
    fire(page, current, 'error', detail)
    fire(page, current, 'load', { width: 20, height: 10 })
    expect(onError).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ type: 'error', detail }))
    expect(page.nodes()[0].cn![0].v).toBe('Failed')
    page.root.render(<VImage {...props} src="/b.png" />)
    const retry = page.nodes()[0].cn![0]
    expect(retry.p?.value).toMatchObject({ src: '/b.png', mode: 'scaleToFill' })
    page.root.render(<VImage {...props} />)
    expect(page.nodes()[0].cn![0].v).toBe('Failed')
    page.root.render(<VImage {...props} showError={false} />)
    expect(page.nodes()[0].cn).toBeUndefined()
    page.root.render(null)
    fire(page, retry, 'load', { width: 20, height: 10 })
    expect(onLoad).not.toHaveBeenCalled()
  })
})

describe('WeChat React textarea', () => {
  it('preserves multiline digits, repairs a split surrogate and only clears a nonempty field once', () => {
    const onChange = vi.fn()
    const onInput = vi.fn()
    const onClear = vi.fn()
    const props = { maxLength: 5, clearable: true, showWordLimit: true, onChange, onClear, onInput }
    const page = mount(<VTextarea {...props} defaultValue="00" />)
    const control = body(page)[0]
    const raw = '00\n1𝟙2'
    page.dispatch(control, 'input', raw)
    page.dispatch(control, 'input', raw)
    page.dispatch(control, 'change', '00\n1')
    expect(onInput).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ detail: { value: raw } }))
    expect(body(page)[0].p?.value).toMatchObject({ text: '00\n1' })
    expect(body(page)[2].cn![0].v).toBe('4/5')
    page.dispatch(control, 'change', '00\n𝟙2')
    page.root.render(<VTextarea {...props} defaultValue="ignored" />)
    expect(body(page)[0].p?.value).toMatchObject({ text: '00\n𝟙' })
    expect(body(page)[2].cn![0].v).toBe('5/5')
    const clear = body(page)[1]
    page.dispatch(clear)
    page.dispatch(clear)
    expect(onChange.mock.calls).toEqual([['00\n1'], ['00\n𝟙'], ['']])
    expect(onClear).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ type: 'tap' }))
    expect(body(page)[0].p?.value).toMatchObject({ text: '' })
    expect(body(page)[1].cn![0].v).toBe('0/5')
    page.root.render(<VTextarea {...props} maxLength={0} />)
    page.dispatch(body(page)[0], 'input', '0')
    expect(onChange).toHaveBeenCalledTimes(3)
    expect(body(page)[1].cn![0].v).toBe('0/0')
  })

  it('does not restore a normalized multiline edit when its final change follows a reset', () => {
    const onChange = vi.fn()
    const page = mount(<VTextarea maxLength={3} value="a" onChange={onChange} />)
    const editor = body(page)[0]
    page.dispatch(editor, 'input', 'a\nbc')
    page.root.render(<VTextarea maxLength={3} value="" onChange={onChange} />)
    page.dispatch(editor, 'change', 'a\nb')
    expect(body(page)[0].p?.value).toMatchObject({ text: '' })
    expect(onChange).toHaveBeenCalledExactlyOnceWith('a\nb')
  })

  it('does not let the final native echo overwrite a newer parent reset', () => {
    const onChange = vi.fn()
    const page = mount(<VTextarea value="first" onChange={onChange} />)
    const editor = body(page)[0]
    page.dispatch(editor, 'input', 'a\nb')
    page.root.render(<VTextarea value="reset" onChange={onChange} />)
    page.dispatch(editor, 'change', 'a\nb')
    expect(body(page)[0].p?.value).toMatchObject({ text: 'reset' })
    expect(onChange).toHaveBeenCalledExactlyOnceWith('a\nb')
    page.dispatch(body(page)[0], 'change', 'fresh')
    expect(onChange).toHaveBeenLastCalledWith('fresh')
  })

  it('retains the controlled value and rejects disabled and read-only native events', () => {
    const onChange = vi.fn()
    const onClear = vi.fn()
    const native = vi.fn()
    const props = {
      defaultValue: 'ignored',
      clearable: true,
      showWordLimit: true,
      focus: true,
      onChange,
      onClear,
      onInput: native,
      onFocus: native,
      onBlur: native,
      onConfirm: native,
      onKeyboardHeightChange: native,
      onLineChange: native,
    }
    const page = mount(<VTextarea {...props} value="" />)
    page.dispatch(body(page)[0], 'input', '01\n2')
    expect(body(page)[0].p?.value).toMatchObject({ text: '' })
    expect(body(page)[1].cn![0].v).toBe('0')
    page.root.render(<VTextarea {...props} value={'01\n2'} />)
    const clear = body(page)[1]
    page.dispatch(clear)
    expect(body(page)[0].p?.value).toMatchObject({ text: '01\n2' })
    for (const locked of [{ disabled: true }, { readOnly: true }]) {
      page.root.render(<VTextarea {...props} {...locked} value={'01\n2'} />)
      const [control, count] = body(page)
      expect(control.p?.value).toMatchObject({ disabled: true, focus: false, text: '01\n2' })
      expect(count.cn![0].v).toBe('4')
      for (const type of ['input', 'change', 'focus', 'blur', 'confirm', 'keyboardheightchange', 'linechange']) {
        page.dispatch(control, type, 'blocked')
      }
      page.dispatch(clear)
    }
    expect(onChange.mock.calls).toEqual([['01\n2'], ['']])
    expect(onClear).toHaveBeenCalledTimes(1)
    expect(native).toHaveBeenCalledTimes(1)
  })

  it('binds label, validation, rows and auto height while preserving keyboard event details', () => {
    const callback = vi.fn()
    const page = mount(
      <VTextarea
        id="notes"
        label="Notes"
        placeholder="Write"
        invalid
        errorMessage="Required"
        rows={4}
        focus
        onFocus={callback}
        onBlur={callback}
        onConfirm={callback}
        onLineChange={callback}
        onKeyboardHeightChange={callback}
      />,
    )
    expect(page.nodes()[0].cl).toContain('varo-invalid-true')
    expect(page.nodes()[0].cn![0].cn![0].v).toBe('Notes')
    expect(page.nodes()[0].cn!.at(-1)!.cn![0].v).toBe('Required')
    const [control] = body(page)
    expect(control.nn).toBe('varo-textarea')
    expect(control.st).toContain('height:88px')
    expect(control.p).toMatchObject({
      id: 'notes',
      value: { text: '', placeholder: 'Write', disabled: false, maxLength: -1, autoHeight: false, focus: true, ariaLabel: 'Notes', confirmType: 'return' },
    })
    fire(page, control, 'focus', { height: 250, value: '' })
    expect(page.nodes()[0].cl).toContain('varo-focused-true')
    fire(page, control, 'linechange', { lineCount: 2, height: 44 })
    fire(page, control, 'keyboardheightchange', { height: 275, duration: 160 })
    fire(page, control, 'confirm', { value: '01\n' })
    fire(page, control, 'blur', { cursor: 3, value: '01\n' })
    expect(page.nodes()[0].cl).toContain('varo-focused-false')
    expect(callback.mock.calls.map(([event]) => [event.type, event.detail])).toEqual([
      ['focus', { height: 250, value: '' }],
      ['linechange', { lineCount: 2, height: 44 }],
      ['keyboardheightchange', { height: 275, duration: 160 }],
      ['confirm', { value: '01\n' }],
      ['blur', { cursor: 3, value: '01\n' }],
    ])
    page.root.render(
      <VTextarea
        autoHeight
        rows={4}
        ariaLabel="Comment"
        confirmType="send"
        confirmHold
        holdKeyboard
        cursorSpacing={20}
        adjustPosition={false}
      />,
    )
    expect(body(page)[0].st).toBeUndefined()
    expect(body(page)[0].p?.value).toMatchObject({
      autoHeight: true,
      ariaLabel: 'Comment',
      confirmType: 'send',
      confirmHold: true,
      holdKeyboard: true,
      cursorSpacing: 20,
      adjustPosition: false,
    })
  })
})

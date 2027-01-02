// @vitest-environment node
import type { SignatureInstance, SignatureStroke, VSignatureProps } from '../src'
import { act, createRef } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { VSignature } from '../src'
import { mount } from './host'

interface Measurement {
  width: number
  height: number
  node: { width: number, height: number, getContext: (type: string) => unknown }
}

interface Touch {
  x: number
  y: number
  identifier?: number
}

function pad(props: VSignatureProps = {}) {
  const context = {
    arc: vi.fn(),
    beginPath: vi.fn(),
    clearRect: vi.fn(),
    fill: vi.fn(),
    fillRect: vi.fn(),
    lineTo: vi.fn(),
    moveTo: vi.fn(),
    scale: vi.fn(),
    stroke: vi.fn(),
  }
  const node = { width: 0, height: 0, getContext: vi.fn(() => context) }
  const queries: Array<(measurement: Measurement | null) => void> = []
  const query = {
    select: vi.fn(() => ({
      fields: (_: unknown, callback: (measurement: Measurement | null) => void) => ({
        exec: () => { queries.push(callback) },
      }),
    })),
  }
  const onWindowResize = vi.fn<(_: () => void) => void>()
  const offWindowResize = vi.fn()
  vi.stubGlobal('wx', { createSelectorQuery: () => query, getWindowInfo: () => ({ pixelRatio: 2 }), onWindowResize, offWindowResize })
  const page = mount(<VSignature {...props} />)
  const canvas = () => page.nodes()[0].cn![0]
  const buttons = () => page.nodes()[0].cn![1].cn!
  function send(type: string, points: Touch[], native = false) {
    const data = type === 'touchend' || type === 'touchcancel' ? { changedTouches: points } : { touches: points }
    const event = { type, currentTarget: { dataset: { sid: canvas().sid } }, ...(native ? data : { detail: data }) }
    page.root.dispatchEvent(event)
  }
  function dot(x: number) {
    send('touchstart', [{ x, y: 25 }])
    send('touchend', [{ x, y: 25 }])
  }
  function measure(result: Measurement | null = { width: 400, height: 100, node }) {
    vi.runOnlyPendingTimers()
    act(() => { queries.at(-1)!(result) })
  }
  return {
    ...page,
    canvas,
    buttons,
    context,
    node,
    query,
    queries,
    measure,
    onWindowResize,
    offWindowResize,
    send,
    dot,
    update: (next: VSignatureProps) => page.root.render(<VSignature {...props} {...next} />),
  }
}

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('WeChat React signature', () => {
  it('scales the real canvas and follows one finger across native and detail events without duplicate points', () => {
    const onChange = vi.fn()
    const onStart = vi.fn()
    const onEnd = vi.fn()
    const page = pad({ height: 100, ariaLabel: 'Sign here', onChange, onStart, onEnd })
    page.measure()
    const canvas = page.canvas()
    expect(canvas.nn).toBe('varo-canvas')
    expect(canvas.p?.value).toEqual({ canvasId: canvas.p?.id, disableScroll: true, ariaLabel: 'Sign here' })
    expect(page.query.select).toHaveBeenCalledWith(`#${canvas.p?.id}`)
    expect(page.node.getContext).toHaveBeenCalledWith('2d')
    expect([page.node.width, page.node.height]).toEqual([800, 200])
    expect(page.context.scale).toHaveBeenCalledWith(2, 2)
    const start = { identifier: 0, x: 100, y: 25 }
    const middle = { identifier: 0, x: 200, y: 50 }
    const other = { identifier: 1, x: 32, y: 10 }
    page.send('touchstart', [start], true)
    page.send('touchstart', [other])
    page.send('touchmove', [other, middle])
    page.send('touchmove', [middle], true)
    page.send('touchend', [other])
    page.send('touchcancel', [other], true)
    expect(onChange).not.toHaveBeenCalled()
    expect(page.context.lineTo).toHaveBeenCalledExactlyOnceWith(200, 50)
    page.send('touchend', [{ identifier: 0, x: 450, y: -1 }], true)
    page.send('touchend', [middle])
    const stroke = { points: [{ x: 0.25, y: 0.25 }, { x: 0.5, y: 0.5 }, { x: 1, y: 0 }] }
    expect(onStart).toHaveBeenCalledOnce()
    expect(onChange).toHaveBeenCalledExactlyOnceWith([stroke])
    expect(onEnd).toHaveBeenCalledExactlyOnceWith(stroke)
    expect(onEnd.mock.calls[0][0]).not.toBe(onChange.mock.calls[0][0][0])
    expect(page.context.lineTo).toHaveBeenLastCalledWith(400, 0)
    expect(JSON.stringify(page.nodes())).not.toContain('points')
  })

  it('uses the default baseline once, isolates consumer changes and restores a clear before branching history', () => {
    const initial = [{ points: [{ x: 1, y: 1 }] }]
    const onChange = vi.fn<(value: SignatureStroke[]) => void>()
    const onClear = vi.fn()
    const page = pad({ defaultValue: initial, showHistory: true, onChange, onClear })
    page.measure()
    expect(page.context.arc).toHaveBeenCalledWith(400, 100, 1, 0, Math.PI * 2)
    expect(page.buttons().map(button => button.p?.disabled)).toEqual([true, true, false])
    page.dot(100)
    const accepted = [...initial, { points: [{ x: 0.25, y: 0.25 }] }]
    expect(onChange).toHaveBeenLastCalledWith(accepted)
    onChange.mock.calls[0][0][1].points[0].x = 1
    page.update({ defaultValue: [] })
    page.dispatch(page.buttons()[2])
    page.dispatch(page.buttons()[2])
    expect(onClear).toHaveBeenCalledOnce()
    expect(onChange).toHaveBeenLastCalledWith([])
    page.dispatch(page.buttons()[0])
    expect(onChange).toHaveBeenLastCalledWith(accepted)
    page.dispatch(page.buttons()[1])
    expect(onChange).toHaveBeenLastCalledWith([])
    page.dispatch(page.buttons()[0])
    page.dot(300)
    page.dispatch(page.buttons()[1])
    expect(onChange).toHaveBeenCalledTimes(6)
    expect(onChange).toHaveBeenLastCalledWith([...accepted, { points: [{ x: 0.75, y: 0.25 }] }])
    expect(page.buttons()[1].p?.disabled).toBe(true)
  })

  it('bounds accepted edits when the history limit shrinks and still permits redo', () => {
    const onChange = vi.fn()
    const page = pad({ showHistory: true, onChange })
    page.measure()
    page.dot(100)
    page.dot(200)
    page.update({ historyLimit: 1 })
    page.dispatch(page.buttons()[0])
    page.dispatch(page.buttons()[0])
    expect(page.buttons()[0].p?.disabled).toBe(true)
    expect(onChange).toHaveBeenCalledTimes(3)
    expect(onChange).toHaveBeenLastCalledWith([{ points: [{ x: 0.25, y: 0.25 }] }])
    page.dispatch(page.buttons()[1])
    expect(onChange).toHaveBeenLastCalledWith([{ points: [{ x: 0.25, y: 0.25 }] }, { points: [{ x: 0.5, y: 0.25 }] }])
  })

  it('erases rejected previews, accepts delayed proposals and advances ref history only on parent acceptance', () => {
    const ref = createRef<SignatureInstance>()
    const onChange = vi.fn<(value: SignatureStroke[]) => void>()
    const page = pad({ ref, value: [], showClear: false, onChange })
    page.measure()
    const api = ref.current!
    expect(page.nodes()[0].cn).toHaveLength(1)
    page.dot(100)
    expect(page.context.clearRect).toHaveBeenCalledTimes(2)
    expect(page.nodes()[0].cl).toContain('varo-empty-true')
    expect(api.canUndo).toBe(false)
    const first = onChange.mock.calls[0][0]
    page.dot(200)
    expect(onChange).toHaveBeenLastCalledWith([{ points: [{ x: 0.5, y: 0.25 }] }])
    page.update({ value: structuredClone(first) })
    expect(api.canUndo).toBe(true)
    api.undo()
    expect(onChange).toHaveBeenLastCalledWith([])
    expect(api.canRedo).toBe(false)
    page.update({ value: [] })
    expect(api.canRedo).toBe(true)
    api.redo()
    expect(onChange).toHaveBeenLastCalledWith(first)
    page.update({ value: first })
    page.update({ value: structuredClone(first) })
    api.clear()
    expect(onChange).toHaveBeenLastCalledWith([])
    expect(page.nodes()[0].cl).toContain('varo-empty-false')
    expect(api.canUndo).toBe(true)
    page.update({ value: [{ points: [{ x: 1, y: 1 }] }] })
    expect(api.canUndo).toBe(false)
    expect(api.canRedo).toBe(false)
  })

  it('discards cancelled, disabled and externally superseded gestures and blocks toolbar edits during ink', () => {
    const onStart = vi.fn()
    const onEnd = vi.fn()
    const onChange = vi.fn()
    const page = pad({ showHistory: true, value: [{ points: [{ x: 0, y: 0 }] }], onStart, onChange, onEnd })
    page.measure()
    const point = { identifier: 3, x: 20, y: 20 }
    page.send('touchstart', [point])
    page.send('touchmove', [{ ...point, x: 40 }])
    page.dispatch(page.buttons()[2])
    expect(page.buttons()[2].p?.disabled).toBe(true)
    page.send('touchcancel', [point])
    page.send('touchend', [point])
    expect(page.buttons()[2].p?.disabled).toBe(false)
    page.send('touchstart', [point])
    page.update({ disabled: true })
    page.dispatch(page.buttons()[2])
    page.dot(100)
    page.update({ disabled: false })
    page.send('touchend', [point])
    page.send('touchstart', [point])
    page.update({ value: [] })
    page.send('touchend', [point])
    expect(onStart).toHaveBeenCalledTimes(3)
    expect(onChange).not.toHaveBeenCalled()
    expect(onEnd).not.toHaveBeenCalled()
  })

  it('ignores superseded and unmounted queries and uses the latest dimensions and ink settings', () => {
    const onChange = vi.fn()
    const onError = vi.fn()
    const page = pad({ onChange, onError })
    vi.runOnlyPendingTimers()
    page.update({ height: 300, lineWidth: 6 })
    page.measure({ width: 200, height: 300, node: page.node })
    page.queries[0](null)
    page.dot(100)
    expect(onChange).toHaveBeenCalledExactlyOnceWith([{ points: [{ x: 0.5, y: 25 / 300 }] }])
    expect(page.context.arc).toHaveBeenLastCalledWith(100, 25, 3, 0, Math.PI * 2)
    const resize = page.onWindowResize.mock.calls.at(-1)![0]
    act(() => { resize() })
    vi.runOnlyPendingTimers()
    page.root.render(null)
    page.queries.at(-1)!({ width: 100, height: 100, node: page.node })
    expect(page.offWindowResize).toHaveBeenCalledWith(resize)
    expect(page.node.getContext).toHaveBeenCalledOnce()
    expect(onError).not.toHaveBeenCalled()
  })

  it('does not record invisible strokes while waiting for a node or when Canvas 2D is unavailable', () => {
    const onStart = vi.fn()
    const onChange = vi.fn()
    const onError = vi.fn()
    const page = pad({ onStart, onChange, onError })
    page.dot(100)
    page.measure({ width: 400, height: 100, node: { width: 0, height: 0, getContext: () => null } })
    page.dot(100)
    expect(onError).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ message: expect.stringContaining('2D') }))
    expect(page.nodes()[0].cl).toContain('varo-disabled-true')
    expect(onStart).not.toHaveBeenCalled()
    expect(onChange).not.toHaveBeenCalled()
  })
})

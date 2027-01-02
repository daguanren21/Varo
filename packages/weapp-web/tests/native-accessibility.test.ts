// @vitest-environment jsdom

import type { Root } from 'glass-easel-miniprogram-adapter'
import { compileFunction } from 'node:vm'
import * as glassEasel from 'glass-easel'
import { MiniProgramEnv } from 'glass-easel-miniprogram-adapter'
import { TmplGroup } from 'glass-easel-template-compiler'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PreviewBackend } from '../src/runtime/backend.ts'
import { registerNativeElements } from '../src/runtime/native-elements.ts'
import { nativeTemplates } from '../src/runtime/native-templates.ts'

function compileTemplates(sources: Record<string, string>): Record<string, glassEasel.template.ComponentTemplate> {
  const group = new TmplGroup()
  try {
    for (const [name, source] of Object.entries(sources)) { group.addTmpl(name, source) }
    const groupList = compileFunction(`return ${group.getTmplGenObjectGroups()}`)() as NonNullable<glassEasel.template.ComponentTemplate['groupList']>
    return Object.fromEntries(Object.keys(sources).map(name => [name, { groupList, content: groupList[name]! }]))
  }
  finally {
    group.free()
  }
}

const templates = compileTemplates(nativeTemplates)
let active: { backend: PreviewBackend, root: Root } | undefined

afterEach(() => {
  active?.root.release()
  active?.backend.destroy()
  active = undefined
  document.body.replaceChildren()
})

function mountNative(source: string, data: Record<string, unknown> = {}, methods: Record<string, (...args: unknown[]) => unknown> = {}) {
  const env = new MiniProgramEnv()
  const reportError = vi.fn()
  const definitions = registerNativeElements(env, templates, { reportError, resolveAssetUrl: path => path })
  const space = env.createCodeSpace('native-accessibility-test', true)
  for (const [name, definition] of Object.entries(definitions)) { space.getComponentSpace().setGlobalUsingComponent(name, definition) }
  space.addComponentStaticConfig('page', {})
  space.addCompiledTemplate('page', compileTemplates({ page: source }).page!)
  space.componentEnv('page', ({ Component }) => { Component({ data, methods }) })
  const backend = new PreviewBackend()
  backend.onEvent(glassEasel.Event.triggerBackendEvent)
  const root = env.associateBackend(backend).createRoot('wx-page', space, 'page')
  const placeholder = document.createElement('span')
  document.body.append(placeholder)
  root.attach(
    document.body as unknown as glassEasel.GeneralBackendElement,
    placeholder as unknown as glassEasel.GeneralBackendElement,
  )
  active = { backend, root }
  return { page: root.getComponent(), reportError }
}

function expectWrapperWithoutSemantics(host: HTMLElement) {
  expect(host.hasAttribute('role')).toBe(false)
  expect(host.hasAttribute('tabindex')).toBe(false)
  expect(host.hasAttribute('title')).toBe(false)
  expect(host.getAttributeNames().filter(name => name.startsWith('aria-'))).toEqual([])
}

describe('native swiper', () => {
  afterEach(() => { vi.useRealTimers() })

  it('exposes slotted content, bounds programmatic updates and reconciles dynamic items', async () => {
    const change = vi.fn()
    const { page, reportError } = mountNative(`
      <swiper aria-label="{{label}}" current="{{index}}" indicator-dots bindchange="change">
        <swiper-item wx:for="{{slides}}" wx:key="id" item-id="{{item.id}}" aria-label="{{item.name}}">
          <view><text>{{item.name}}</text></view>
        </swiper-item>
      </swiper>
    `, { label: 'Gallery', index: 1, slides: [{ id: 'a', name: 'First' }, { id: 'b', name: 'Second' }] }, { change })
    const host = document.querySelector<HTMLElement>('wx-swiper')!
    const activeItem = () => host.querySelector('wx-swiper-item[aria-hidden="false"]')
    const dots = host.querySelector('.varo-native-swiper__dots')!
    expect(host.getAttribute('aria-label')).toBe('Gallery')
    expect(host.tabIndex).toBe(0)
    expect(activeItem()?.getAttribute('aria-label')).toBe('Second')
    expect(activeItem()?.querySelector('wx-view > wx-text')?.textContent).toBe('Second')
    expect(host.querySelector('wx-swiper-item[inert]')?.textContent).toBe('First')
    expect(dots.children[1]?.getAttribute('aria-current')).toBe('true')
    page.setData({ index: -1, label: 'Updated' })
    expect(activeItem()?.textContent).toBe('First')
    expect(host.getAttribute('aria-label')).toBe('Updated')
    page.setData({ index: 8 })
    expect(activeItem()?.textContent).toBe('Second')
    page.setData({ slides: [] })
    await Promise.resolve()
    expect(activeItem()).toBeNull()
    expect(host.tabIndex).toBe(-1)
    page.setData({ slides: [{ id: 'c', name: 'Only' }] })
    await Promise.resolve()
    expect(activeItem()?.textContent).toBe('Only')
    expect(dots.childElementCount).toBe(0)
    host.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }))
    expect(change).not.toHaveBeenCalled()
    page.setData({ slides: [{ id: 'c', name: 'Only' }, { id: 'd', name: 'New' }, { id: 'e', name: 'Last' }], index: 0 })
    await Promise.resolve()
    expect(dots.childElementCount).toBe(3)
    host.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }))
    expect(change).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ detail: { current: 1, source: 'touch', currentItemId: 'd' } }))
    expect(reportError).not.toHaveBeenCalled()
  })

  it.each(['pointer', 'touch'])('tracks %s drags without intercepting page scroll, canceled gestures or bounds', (source) => {
    const change = vi.fn()
    const { page } = mountNative(`
      <swiper bindchange="change" vertical="{{vertical}}" circular="{{loop}}">
        <swiper-item item-id="one"><view>One</view></swiper-item><swiper-item item-id="two"><view>Two</view></swiper-item>
      </swiper>
    `, { vertical: false, loop: false }, { change })
    const host = document.querySelector<HTMLElement>('wx-swiper')!
    function swipe(x: number, y: number, cancel = false) {
      const target = host.querySelector<HTMLElement>('wx-swiper-item[aria-hidden="false"] > wx-view')!
      function send(phase: 'start' | 'move' | 'end' | 'cancel', clientX: number, clientY: number) {
        const options = { bubbles: true, cancelable: true, clientX, clientY }
        const point: Touch = { identifier: 2, target, clientX, clientY, pageX: clientX, pageY: clientY, screenX: clientX, screenY: clientY, force: 1, radiusX: 1, radiusY: 1, rotationAngle: 0 }
        return target.dispatchEvent(source === 'pointer'
          ? new PointerEvent({ start: 'pointerdown', move: 'pointermove', end: 'pointerup', cancel: 'pointercancel' }[phase], { ...options, pointerId: 2, pointerType: 'mouse' })
          : new TouchEvent(`touch${phase}`, { ...options, touches: phase === 'end' || phase === 'cancel' ? [] : [point], changedTouches: [point] }))
      }
      send('start', 100, 100)
      const allowed = send('move', 100 + x, 100 + y)
      send(cancel ? 'cancel' : 'end', 100 + x, 100 + y)
      return allowed
    }
    expect(swipe(5, -90)).toBe(true)
    swipe(80, 5)
    swipe(-80, 0, true)
    expect(change).not.toHaveBeenCalled()
    expect(swipe(-80, 5)).toBe(false)
    expect(change).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ detail: { current: 1, source: 'touch', currentItemId: 'two' } }))
    swipe(-80, 0)
    page.setData({ vertical: true, loop: true })
    expect(swipe(-80, 5)).toBe(true)
    expect(change).toHaveBeenCalledOnce()
    expect(swipe(5, -80)).toBe(false)
    expect(change).toHaveBeenLastCalledWith(expect.objectContaining({ detail: { current: 0, source: 'touch', currentItemId: 'one' } }))
    expect(change).toHaveBeenCalledTimes(2)
  })

  it('gives a diagonal swipe to the carousel without swallowing the next vertical refresh', () => {
    const change = vi.fn()
    const refresh = vi.fn()
    mountNative(`
      <scroll-view scroll-y refresher-enabled refresher-threshold="45" bindrefresherrefresh="refresh">
        <swiper bindchange="change" duration="0">
          <swiper-item>Lake</swiper-item><swiper-item>Town</swiper-item>
        </swiper>
      </scroll-view>
    `, {}, { change, refresh })
    function pull(id: number, x: number, y: number) {
      const target = document.querySelector('wx-swiper-item[aria-hidden="false"]')!
      for (const type of ['pointerdown', 'pointermove', 'pointerup']) {
        target.dispatchEvent(new PointerEvent(type, {
          bubbles: true,
          cancelable: true,
          pointerId: id,
          pointerType: 'mouse',
          clientX: type === 'pointerdown' ? 0 : x,
          clientY: type === 'pointerdown' ? 0 : y,
        }))
      }
    }
    pull(1, -190, 115)
    expect(change).toHaveBeenCalledOnce()
    expect(refresh).not.toHaveBeenCalled()
    pull(2, 4, 145)
    expect(refresh).toHaveBeenCalledOnce()
    expect(change).toHaveBeenCalledOnce()
  })

  it('isolates nested swipers, follows vertical keys and suppresses disabled gestures', () => {
    const outer = vi.fn()
    const inner = vi.fn()
    const { page } = mountNative(`
      <swiper bindchange="outer">
        <swiper-item><swiper vertical circular aria-disabled="{{disabled}}" bindchange="inner">
          <swiper-item>One</swiper-item><swiper-item item-id="last">Two</swiper-item>
        </swiper></swiper-item>
        <swiper-item>Outer</swiper-item>
      </swiper>
    `, { disabled: false }, { outer, inner })
    const host = document.querySelector<HTMLElement>('wx-swiper wx-swiper')!
    host.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    expect(inner).not.toHaveBeenCalled()
    host.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }))
    expect(inner).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ detail: { current: 1, source: 'touch', currentItemId: 'last' } }))
    page.setData({ disabled: true })
    host.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    expect(inner).toHaveBeenCalledOnce()
    expect(outer).not.toHaveBeenCalled()
  })

  it('lets the innermost swiper own a contact even when both browser event streams fire', () => {
    const outer = vi.fn()
    const inner = vi.fn()
    mountNative(`
      <swiper bindchange="outer">
        <swiper-item><swiper circular bindchange="inner">
          <swiper-item><view>One</view></swiper-item><swiper-item item-id="b">Two</swiper-item>
        </swiper></swiper-item>
        <swiper-item>Outer</swiper-item>
      </swiper>
    `, {}, { outer, inner })
    const target = document.querySelector<HTMLElement>('wx-swiper wx-swiper wx-view')!
    for (const [pointer, touch, x] of [['pointerdown', 'touchstart', 120], ['pointermove', 'touchmove', 50], ['pointerup', 'touchend', 40]] as const) {
      const point: Touch = { identifier: 2, target, clientX: x, clientY: 10, pageX: x, pageY: 10, screenX: x, screenY: 10, force: 1, radiusX: 1, radiusY: 1, rotationAngle: 0 }
      target.dispatchEvent(new PointerEvent(pointer, { bubbles: true, pointerId: 7, pointerType: 'touch', clientX: x, clientY: 10 }))
      target.dispatchEvent(new TouchEvent(touch, { bubbles: true, touches: touch === 'touchend' ? [] : [point], changedTouches: [point] }))
    }
    expect(inner).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ detail: { current: 1, source: 'touch', currentItemId: 'b' } }))
    expect(outer).not.toHaveBeenCalled()
  })

  it('settles just the last controlled destination without a gesture change', () => {
    vi.useFakeTimers()
    const change = vi.fn()
    const finish = vi.fn()
    const { page } = mountNative(`
      <swiper current="{{index}}" duration="60" bindchange="change" bindanimationfinish="finish">
        <swiper-item item-id="a">One</swiper-item><swiper-item item-id="b">Two</swiper-item>
      </swiper>
    `, { index: 0 }, { change, finish })
    page.setData({ index: 1 })
    vi.advanceTimersByTime(30)
    page.setData({ index: 0 })
    vi.advanceTimersByTime(60)
    expect(change).not.toHaveBeenCalled()
    expect(finish).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ detail: { current: 0, source: '', currentItemId: 'a' } }))
  })

  it('finishes acknowledged autoplay changes once and cancels outstanding work on removal', () => {
    vi.useFakeTimers()
    const change = vi.fn(() => { page.setData({ index: 1 }) })
    const finish = vi.fn()
    const { page } = mountNative(`
      <swiper wx:if="{{show}}" autoplay circular current="{{index}}" interval="100" duration="40" bindchange="change" bindanimationfinish="finish">
        <swiper-item item-id="one">One</swiper-item><swiper-item item-id="two">Two</swiper-item>
      </swiper>
    `, { show: true, index: 0 }, { change, finish })
    const host = document.querySelector<HTMLElement>('wx-swiper')!
    vi.advanceTimersByTime(100)
    const detail = { current: 1, source: 'autoplay', currentItemId: 'two' }
    expect(change).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ detail }))
    expect(finish).not.toHaveBeenCalled()
    vi.advanceTimersByTime(40)
    expect(finish).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ detail }))
    vi.advanceTimersByTime(60)
    expect(change).toHaveBeenCalledTimes(2)
    page.setData({ show: false })
    host.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }))
    vi.advanceTimersByTime(500)
    expect(change).toHaveBeenCalledTimes(2)
    expect(finish).toHaveBeenCalledOnce()
  })
})

describe('native control semantic ownership', () => {
  it('confirms searches once after composition ends and never while choosing IME candidates', () => {
    const confirm = vi.fn()
    const { page } = mountNative(
      '<input confirm-type="search" aria-label="Search" disabled="{{locked}}" bindconfirm="confirm" />',
      { locked: false },
      { confirm },
    )
    const input = document.querySelector<HTMLInputElement>('wx-input > input')!
    expect(input.enterKeyHint).toBe('search')
    const enter = (isComposing: boolean) => input.dispatchEvent(new KeyboardEvent('keydown', {
      key: 'Enter',
      bubbles: true,
      cancelable: true,
      isComposing,
    }))
    input.dispatchEvent(new CompositionEvent('compositionstart'))
    input.value = 'yu'
    expect(enter(false)).toBe(true)
    input.dispatchEvent(new CompositionEvent('compositionend'))
    expect(enter(true)).toBe(true)
    expect(confirm).not.toHaveBeenCalled()
    input.value = '雨伞'
    expect(enter(false)).toBe(false)
    page.setData({ locked: true })
    enter(false)
    expect(confirm).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ detail: { value: '雨伞' } }))
  })

  it('emits numeric slider previews and commits once, reflects updates and blocks disabled changes', () => {
    const changing = vi.fn()
    const change = vi.fn()
    const { page } = mountNative(
      '<slider min="-2" max="12" step="2" value="{{value}}" disabled="{{locked}}" show-value aria-label="Distance" bindchanging="changing" bindchange="change" />',
      { value: 2, locked: false },
      { changing, change },
    )
    const input = document.querySelector<HTMLInputElement>('wx-slider > input')!
    expect(input.getAttribute('aria-label')).toBe('Distance')
    expect([input.type, input.min, input.max, input.step, input.value]).toEqual(['range', '-2', '12', '2', '2'])
    input.value = '8'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    expect(changing).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ detail: { value: 8 } }))
    expect(change).not.toHaveBeenCalled()
    input.dispatchEvent(new Event('change', { bubbles: true }))
    expect(change).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ detail: { value: 8 } }))
    page.setData({ value: 4, locked: true })
    expect(document.querySelector('wx-slider > output')?.textContent).toBe('4')
    input.value = '10'
    input.dispatchEvent(new Event('change', { bubbles: true }))
    expect(input.value).toBe('4')
    expect(change).toHaveBeenCalledOnce()
  })

  it('delivers one pointer activation after disposing and remounting a backend', () => {
    mountNative('<button bindtap="tap">Old</button>', {}, { tap: vi.fn() })
    active!.root.release()
    active!.backend.destroy()
    document.body.replaceChildren()
    const tap = vi.fn()
    mountNative('<button bindtap="tap">Current</button>', {}, { tap })
    const button = document.querySelector<HTMLButtonElement>('wx-button > button')!
    for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) {
      const options = { bubbles: true, cancelable: true, button: 0, clientX: 10, clientY: 10, detail: 1 }
      button.dispatchEvent(type.startsWith('pointer')
        ? new PointerEvent(type, { ...options, pointerId: 1, pointerType: 'mouse' })
        : new MouseEvent(type, options))
    }
    expect(tap).toHaveBeenCalledTimes(1)
    active!.backend.destroy()
    button.click()
    button.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 2 }))
    button.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 2 }))
    expect(tap).toHaveBeenCalledTimes(1)
  })

  it('isolates concurrent backends and keeps the remaining mount active after disposal', () => {
    const firstTap = vi.fn()
    const secondTap = vi.fn()
    mountNative('<view role="button" tabindex="0" bindtap="tap">First</view>', {}, { tap: firstTap })
    const first = active!
    const firstControl = document.querySelector<HTMLElement>('[role="button"]')!
    mountNative('<view role="button" tabindex="0" bindtap="tap">Second</view>', {}, { tap: secondTap })
    const secondControl = document.querySelectorAll<HTMLElement>('[role="button"]')[1]!
    try {
      for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) {
        const options = { bubbles: true, cancelable: true, button: 0, clientX: 10, clientY: 10, detail: 1 }
        firstControl.dispatchEvent(type.startsWith('pointer')
          ? new PointerEvent(type, { ...options, pointerId: 1, pointerType: 'mouse' })
          : new MouseEvent(type, options))
      }
      expect(firstTap).toHaveBeenCalledTimes(1)
      expect(secondTap).not.toHaveBeenCalled()
      secondControl.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
      expect(secondTap).toHaveBeenCalledTimes(1)
      expect(firstTap).toHaveBeenCalledTimes(1)
    }
    finally {
      first.root.release()
      first.backend.destroy()
    }
    secondControl.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }))
    expect(secondTap).toHaveBeenCalledTimes(2)
    expect(firstTap).toHaveBeenCalledTimes(1)
  })

  it.each(['checkbox', 'radio', 'switch'])('activates a native %s view with uncanceled Space only', (role) => {
    let checked = false
    const { page } = mountNative(`
      <view role="${role}" aria-checked="{{checked}}" aria-disabled="{{disabled}}"
        tabindex="0" bindtap="toggle">Choice</view>
    `, { checked, disabled: false }, {
      toggle: () => {
        checked = !checked
        page.setData({ checked })
      },
    })
    const host = document.querySelector<HTMLElement>(`[role="${role}"]`)!
    host.focus()
    const space = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true })
    host.dispatchEvent(space)
    expect(space.defaultPrevented).toBe(true)
    expect(host.getAttribute('aria-checked')).toBe('true')

    host.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', repeat: true, bubbles: true, cancelable: true }))
    expect(host.getAttribute('aria-checked')).toBe('true')
    const canceled = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true })
    canceled.preventDefault()
    host.dispatchEvent(canceled)
    expect(host.getAttribute('aria-checked')).toBe('true')
    host.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    expect(host.getAttribute('aria-checked')).toBe('true')

    page.setData({ disabled: true })
    host.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }))
    expect(host.getAttribute('aria-checked')).toBe('true')
    page.setData({ disabled: false })
    host.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }))
    expect(host.getAttribute('aria-checked')).toBe('false')
  })

  it.each(['pointer', 'touch'])('delivers native drag coordinates and cancels %s scrolling without a tap', (source) => {
    let startX = 0
    const tap = vi.fn()
    function touchX(event: unknown, list: 'touches' | 'changedTouches') {
      // The fixture erases Glass-Easel's native event type at the method boundary.
      const nativeEvent = event as { touches: Array<{ clientX: number }>, changedTouches: Array<{ clientX: number }> }
      return nativeEvent[list][0]!.clientX
    }
    const { page } = mountNative('<view bindtouchstart="start" catchtouchmove="move" bindtouchend="end" bindtap="tap">{{position}}</view>', { position: 0 }, {
      start: (event) => { startX = touchX(event, 'touches') },
      move: (event) => {
        page.setData({ position: touchX(event, 'touches') - startX })
        return false
      },
      end: (event) => { page.setData({ position: touchX(event, 'changedTouches') - startX }) },
      tap,
    })
    const target = document.querySelector<HTMLElement>('wx-view')!
    function dispatch(phase: 'start' | 'move' | 'end', x: number) {
      const point: Touch = { identifier: 1, target, clientX: x, clientY: 10, pageX: x, pageY: 10, screenX: x, screenY: 10, force: 1, radiusX: 1, radiusY: 1, rotationAngle: 0 }
      const options = { bubbles: true, cancelable: true }
      return target.dispatchEvent(source === 'pointer'
        ? new PointerEvent({ start: 'pointerdown', move: 'pointermove', end: 'pointerup' }[phase], { ...options, pointerId: 1, pointerType: 'mouse', button: 0, clientX: x, clientY: 10 })
        : new TouchEvent(`touch${phase}`, { ...options, touches: phase === 'end' ? [] : [point], changedTouches: [point] }))
    }
    dispatch('start', 100)
    expect(dispatch('move', 40)).toBe(false)
    expect(target.textContent).toBe('-60')
    dispatch('end', 30)
    expect(target.textContent).toBe('-70')
    expect(tap).not.toHaveBeenCalled()
  })

  it('does not leak raw input into ancestor capture handlers', () => {
    const capture = vi.fn()
    const input = vi.fn()
    mountNative('<view capture-bind:input="capture"><input bindinput="input" /></view>', {}, { capture, input })
    const control = document.querySelector<HTMLInputElement>('wx-input > input')!
    control.value = 'normalized'
    control.dispatchEvent(new InputEvent('input', { bubbles: true, data: 'normalized', inputType: 'insertText' }))
    expect(capture).not.toHaveBeenCalled()
    expect(input).toHaveBeenCalledTimes(1)
    expect(input).toHaveBeenCalledWith(expect.objectContaining({ detail: expect.objectContaining({ value: 'normalized' }) }))
  })

  it.each(['pointercancel', 'pointerleave'])('cancels activation when a gesture ends with %s', (type) => {
    const tap = vi.fn()
    const cancel = vi.fn()
    mountNative('<view bindtap="tap" bindcanceltap="cancel">Target</view>', {}, { tap, cancel })
    const target = document.querySelector<HTMLElement>('wx-view')!
    target.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1, pointerType: 'mouse' }))
    const cancelTarget = type === 'pointerleave' ? document.body : target
    cancelTarget.dispatchEvent(new PointerEvent(type, { pointerId: 1, bubbles: true, pointerType: 'mouse' }))
    target.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1, pointerType: 'mouse' }))
    expect(cancel).toHaveBeenCalledTimes(1)
    expect(tap).not.toHaveBeenCalled()
  })

  it('rejects aria-disabled submit, reset and navigation default actions', () => {
    const submit = vi.fn()
    const reset = vi.fn()
    const { page, reportError } = mountNative(`
      <form bindsubmit="submit" bindreset="reset">
        <button form-type="submit" aria-disabled="{{blocked}}">Submit</button>
        <button form-type="reset" aria-disabled="{{blocked}}">Reset</button>
        <navigator url="/pages/next/index" aria-disabled="{{blocked}}">Next</navigator>
      </form>
    `, { blocked: true }, { submit, reset })
    const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('wx-button > button'))
    for (const button of buttons) {
      button.focus()
      expect(document.activeElement).toBe(button)
      button.click()
    }
    document.querySelector<HTMLAnchorElement>('wx-navigator > a')!.click()
    expect(submit).not.toHaveBeenCalled()
    expect(reset).not.toHaveBeenCalled()
    expect(reportError).not.toHaveBeenCalled()
    page.setData({ blocked: false })
    buttons[0]!.click()
    buttons[1]!.click()
    expect(submit).toHaveBeenCalledTimes(1)
    expect(reset).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['checkbox', 'aria-checked'],
    ['combobox', 'aria-expanded'],
    ['option', 'aria-selected'],
  ])('renders one %s and updates its state, name and focus without restoring host semantics', async (role, stateAttribute) => {
    const tap = vi.fn()
    const { page, reportError } = mountNative(`
      <button role="${role}" ${stateAttribute}="{{state}}" aria-label="{{label}}"
        aria-disabled="{{disabled}}" disabled="{{disabled}}" tabindex="{{tabindex}}"
        title="{{title}}" bindtap="tap"><text>{{text}}</text></button>
    `, { state: false, label: 'Initial name', text: 'Visible name', disabled: false, tabindex: 0, title: 'Hint' }, { tap })
    const host = document.querySelector<HTMLElement>('wx-button')!
    const control = document.querySelector<HTMLButtonElement>('wx-button > button')!
    const expectSingleControl = () => {
      expect(Array.from(document.querySelectorAll(`[role="${role}"]`))).toEqual([control])
      expectWrapperWithoutSemantics(host)
      expect(control.closest('[aria-hidden="true"]')).toBeNull()
    }

    expectSingleControl()
    expect(control.getAttribute(stateAttribute)).toBe('false')
    expect(control.getAttribute('aria-label')).toBe('Initial name')
    expect(control.getAttribute('title')).toBe('Hint')
    expect(control.tabIndex).toBe(0)
    host.focus()
    expect(document.activeElement).not.toBe(host)
    control.focus()
    expect(document.activeElement).toBe(control)
    control.click()
    expect(tap).toHaveBeenCalledTimes(1)

    page.setData({ state: true, label: 'Updated name', title: 'Updated hint', tabindex: -1 })
    expectSingleControl()
    expect(control.getAttribute(stateAttribute)).toBe('true')
    expect(control.getAttribute('aria-label')).toBe('Updated name')
    expect(control.getAttribute('title')).toBe('Updated hint')
    expect(control.tabIndex).toBe(-1)

    page.setData({ disabled: true, tabindex: 0 })
    expectSingleControl()
    expect(control.disabled).toBe(true)
    expect(control.getAttribute('aria-disabled')).toBe('true')
    control.click()
    host.click()
    expect(tap).toHaveBeenCalledTimes(1)

    page.setData({ disabled: false, state: false, label: null, title: null, tabindex: null, text: 'Name from content' })
    expectSingleControl()
    expect(control.getAttribute(stateAttribute)).toBe('false')
    expect(control.hasAttribute('aria-label')).toBe(false)
    expect(control.hasAttribute('title')).toBe(false)
    expect(control.hasAttribute('tabindex')).toBe(false)
    expect(control.textContent).toBe('Name from content')
    expect(control.disabled).toBe(false)
    control.focus()
    expect(document.activeElement).toBe(control)
    control.click()
    expect(tap).toHaveBeenCalledTimes(2)

    // Flush DOM observers as well as the synchronous native property observers.
    await Promise.resolve()
    expectSingleControl()
    expect(reportError).not.toHaveBeenCalled()
  })

  it('preserves mixed checkbox state, required state and popup semantics on the real controls', () => {
    const { page, reportError } = mountNative(`
      <button role="checkbox" aria-checked="{{checked}}" aria-required="{{required}}">Notifications</button>
      <button role="combobox" aria-expanded="{{expanded}}" aria-haspopup="listbox">Destination</button>
      <input role="combobox" aria-label="Search destinations" aria-expanded="{{expanded}}"
        aria-haspopup="listbox" aria-autocomplete="list" />
    `, { checked: 'mixed', required: true, expanded: false })
    const checkbox = document.querySelector('button[role="checkbox"]')!
    const combo = document.querySelector('button[role="combobox"]')!
    const search = document.querySelector('input[role="combobox"]')!
    expect(checkbox.getAttribute('aria-checked')).toBe('mixed')
    expect(checkbox.getAttribute('aria-required')).toBe('true')
    for (const control of [combo, search]) {
      expect(control.getAttribute('aria-haspopup')).toBe('listbox')
      expect(control.getAttribute('aria-expanded')).toBe('false')
    }
    expect(search.getAttribute('aria-autocomplete')).toBe('list')
    page.setData({ checked: false, required: false, expanded: true })
    expect(checkbox.getAttribute('aria-checked')).toBe('false')
    expect(checkbox.getAttribute('aria-required')).toBe('false')
    expect(combo.getAttribute('aria-expanded')).toBe('true')
    expect(search.getAttribute('aria-expanded')).toBe('true')
    for (const host of document.querySelectorAll<HTMLElement>('wx-button, wx-input')) { expectWrapperWithoutSemantics(host) }
    expect(reportError).not.toHaveBeenCalled()
  })

  it.each([
    ['navigator', 'a', 'link', 'url="#destination"'],
    ['image', 'img', 'img', ''],
    ['form', 'form', 'form', ''],
    ['label', 'label', 'group', ''],
    ['rich-text', 'span', 'region', ''],
    ['textarea', 'textarea', 'textbox', ''],
  ])('keeps %s semantics on its rendered %s', (tag, controlTag, role, attributes) => {
    const { page, reportError } = mountNative(`
      <${tag} ${attributes} role="${role}" aria-label="{{label}}" tabindex="{{tabindex}}" />
    `, { label: 'Initial name', tabindex: 0 })
    const hosts = document.querySelectorAll<HTMLElement>(`wx-${tag}`)
    const control = document.querySelector(controlTag)!
    expect(Array.from(document.querySelectorAll(`[role="${role}"]`))).toEqual([control])
    expect(control.getAttribute('aria-label')).toBe('Initial name')
    hosts.forEach(expectWrapperWithoutSemantics)
    page.setData({ label: 'Updated name', tabindex: -1 })
    expect(Array.from(document.querySelectorAll(`[role="${role}"]`))).toEqual([control])
    expect(control.getAttribute('aria-label')).toBe('Updated name')
    expect(control.getAttribute('tabindex')).toBe('-1')
    hosts.forEach(expectWrapperWithoutSemantics)
    expect(reportError).not.toHaveBeenCalled()
  })

  it('retains semantics and keyboard activation on native views', () => {
    const tap = vi.fn()
    const { page, reportError } = mountNative(`
      <view role="button" aria-label="{{label}}" aria-expanded="{{expanded}}"
        aria-disabled="{{disabled}}" tabindex="0" bindtap="tap">Open panel</view>
    `, { label: 'Open', expanded: false, disabled: false }, { tap })
    const host = document.querySelector<HTMLElement>('wx-view')!
    expect(Array.from(document.querySelectorAll('[role="button"]'))).toEqual([host])
    expect(host.getAttribute('aria-expanded')).toBe('false')
    expect(host.getAttribute('aria-label')).toBe('Open')
    host.focus()
    expect(document.activeElement).toBe(host)
    host.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    expect(tap).toHaveBeenCalledTimes(1)
    page.setData({ label: 'Close', expanded: true, disabled: true })
    expect(host.getAttribute('aria-expanded')).toBe('true')
    expect(host.getAttribute('aria-disabled')).toBe('true')
    expect(host.getAttribute('aria-label')).toBe('Close')
    host.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }))
    expect(tap).toHaveBeenCalledTimes(1)
    expect(reportError).not.toHaveBeenCalled()
  })

  it('keeps aria-disabled buttons focusable while rejecting control and wrapper taps', () => {
    const tap = vi.fn()
    const { page, reportError } = mountNative(`
      <button role="option" aria-disabled="{{disabled}}" bindtap="tap">Unavailable region</button>
    `, { disabled: 'true' }, { tap })
    const host = document.querySelector<HTMLElement>('wx-button')!
    const control = document.querySelector<HTMLButtonElement>('button[role="option"]')!
    expectWrapperWithoutSemantics(host)
    expect(control.disabled).toBe(false)
    expect(control.getAttribute('aria-disabled')).toBe('true')
    control.focus()
    expect(document.activeElement).toBe(control)
    control.click()
    host.click()
    expect(tap).not.toHaveBeenCalled()
    page.setData({ disabled: 'false' })
    expect(control.getAttribute('aria-disabled')).toBe('false')
    control.click()
    host.click()
    expect(tap).toHaveBeenCalledTimes(2)
    expectWrapperWithoutSemantics(host)
    expect(reportError).not.toHaveBeenCalled()
  })

  it('keeps DOM label, description and controlled-panel references on the semantic control', () => {
    document.body.innerHTML = `
      <span id="destination-label">Destination</span><span id="destination-help">Choose a region</span>
      <div id="destinations" role="listbox"></div><div id="regions" role="listbox"></div>
    `
    const { page, reportError } = mountNative(`
      <button role="combobox" aria-labelledby="{{labelledby}}" aria-describedby="{{describedby}}"
        aria-controls="{{controls}}" aria-expanded="{{expanded}}">Choose</button>
    `, { labelledby: 'destination-label', describedby: 'destination-help', controls: 'destinations', expanded: false })
    const control = document.querySelector<HTMLButtonElement>('button[role="combobox"]')!
    const host = document.querySelector<HTMLElement>('wx-button')!
    expect(document.getElementById(control.getAttribute('aria-labelledby')!)?.textContent).toBe('Destination')
    expect(document.getElementById(control.getAttribute('aria-describedby')!)?.textContent).toBe('Choose a region')
    expect(document.getElementById(control.getAttribute('aria-controls')!)?.getAttribute('role')).toBe('listbox')
    expectWrapperWithoutSemantics(host)
    page.setData({ controls: 'regions', expanded: true })
    expect(document.getElementById(control.getAttribute('aria-controls')!)).toBe(document.getElementById('regions'))
    expect(control.getAttribute('aria-expanded')).toBe('true')
    expectWrapperWithoutSemantics(host)
    page.setData({ labelledby: null, describedby: null, controls: null })
    expect(control.hasAttribute('aria-labelledby')).toBe(false)
    expect(control.hasAttribute('aria-describedby')).toBe(false)
    expect(control.hasAttribute('aria-controls')).toBe(false)
    expectWrapperWithoutSemantics(host)
    expect(reportError).not.toHaveBeenCalled()
  })

  it('keeps implicit labels associated with the real nested inputs', () => {
    const { page, reportError } = mountNative(`
      <label><text>{{label}}</text><input value="" /></label>
      <label><text>Notes</text><textarea /></label>
    `, { label: 'Name' })
    const labels = Array.from(document.querySelectorAll<HTMLLabelElement>('wx-label > label'))
    const input = document.querySelector<HTMLInputElement>('wx-input > input')!
    const textarea = document.querySelector<HTMLTextAreaElement>('wx-textarea > textarea')!
    expect(labels[0]!.control).toBe(input)
    expect(labels[1]!.control).toBe(textarea)
    expect(Array.from(input.labels ?? [])).toEqual([labels[0]])
    expect(Array.from(textarea.labels ?? [])).toEqual([labels[1]])
    page.setData({ label: 'Contact name' })
    expect(labels[0]!.textContent).toBe('Contact name')
    expect(labels[0]!.control).toBe(input)
    expect(reportError).not.toHaveBeenCalled()
  })
  it('moves requested button focus without stealing it on unrelated updates', () => {
    const { page } = mountNative(`
      <button focus="{{first}}">{{label}}</button>
      <button focus="{{second}}" disabled="{{disabled}}">Second</button>
    `, { first: false, second: false, disabled: false, label: 'First' })
    const [first, second] = Array.from(document.querySelectorAll<HTMLButtonElement>('wx-button > button'))
    expect(document.activeElement).toBe(document.body)
    page.setData({ first: true })
    expect(document.activeElement).toBe(first)
    second!.focus()
    page.setData({ label: 'Renamed' })
    expect(document.activeElement).toBe(second)
    first!.focus()
    page.setData({ first: false, second: true })
    expect(document.activeElement).toBe(second)
    page.setData({ second: false, disabled: true })
    first!.focus()
    page.setData({ second: true })
    expect(document.activeElement).toBe(first)
  })
})

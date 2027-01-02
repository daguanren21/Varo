// @vitest-environment jsdom

import type { template } from 'glass-easel'
import type { NativeArtifactBundle, NativeGlobals } from '../src/runtime/artifacts.ts'
import type { PreviewSelectorQuery, PreviewSelectorResult } from '../src/runtime/selector-query.ts'
import { compileFunction } from 'node:vm'
import { TmplGroup } from 'glass-easel-template-compiler'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { mountWeappWebPreview } from '../src/runtime/mount.ts'
import { nativeTemplates } from '../src/runtime/native-templates.ts'

interface NativeInstance {
  createSelectorQuery: () => PreviewSelectorQuery
  setData: (data: Record<string, unknown>) => void
}
interface NativeWx {
  chooseMessageFile: (options: { success: (result: { tempFiles: { path: string }[] }) => void }) => void
  createSelectorQuery: () => PreviewSelectorQuery
  createCanvasContext: (id: string, owner?: unknown) => unknown
  canIUse: (name: string) => boolean
  getNetworkType: (options: Record<string, unknown>) => void
  getAppBaseInfo: () => { theme?: string }
  onThemeChange: (listener: (value: unknown) => void) => void
  offThemeChange: (listener?: (value: unknown) => void) => void
  onNetworkStatusChange: (listener: (value: unknown) => void) => void
  offNetworkStatusChange: (listener?: (value: unknown) => void) => void
  pageScrollTo: (options: Record<string, unknown>) => void
}

function compileTemplates(sources: Record<string, string>): NativeArtifactBundle['builtinTemplates'] {
  const group = new TmplGroup()
  try {
    for (const [path, source] of Object.entries(sources)) { group.addTmpl(path, source) }
    const groupList = compileFunction(`return ${group.getTmplGenObjectGroups()}`)() as NonNullable<template.ComponentTemplate['groupList']>
    return Object.fromEntries(Object.keys(sources).map(path => [path, { groupList, content: groupList[path] }]))
  }
  finally {
    group.free()
  }
}

let builtinTemplates: NativeArtifactBundle['builtinTemplates']
const cleanups: Array<() => void> = []
beforeAll(() => { builtinTemplates = compileTemplates(nativeTemplates) })
afterEach(() => {
  for (const cleanup of cleanups.splice(0).reverse()) { cleanup() }
  vi.restoreAllMocks()
  document.body.replaceChildren()
})

it('reports an unknown theme without a media API instead of inventing a light preference', async () => {
  vi.stubGlobal('matchMedia', undefined)
  try {
    const fixture = startPageFixture([], {})
    const close = await fixture.pending
    expect(fixture.wx.getAppBaseInfo().theme).toBeUndefined()
    expect(fixture.wx.canIUse('onThemeChange')).toBe(false)
    expect(fixture.wx.canIUse('offThemeChange')).toBe(false)
    close()
  }
  finally { vi.unstubAllGlobals() }
})

it('maps live media changes to the same theme as getAppBaseInfo and releases subscribers on disposal', async () => {
  const media = Object.assign(new EventTarget(), { matches: false })
  const subscribe = vi.spyOn(media, 'addEventListener')
  const unsubscribe = vi.spyOn(media, 'removeEventListener')
  vi.stubGlobal('matchMedia', (query: string) => query === '(prefers-color-scheme: dark)' ? media : undefined)
  try {
    const fixture = startPageFixture([], {})
    const close = await fixture.pending
    const { wx } = fixture
    expect(wx.getAppBaseInfo().theme).toBe('light')
    const left = vi.fn()
    const right = vi.fn()
    wx.onThemeChange(left)
    wx.onThemeChange(right)
    expect(subscribe).toHaveBeenCalledOnce()
    media.matches = true
    media.dispatchEvent(new Event('change'))
    expect(wx.getAppBaseInfo().theme).toBe('dark')
    expect(left).toHaveBeenCalledExactlyOnceWith({ theme: 'dark' })
    wx.offThemeChange(left)
    media.matches = false
    media.dispatchEvent(new Event('change'))
    expect(left).toHaveBeenCalledOnce()
    expect(right).toHaveBeenLastCalledWith({ theme: 'light' })
    close()
    expect(unsubscribe).toHaveBeenCalledExactlyOnceWith('change', subscribe.mock.calls[0][1])
    media.dispatchEvent(new Event('change'))
    expect(right).toHaveBeenCalledTimes(2)
  }
  finally { vi.unstubAllGlobals() }
})

function register(globals: NativeGlobals, kind: 'App' | 'Page' | 'Component', definition: Record<string, unknown>) {
  const constructor = globals[kind] as (definition: Record<string, unknown>) => unknown
  constructor(definition)
}

function startPageFixture(
  events: string[],
  definition: Record<string, unknown>,
  { kind = 'Page', onChildReady, content, assets = {}, ...pageConfig }: {
    kind?: 'Page' | 'Component'
    content?: string
    assets?: NativeArtifactBundle['assets']
    onChildReady?: () => void
    onReachBottomDistance?: number
  } = {},
) {
  let wx!: NativeWx
  const templates = compileTemplates({
    'pages/life': content ?? `${onChildReady ? '<life-child wx:if="{{!removed}}" />' : ''}<life-child /><view>{{message}}</view>`,
    'components/child': '<view />',
  })
  const artifacts: NativeArtifactBundle = {
    digest: 'native-page-lifetimes',
    pages: { life: 'pages/life' },
    builtinTemplates,
    styles: {},
    assets,
    components: {
      'pages/life': {
        config: { ...pageConfig, usingComponents: { 'life-child': '/components/child' } },
        template: templates['pages/life'],
        styleScope: '',
      },
      'components/child': {
        config: { component: true },
        template: templates['components/child'],
        styleScope: '',
      },
    },
    modules: {
      'app.js': (_require, _module, _exports, globals) => {
        register(globals, 'App', {
          onShow() { events.push('app.show') },
          onHide() { events.push('app.hide') },
        })
      },
      'pages/life.js': (_require, _module, _exports, globals) => {
        wx = globals.wx as NativeWx
        register(globals, kind, definition)
      },
      'components/child.js': (_require, _module, _exports, globals) => {
        register(globals, 'Component', {
          lifetimes: {
            attached() { events.push('child.attached') },
            ready() { events.push('child.ready'); onChildReady?.() },
            detached() { events.push('child.detached') },
          },
          pageLifetimes: {
            show() { events.push('child.show') },
            hide() { events.push('child.hide') },
          },
        })
      },
    },
  }
  const mount = document.createElement('div')
  document.body.append(mount)
  const abort = new AbortController()
  cleanups.push(() => abort.abort())
  const errors: unknown[] = []
  const pending = mountWeappWebPreview({
    artifacts,
    mount,
    session: {
      pagePath: 'pages/life',
      query: { title: 'Hello & welcome' },
      signal: abort.signal,
      ready() { events.push('session.ready') },
      fail(error) { errors.push(error) },
    },
  })
  return { pending, abort, mount, errors, get wx() { return wx } }
}

describe('native preview page lifetimes', () => {
  it('displays only local image URLs selected by this preview and revokes them on teardown', async () => {
    const revoke = vi.fn()
    vi.stubGlobal('URL', class extends URL {
      static createObjectURL(file: File) { return `blob:local-${file.name}` }
      static revokeObjectURL = revoke
    })
    try {
      const content = '<image src="{{src}}" />'
      const onLoad = vi.fn<(this: NativeInstance) => void>()
      const owner = startPageFixture([], { onLoad }, { content })
      const close = await owner.pending
      const first = onLoad.mock.contexts[0]
      const selected = new Promise<string[]>((resolve) => {
        owner.wx.chooseMessageFile({ success: ({ tempFiles }) => resolve(tempFiles.map(item => item.path)) })
      })
      const input = document.querySelector<HTMLInputElement>('[data-weapp-web-file-picker]')!
      Object.defineProperty(input, 'files', { value: [
        new File(['image'], 'photo.png', { type: 'image/png' }),
        new File(['document'], 'note.txt', { type: 'text/plain' }),
      ] })
      input.dispatchEvent(new Event('change'))
      const [photo, documentUrl] = await selected
      first.setData({ src: photo })
      await vi.waitFor(() => expect(owner.mount.querySelector('img')?.getAttribute('src')).toBe(photo))
      expect(owner.errors).toEqual([])

      const other = startPageFixture([], { data: { src: photo } }, { content })
      const closeOther = await other.pending
      expect(other.mount.querySelector('img')?.hasAttribute('src')).toBe(false)
      expect(other.errors.some(error => String(error).includes('不支持的预览资源地址'))).toBe(true)
      closeOther()
      expect(revoke).not.toHaveBeenCalled()
      first.setData({ src: documentUrl })
      await vi.waitFor(() => expect(owner.mount.querySelector('img')?.hasAttribute('src')).toBe(false))
      expect(owner.errors.some(error => String(error).includes('不支持的预览资源地址'))).toBe(true)
      close()
      expect(revoke.mock.calls).toEqual([[photo], [documentUrl]])
    }
    finally {
      vi.unstubAllGlobals()
    }
  })

  it.each(['photo.jpg', './photo.jpg', '/photo.jpg'])('does not grant a preview access to a foreign blob via %s', async (src) => {
    const fixture = startPageFixture([], { data: { src } }, {
      content: '<image src="{{src}}" /><image src="cover.jpg" />',
      assets: { 'photo.jpg': 'blob:foreign', 'cover.jpg': '/local/cover.jpg' },
    })
    await fixture.pending
    const [photo, cover] = fixture.mount.querySelectorAll('img')
    expect(cover.getAttribute('src')).toBe(new URL('/local/cover.jpg', window.location.href).href)
    expect(photo.hasAttribute('src')).toBe(false)
    expect(fixture.errors.some(error => String(error).includes('不支持的预览资源地址'))).toBe(true)
  })

  it('shows the loaded Page, waits for children, and unloads the same instance once', async () => {
    const events: string[] = []
    const receivers = new Set<NativeInstance>()
    const hook = (name: string) => function (this: NativeInstance) {
      receivers.add(this)
      events.push(name)
    }
    const fixture = startPageFixture(events, {
      onLoad(this: NativeInstance, query: { title: string }) {
        receivers.add(this)
        this.setData({ message: query.title })
        events.push('load')
      },
      onShow: hook('show'),
      onReady: hook('ready'),
      onHide: hook('hide'),
      onUnload: hook('unload'),
    })
    const close = await fixture.pending
    expect(fixture.mount.textContent).toBe('Hello & welcome')
    expect(events).toEqual(['app.show', 'child.attached', 'load', 'show', 'child.show', 'child.ready', 'ready', 'session.ready'])
    events.length = 0
    const visibility = vi.spyOn(document, 'visibilityState', 'get')
    for (const state of ['hidden', 'hidden', 'visible', 'visible', 'hidden'] as const) {
      visibility.mockReturnValue(state)
      document.dispatchEvent(new Event('visibilitychange'))
    }
    close()
    fixture.abort.abort()
    close()
    visibility.mockReturnValue('visible')
    document.dispatchEvent(new Event('visibilitychange'))
    expect(events).toEqual([
      'app.hide',
      'hide',
      'child.hide',
      'app.show',
      'show',
      'child.show',
      'app.hide',
      'hide',
      'child.hide',
      'unload',
      'child.detached',
    ])
    expect(receivers.size).toBe(1)
    expect(fixture.errors).toEqual([])
  })

  it('loads an initially hidden page without reporting foreground visibility', async () => {
    const events: string[] = []
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    const fixture = startPageFixture(events, {
      onLoad() { events.push('load') },
      onShow() { events.push('show') },
      onReady() { events.push('ready') },
      onHide() { events.push('hide') },
    })
    const close = await fixture.pending
    expect(events).toEqual(['child.attached', 'load', 'child.ready', 'ready', 'session.ready'])
    visibility.mockReturnValue('visible')
    document.dispatchEvent(new Event('visibilitychange'))
    expect(events.slice(-3)).toEqual(['app.show', 'show', 'child.show'])
    close()
    expect(events.filter(event => event === 'hide')).toHaveLength(1)
  })

  it.each(['hidden', 'visible'] as const)('balances App visibility when a %s page fails to load', async (visibility) => {
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(visibility)
    const events: string[] = []
    const error = new Error('page failed')
    const fixture = startPageFixture(events, {
      onLoad() { throw error },
      onShow() { events.push('show') },
      onHide() { events.push('hide') },
      onUnload() { events.push('unload') },
    })
    await expect(fixture.pending).rejects.toBe(error)
    expect(events).toEqual(visibility === 'hidden'
      ? ['child.attached', 'unload', 'child.detached']
      : ['app.show', 'child.attached', 'app.hide', 'unload', 'child.detached'])
    expect(fixture.mount.childNodes).toHaveLength(0)
  })

  it('skips a sibling detached by a ready callback in the same batch', async () => {
    const events: string[] = []
    const onLoad = vi.fn<(this: NativeInstance) => void>()
    const fixture = startPageFixture(events, {
      onLoad,
      onReady() { events.push('ready') },
    }, { onChildReady: () => onLoad.mock.contexts[0].setData({ removed: true }) })
    const close = await fixture.pending
    expect(events.filter(event => event.startsWith('child.'))).toEqual([
      'child.attached',
      'child.attached',
      'child.show',
      'child.show',
      'child.ready',
      'child.detached',
    ])
    expect(events.slice(-2)).toEqual(['ready', 'session.ready'])
    close()
    expect(fixture.errors).toEqual([])
  })

  it('keeps Component pages on their own lifetimes, not similarly named methods', async () => {
    const events: string[] = []
    const method = vi.fn()
    const fixture = startPageFixture(events, {
      onLoad() { events.push('root.load') },
      methods: { onShow: method, onHide: method, onReady: method, onUnload: method },
      lifetimes: {
        attached() { events.push('root.attached') },
        ready() { events.push('root.ready') },
        detached() { events.push('root.detached') },
      },
      pageLifetimes: {
        show() { events.push('root.show') },
        hide() { events.push('root.hide') },
      },
    }, { kind: 'Component' })
    const close = await fixture.pending
    close()
    expect(events.filter(event => event.startsWith('root.'))).toEqual([
      'root.attached',
      'root.load',
      'root.show',
      'root.ready',
      'root.hide',
      'root.detached',
    ])
    expect(method).not.toHaveBeenCalled()
    expect(fixture.errors).toEqual([])
  })

  it('unloads before release and cancels pending readiness on abort', async () => {
    const events: string[] = []
    const fixture = startPageFixture(events, {
      onShow() { events.push('show') },
      onReady() { events.push('ready') },
      onHide() { events.push('hide') },
      onUnload() { events.push('unload') },
    })
    fixture.abort.abort()
    const close = await fixture.pending
    close()
    expect(events).toEqual([
      'app.show',
      'child.attached',
      'show',
      'child.show',
      'hide',
      'child.hide',
      'app.hide',
      'unload',
      'child.detached',
    ])
    expect(fixture.mount.childNodes).toHaveLength(0)
    expect(fixture.errors).toEqual([])
  })

  it('releases children and the host even when both hide and unload throw', async () => {
    const events: string[] = []
    const hideError = new Error('hide failed')
    const unloadError = new Error('unload failed')
    const fixture = startPageFixture(events, {
      onHide() { throw hideError },
      onUnload() { throw unloadError },
    })
    const close = await fixture.pending
    events.length = 0
    close()
    close()
    expect(fixture.errors).toEqual([hideError, unloadError])
    expect(events).toEqual(['child.hide', 'app.hide', 'child.detached'])
    expect(fixture.mount.childNodes).toHaveLength(0)
  })
})

function pageViewport() {
  // jsdom has no layout; only supply viewport geometry and real window scroll events.
  cleanups.push(() => vi.unstubAllGlobals())
  vi.stubGlobal('innerHeight', 400)
  vi.stubGlobal('scrollY', 0)
  const height = vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(1000)
  const scroll = (top: number) => {
    vi.stubGlobal('scrollY', top)
    window.dispatchEvent(new Event('scroll'))
  }
  return { height, scroll }
}

describe('native preview Page onReachBottom', () => {
  it('calls the loaded Page once per downward entry into the default 50px band', async () => {
    const { scroll } = pageViewport()
    const onLoad = vi.fn<(this: NativeInstance) => void>()
    const onReachBottom = vi.fn()
    const fixture = startPageFixture([], { onLoad, onReachBottom })
    await fixture.pending
    scroll(549)
    expect(onReachBottom).not.toHaveBeenCalled()
    for (const top of [550, 550, 580, 565, 600]) { scroll(top) }
    expect(onReachBottom).toHaveBeenCalledExactlyOnceWith()
    expect(onReachBottom.mock.contexts[0]).toBe(onLoad.mock.contexts[0])
    scroll(549)
    scroll(590)
    expect(onReachBottom).toHaveBeenCalledTimes(2)
    expect(fixture.errors).toEqual([])
  })

  it('uses the configured distance again when appended rows move the boundary between scrolls', async () => {
    const { scroll, height } = pageViewport()
    const hits: number[] = []
    const fixture = startPageFixture([], {
      onReachBottom() {
        hits.push(window.scrollY)
        height.mockReturnValue(1300)
      },
    }, { onReachBottomDistance: 80 })
    await fixture.pending
    for (const top of [519, 520, 820, 900]) { scroll(top) }
    expect(hits).toEqual([520, 820])
  })

  it('honors zero distance and ignores overscroll on a page that fits', async () => {
    const { scroll, height } = pageViewport()
    height.mockReturnValue(400)
    const onReachBottom = vi.fn()
    const fixture = startPageFixture([], { onReachBottom }, { onReachBottomDistance: 0 })
    await fixture.pending
    scroll(1)
    scroll(0)
    height.mockReturnValue(1000)
    scroll(599)
    expect(onReachBottom).not.toHaveBeenCalled()
    scroll(600)
    expect(onReachBottom).toHaveBeenCalledOnce()
  })

  it('ignores hidden scrolls, upward movement on return and scrolls after disposal', async () => {
    const { scroll } = pageViewport()
    const visibility = vi.spyOn(document, 'visibilityState', 'get')
    const onReachBottom = vi.fn()
    const fixture = startPageFixture([], { onReachBottom })
    const close = await fixture.pending
    visibility.mockReturnValue('hidden')
    document.dispatchEvent(new Event('visibilitychange'))
    scroll(600)
    visibility.mockReturnValue('visible')
    document.dispatchEvent(new Event('visibilitychange'))
    scroll(580)
    expect(onReachBottom).not.toHaveBeenCalled()
    scroll(400)
    scroll(580)
    expect(onReachBottom).toHaveBeenCalledOnce()
    scroll(400)
    close()
    scroll(600)
    expect(onReachBottom).toHaveBeenCalledOnce()
  })

  it('stops dispatch if onPageScroll unloads the page', async () => {
    const { scroll } = pageViewport()
    const onReachBottom = vi.fn()
    const fixture = startPageFixture([], {
      onPageScroll() { fixture.abort.abort() },
      onReachBottom,
    })
    await fixture.pending
    scroll(600)
    expect(fixture.abort.signal.aborted).toBe(true)
    expect(onReachBottom).not.toHaveBeenCalled()
  })

  it('forwards thrown and rejected callbacks to the session', async () => {
    const { scroll } = pageViewport()
    const thrown = new Error('sync failure')
    const rejected = new Error('async failure')
    const onReachBottom = vi.fn().mockImplementationOnce(() => { throw thrown }).mockRejectedValueOnce(rejected)
    const fixture = startPageFixture([], { onReachBottom })
    await fixture.pending
    scroll(550)
    scroll(400)
    scroll(600)
    await Promise.resolve()
    expect(fixture.errors).toEqual([thrown, rejected])
  })

  it('forwards ordinary page scrolls without measuring the document for a missing handler', async () => {
    const { scroll, height } = pageViewport()
    const onPageScroll = vi.fn()
    const fixture = startPageFixture([], { onPageScroll })
    await fixture.pending
    height.mockClear()
    scroll(600)
    expect(onPageScroll).toHaveBeenCalledExactlyOnceWith({ scrollTop: 600 })
    expect(height).not.toHaveBeenCalled()
  })
})

describe('preview wx network status', () => {
  it('queries the browser asynchronously without guessing an online transport', async () => {
    const fixture = startPageFixture([], {})
    await fixture.pending
    const online = vi.spyOn(navigator, 'onLine', 'get')
    for (const [connected, networkType] of [[true, 'unknown'], [false, 'none']] as const) {
      online.mockReturnValue(connected)
      const success = vi.fn()
      const fail = vi.fn()
      const complete = vi.fn()
      fixture.wx.getNetworkType({ success, fail, complete })
      expect(success).not.toHaveBeenCalled()
      await Promise.resolve()
      const result = { networkType, errMsg: 'getNetworkType:ok' }
      expect(success).toHaveBeenCalledExactlyOnceWith(result)
      expect(complete).toHaveBeenCalledExactlyOnceWith(result)
      expect(success).toHaveBeenCalledBefore(complete)
      expect(fail).not.toHaveBeenCalled()
    }
  })

  it('shares browser listeners until the last subscriber leaves and detaches again on close', async () => {
    const add = vi.spyOn(window, 'addEventListener')
    const remove = vi.spyOn(window, 'removeEventListener')
    const networkAdds = () => add.mock.calls.filter(([type]) => type === 'online' || type === 'offline')
    const fixture = startPageFixture([], {})
    const close = await fixture.pending
    const { wx } = fixture
    const first = vi.fn()
    const second = vi.fn()
    expect(networkAdds()).toHaveLength(0)
    wx.onNetworkStatusChange(first)
    wx.onNetworkStatusChange(first)
    wx.onNetworkStatusChange(second)
    const attached = networkAdds()
    expect(attached).toHaveLength(2)
    window.dispatchEvent(new Event('offline'))
    expect(first).toHaveBeenCalledExactlyOnceWith({ networkType: 'none', isConnected: false })
    wx.offNetworkStatusChange(first)
    window.dispatchEvent(new Event('online'))
    expect(first).toHaveBeenCalledOnce()
    expect(second.mock.calls).toEqual([
      [{ networkType: 'none', isConnected: false }],
      [{ networkType: 'unknown', isConnected: true }],
    ])
    wx.offNetworkStatusChange(second)
    for (const [type, listener] of attached) { expect(remove).toHaveBeenCalledWith(type, listener) }
    wx.onNetworkStatusChange(second)
    wx.offNetworkStatusChange()
    window.dispatchEvent(new Event('offline'))
    expect(second).toHaveBeenCalledTimes(2)

    add.mockClear()
    remove.mockClear()
    wx.onNetworkStatusChange(first)
    window.dispatchEvent(new Event('online'))
    expect(first).toHaveBeenCalledTimes(2)
    close()
    const reattached = networkAdds()
    expect(reattached).toHaveLength(2)
    for (const [type, listener] of reattached) { expect(remove).toHaveBeenCalledWith(type, listener) }
    wx.onNetworkStatusChange(second)
    window.dispatchEvent(new Event('offline'))
    expect(first).toHaveBeenCalledTimes(2)
    expect(second).toHaveBeenCalledTimes(2)
  })

  it('does not revisit a re-registered listener or deliver to removed subscribers', async () => {
    const fixture = startPageFixture([], {})
    const close = await fixture.pending
    const { wx } = fixture
    const calls: string[] = []
    const removed = () => { calls.push('removed') }
    function refresh() {
      calls.push('refresh')
      wx.offNetworkStatusChange(removed)
      if (calls.length === 1) {
        wx.offNetworkStatusChange(refresh)
        wx.onNetworkStatusChange(refresh)
      }
    }
    wx.onNetworkStatusChange(refresh)
    wx.onNetworkStatusChange(removed)
    wx.onNetworkStatusChange(() => { calls.push('stable') })
    window.dispatchEvent(new Event('offline'))
    expect(calls).toEqual(['refresh', 'stable'])
    window.dispatchEvent(new Event('online'))
    expect(calls).toEqual(['refresh', 'stable', 'stable', 'refresh'])
    close()
  })

  it('drops pending results and skips complete when success closes the preview', async () => {
    const fixture = startPageFixture([], {})
    const close = await fixture.pending
    const late = vi.fn()
    const success = vi.fn(close)
    fixture.wx.getNetworkType({ success, complete: late })
    fixture.wx.getNetworkType({ success: late, complete: late })
    await Promise.resolve()
    expect(success).toHaveBeenCalledOnce()
    expect(late).not.toHaveBeenCalled()
  })
})

async function mountScrollFixture(reducedMotion = false) {
  const onPageScroll = vi.fn()
  const fixture = startPageFixture([], { onPageScroll })
  await fixture.pending
  vi.useFakeTimers({ toFake: ['performance', 'requestAnimationFrame', 'cancelAnimationFrame'] })
  cleanups.push(() => { vi.useRealTimers(); vi.unstubAllGlobals() })
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: reducedMotion && query === '(prefers-reduced-motion: reduce)' }))
  // jsdom has no viewport scrolling. Keep the mounted Page and its scroll listener real.
  vi.stubGlobal('scrollY', 400)
  const scrollTo = vi.fn(({ top }: ScrollToOptions) => {
    vi.stubGlobal('scrollY', top)
    window.dispatchEvent(new Event('scroll'))
  })
  vi.stubGlobal('scrollTo', scrollTo)
  return { wx: fixture.wx, abort: fixture.abort, onPageScroll, scrollTo }
}

describe('preview wx.pageScrollTo', () => {
  it('drives page scroll events for 300ms by default and finishes only after the last write', async () => {
    const { wx, onPageScroll } = await mountScrollFixture()
    const success = vi.fn()
    const complete = vi.fn()
    expect(wx.canIUse('pageScrollTo')).toBe(true)
    wx.pageScrollTo({ scrollTop: 0, success, complete })
    vi.advanceTimersByTime(288)
    await Promise.resolve()
    expect(window.scrollY).toBeGreaterThan(0)
    expect(window.scrollY).toBeLessThan(400)
    expect(onPageScroll).toHaveBeenLastCalledWith({ scrollTop: window.scrollY })
    expect(complete).not.toHaveBeenCalled()
    vi.advanceTimersByTime(16)
    await Promise.resolve()
    expect(onPageScroll).toHaveBeenLastCalledWith({ scrollTop: 0 })
    expect(success).toHaveBeenCalledExactlyOnceWith({ errMsg: 'pageScrollTo:ok' })
    expect(complete).toHaveBeenCalledExactlyOnceWith(success.mock.calls[0]![0])
    expect(success).toHaveBeenCalledBefore(complete)
    expect(vi.getTimerCount()).toBe(0)
  })

  it.each([false, true])('writes immediately for zero duration or reduced motion (reduced: %s)', async (reduced) => {
    const { wx, scrollTo } = await mountScrollFixture(reduced)
    const success = vi.fn()
    wx.pageScrollTo({ scrollTop: 32.5, duration: reduced ? 100 : 0, success })
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 32.5, behavior: 'instant' })
    expect(success).not.toHaveBeenCalled()
    await Promise.resolve()
    expect(success).toHaveBeenCalledExactlyOnceWith({ errMsg: 'pageScrollTo:ok' })
    expect(vi.getTimerCount()).toBe(0)
  })

  it('rejects invalid and selector requests without moving and reports window failures', async () => {
    const { wx, scrollTo } = await mountScrollFixture()
    const success = vi.fn()
    for (const input of [{ scrollTop: '0' }, { scrollTop: NaN }, { scrollTop: 0, duration: -1 }, { scrollTop: 0, selector: '#header' }]) {
      const fail = vi.fn()
      const complete = vi.fn()
      wx.pageScrollTo({ ...input, success, fail, complete })
      await Promise.resolve()
      expect(fail).toHaveBeenCalledExactlyOnceWith({ errMsg: expect.stringMatching(/^pageScrollTo:fail /) })
      expect(complete).toHaveBeenCalledExactlyOnceWith(fail.mock.calls[0]![0])
      expect(fail).toHaveBeenCalledBefore(complete)
    }
    expect(scrollTo).not.toHaveBeenCalled()
    scrollTo.mockImplementationOnce(() => { throw new Error('blocked') })
    const fail = vi.fn()
    wx.pageScrollTo({ scrollTop: 0, duration: 64, success, fail })
    vi.advanceTimersByTime(16)
    await Promise.resolve()
    expect(fail).toHaveBeenCalledExactlyOnceWith({ errMsg: 'pageScrollTo:fail blocked' })
    expect(success).not.toHaveBeenCalled()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('cancels a superseded scroll and drops queued results and outstanding frames on abort', async () => {
    const { wx, abort, scrollTo } = await mountScrollFixture()
    const success = vi.fn()
    const fail = vi.fn()
    const complete = vi.fn()
    wx.pageScrollTo({ scrollTop: 0, success, fail, complete })
    vi.advanceTimersByTime(16)
    wx.pageScrollTo({ scrollTop: 100, duration: 48, success })
    vi.advanceTimersByTime(48)
    await Promise.resolve()
    expect(fail).toHaveBeenCalledExactlyOnceWith({ errMsg: 'pageScrollTo:fail cancel' })
    expect(complete).toHaveBeenCalledExactlyOnceWith(fail.mock.calls[0]![0])
    expect(success).toHaveBeenCalledOnce()
    expect(window.scrollY).toBe(100)
    expect(vi.getTimerCount()).toBe(0)

    const late = vi.fn()
    wx.pageScrollTo({ scrollTop: 60, duration: 0, success: late })
    wx.pageScrollTo({ scrollTop: 0, success: late, fail: late, complete: late })
    abort.abort()
    expect(vi.getTimerCount()).toBe(0)
    scrollTo.mockClear()
    wx.pageScrollTo({ scrollTop: 200, duration: 0, success: late })
    vi.advanceTimersByTime(400)
    await Promise.resolve()
    expect(scrollTo).not.toHaveBeenCalled()
    expect(late).not.toHaveBeenCalled()
  })
})

async function mountCanvasFixture(pageKind: 'Page' | 'Component' = 'Component') {
  // jsdom lacks layout and element scrolling; keep native query ownership real.
  const scrollTo = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollTo')
  Object.defineProperty(HTMLElement.prototype, 'scrollTo', {
    configurable: true,
    value(this: HTMLElement, options: ScrollToOptions) {
      this.scrollLeft = options.left ?? this.scrollLeft
      this.scrollTop = options.top ?? this.scrollTop
    },
  })
  cleanups.push(() => {
    if (scrollTo) { Object.defineProperty(HTMLElement.prototype, 'scrollTo', scrollTo) }
    else { Reflect.deleteProperty(HTMLElement.prototype, 'scrollTo') }
  })
  vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(390)
  vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(844)
  const instances: { page?: NativeInstance, scopes: NativeInstance[], wx?: NativeWx } = { scopes: [] }
  const errors: unknown[] = []
  const ready = vi.fn()
  const changed = vi.fn()
  const templates = compileTemplates({
    'pages/canvas': '<canvas-scope wx:if="{{first}}" /><canvas-scope /><view id="page-view" />',
    'components/canvas-scope': `
      <canvas wx:if="{{visible}}" id="surface" canvas-id="surface" class="surface" type="2d" aria-label="{{label}}" />
      <canvas id="legacy" canvas-id="legacy" />
      <scroll-view id="scroll" scroll-y="{{true}}"><view class="content">Content</view></scroll-view>
      <input value="hello" bindinput="changed" />
      <button>Action</button>
    `,
  })
  const capturePage = function (this: NativeInstance) { instances.page = this }
  const artifacts: NativeArtifactBundle = {
    digest: 'native-canvas-query',
    pages: { canvas: 'pages/canvas' },
    builtinTemplates,
    styles: {},
    assets: {},
    components: {
      'pages/canvas': {
        config: { usingComponents: { 'canvas-scope': '/components/canvas-scope' } },
        template: templates['pages/canvas'],
        styleScope: '',
      },
      'components/canvas-scope': {
        config: { component: true },
        template: templates['components/canvas-scope'],
        styleScope: '',
      },
    },
    modules: {
      'app.js': (_require, _module, _exports, globals) => {
        const App = globals.App as (definition: Record<string, unknown>) => unknown
        App({})
      },
      'pages/canvas.js': (_require, _module, _exports, globals) => {
        instances.wx = globals.wx as NativeWx
        register(globals, pageKind, {
          data: { first: true },
          ...(pageKind === 'Page' ? { onLoad: capturePage } : { lifetimes: { created: capturePage } }),
        })
      },
      'components/canvas-scope.js': (_require, _module, _exports, globals) => {
        register(globals, 'Component', {
          data: { visible: true, label: 'Drawing' },
          methods: { changed },
          lifetimes: {
            created(this: NativeInstance) { instances.scopes.push(this) },
          },
        })
      },
    },
  }
  const mount = document.createElement('div')
  document.body.append(mount)
  const abort = new AbortController()
  cleanups.push(() => abort.abort())
  const close = await mountWeappWebPreview({
    artifacts,
    mount,
    session: { pagePath: 'pages/canvas', signal: abort.signal, ready, fail(error) { errors.push(error) } },
  })
  const [left, right] = instances.scopes
  if (!instances.page || !instances.wx || !left || !right) { throw new Error('The native canvas fixture did not initialize') }
  const hosts = [...mount.querySelectorAll<HTMLElement>('wx-canvas')].filter(host => host.getAttribute('type') === '2d')
  const controls = hosts.map(host => host.querySelector('canvas')!)
  if (hosts.length !== 2 || controls.some(control => !control)) { throw new Error('Expected two native Canvas2D controls') }
  // jsdom has no layout engine. Measure the actual adapter-owned host nodes;
  // selector resolution, component scope, field delivery and lifecycle stay real.
  hosts.forEach((host, index) => {
    vi.spyOn(host, 'getBoundingClientRect').mockReturnValue(new DOMRect(10, 20, 320 + index, 180 + index))
  })
  return { ...instances, page: instances.page, wx: instances.wx, left, right, hosts, controls, mount, close, errors, ready, changed }
}

function canvasResult(query: PreviewSelectorQuery) {
  return new Promise<PreviewSelectorResult | null>((resolve) => {
    query.select('#surface').fields({ node: true, size: true }, resolve).exec()
  })
}

describe('native selector-query Canvas2D ownership', () => {
  it.each(['Page', 'Component'] as const)('scopes instance and wx queries through real %s registrations', async (pageKind) => {
    const fixture = await mountCanvasFixture(pageKind)
    expect(fixture.ready).toHaveBeenCalledOnce()
    const first = await canvasResult(fixture.left.createSelectorQuery())
    const second = await canvasResult(fixture.right.createSelectorQuery())
    expect(first).toEqual({ node: fixture.controls[0], width: 320, height: 180 })
    expect(second).toEqual({ node: fixture.controls[1], width: 321, height: 181 })
    expect(first!.node).toBeInstanceOf(HTMLCanvasElement)
    expect(first!.node!.getContext).toBe(HTMLCanvasElement.prototype.getContext)
    expect(first!.node).not.toBe(second!.node)
    expect(await canvasResult(fixture.wx.createSelectorQuery().in(fixture.left))).toEqual(first)
    expect(await canvasResult(fixture.wx.createSelectorQuery().in(fixture.right))).toEqual(second)
    expect(await canvasResult(fixture.page.createSelectorQuery())).toBeNull()
    expect(await canvasResult(fixture.wx.createSelectorQuery())).toBeNull()
    expect(fixture.errors).toEqual([])
  })

  it('delivers ordered callbacks, scoped selectAll, geometry and scroll fields in one batch', async () => {
    const fixture = await mountCanvasFixture()
    const callbacks: string[] = []
    const query = fixture.left.createSelectorQuery()
    const callbackResults: unknown[] = []
    query.select('#surface').boundingClientRect((result) => {
      callbacks.push('rect')
      callbackResults.push(result)
    })
    query.selectAll('.surface').fields({ node: true, size: true }, (results) => {
      callbacks.push('nodes')
      callbackResults.push(results)
    })
    query.select('#scroll').fields({ size: true, scrollOffset: true }, (result) => {
      callbacks.push('scroll')
      callbackResults.push(result)
    })
    query.selectViewport().fields({ size: true }, (result) => {
      callbacks.push('viewport')
      callbackResults.push(result)
    })
    query.in(fixture.right).select('#surface').node((result) => {
      callbacks.push('other')
      callbackResults.push(result)
    })
    expect(callbacks).toEqual([])
    const results = await new Promise<unknown[]>(resolve => query.exec(resolve))
    expect(callbacks).toEqual(['rect', 'nodes', 'scroll', 'viewport', 'other'])
    expect(results).toHaveLength(5)
    expect(callbackResults).toEqual(results)
    expect(results[0]).toMatchObject({ id: 'surface', left: 10, top: 20, width: 320, height: 180 })
    expect(results[0]).not.toHaveProperty('node')
    expect(results[1]).toEqual([{ node: fixture.controls[0], width: 320, height: 180 }])
    expect(results[2]).toMatchObject({ width: 0, height: 0, scrollLeft: 0, scrollTop: 0 })
    expect(results[3]).toMatchObject({ width: 390, height: 844 })
    expect(results[4]).toEqual({ node: fixture.controls[1] })
    expect(fixture.errors).toEqual([])
  })

  it('does not return detached or replacement canvases from a stale component scope', async () => {
    const fixture = await mountCanvasFixture()
    const pending = canvasResult(fixture.left.createSelectorQuery())
    fixture.page.setData({ first: false })
    expect(await pending).toBeNull()
    expect(await canvasResult(fixture.left.createSelectorQuery())).toBeNull()
    expect(await canvasResult(fixture.wx.createSelectorQuery().in(fixture.left))).toBeNull()
    expect(await canvasResult(fixture.right.createSelectorQuery())).toMatchObject({ node: fixture.controls[1] })
    expect(() => fixture.wx.createCanvasContext('legacy', fixture.left)).toThrow('找不到 canvas')
    fixture.page.setData({ first: true })
    const replacement = fixture.scopes[2]!
    const replaced = await canvasResult(replacement.createSelectorQuery())
    expect(replaced?.node).toBeInstanceOf(HTMLCanvasElement)
    expect(replaced?.node).not.toBe(fixture.controls[0])
    expect(await canvasResult(fixture.left.createSelectorQuery())).toBeNull()
    expect(fixture.errors).toEqual([])
  })

  it('drops a canvas detached while adapter measurement is pending', async () => {
    const fixture = await mountCanvasFixture()
    const pending = canvasResult(fixture.left.createSelectorQuery())
    // exec schedules adapter measurement first; its geometry callback is async.
    await Promise.resolve()
    fixture.left.setData({ visible: false })
    fixture.left.setData({ visible: true })
    expect(await pending).toBeNull()
    const current = await canvasResult(fixture.left.createSelectorQuery())
    expect(current?.node).toBeInstanceOf(HTMLCanvasElement)
    expect(current?.node).not.toBe(fixture.controls[0])
    expect(fixture.errors).toEqual([])
  })

  it('keeps Canvas2D bitmap sizing caller-owned while preserving legacy and ordinary controls', async () => {
    const fixture = await mountCanvasFixture()
    const result = await canvasResult(fixture.left.createSelectorQuery())
    const canvas = result!.node!
    canvas.width = 640
    canvas.height = 360
    fixture.left.setData({ label: 'Updated drawing' })
    expect(canvas.width).toBe(640)
    expect(canvas.height).toBe(360)
    expect(canvas.getAttribute('aria-label')).toBe('Updated drawing')
    expect(fixture.controls[1]!.width).toBe(300)
    const legacy = await new Promise<PreviewSelectorResult | null>((resolve) => {
      fixture.left.createSelectorQuery().select('#legacy').fields({ node: true, size: true }, resolve).exec()
    })
    expect(legacy?.node).toBeNull()
    expect(legacy).toMatchObject({ width: 0, height: 0 })
    const input = fixture.mount.querySelector('input')!
    input.value = 'updated'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    expect(fixture.changed).toHaveBeenCalledOnce()
    expect(fixture.changed.mock.calls[0]![0]).toMatchObject({ detail: { value: 'updated' } })
    expect(fixture.mount.querySelectorAll('button')).toHaveLength(2)
    expect(fixture.errors).toEqual([])
  })
})

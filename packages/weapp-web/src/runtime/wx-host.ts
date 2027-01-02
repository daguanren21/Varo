import { createPreviewFilePicker } from './file-picker.ts'
import { createPreviewCanvasContext } from './native-elements.ts'
import { PreviewSelectorQuery } from './selector-query.ts'

export interface WxHostOptions {
  pagePath: string
  query?: Record<string, string>
  getPage: () => Record<string, unknown> | undefined
  enqueue: (callback: () => void) => void
  apis?: Record<string, unknown>
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : undefined
}

function callback(options: Record<string, unknown> | undefined, name: string, value: unknown) {
  const handler = options?.[name]
  if (typeof handler === 'function') { Reflect.apply(handler, undefined, [value]) }
}

function networkType(isConnected: boolean) {
  return isConnected ? 'unknown' : 'none'
}

export function createWxHost({ pagePath, query = {}, getPage, enqueue, apis }: WxHostOptions) {
  const filePicker = createPreviewFilePicker()
  let disposed = false
  const launchOptions = () => ({ path: pagePath, query })
  const windowInfo = () => ({
    pixelRatio: window.devicePixelRatio,
    screenWidth: window.innerWidth,
    screenHeight: window.innerHeight,
    windowWidth: window.innerWidth,
    windowHeight: window.innerHeight,
    screenTop: 0,
    statusBarHeight: 0,
    safeArea: { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight, width: window.innerWidth, height: window.innerHeight },
  })
  const appearance = window.matchMedia?.('(prefers-color-scheme: dark)')
  const scheme = () => {
    if (typeof appearance?.matches !== 'boolean') { return undefined }
    return appearance.matches ? 'dark' : 'light'
  }
  const systemInfo = () => ({
    ...windowInfo(),
    platform: 'web',
    model: 'Varo Web Preview',
    language: navigator.language,
    theme: scheme(),
  })
  const listeners = (events: string[], payload: (event: Event) => unknown, target: EventTarget = window) => {
    const set = new Set<(value: unknown) => void>()
    const emit = (event: Event) => {
      const value = payload(event)
      // Callbacks may remove or re-register themselves during this notification.
      for (const listener of [...set]) {
        if (set.has(listener)) { listener(value) }
      }
    }
    return {
      add(value: unknown) {
        if (disposed) { return }
        if (typeof value !== 'function') { throw new TypeError('小程序事件监听器必须是函数') }
        if (!set.size) {
          for (const event of events) { target.addEventListener(event, emit) }
        }
        set.add(value as (value: unknown) => void)
      },
      remove(value?: unknown) {
        if (!set.size) { return }
        if (value === undefined) { set.clear() }
        else if (typeof value === 'function') { set.delete(value as (value: unknown) => void) }
        if (!set.size) {
          for (const event of events) { target.removeEventListener(event, emit) }
        }
      },
    }
  }
  const resize = listeners(['resize'], () => ({ size: { windowWidth: window.innerWidth, windowHeight: window.innerHeight } }))
  const theme = typeof appearance?.addEventListener === 'function' && typeof appearance.removeEventListener === 'function'
    ? listeners(['change'], () => ({ theme: scheme() }), appearance)
    : undefined
  const network = listeners(['online', 'offline'], (event) => {
    const isConnected = event.type === 'online'
    return { networkType: networkType(isConnected), isConnected }
  })
  let cancelScroll: (() => void) | undefined
  const pageScrollTo = (value: unknown) => {
    if (disposed) { return }
    const options = asRecord(value)
    const notify = (failure?: string) => {
      const ok = failure === undefined
      const result = { errMsg: ok ? 'pageScrollTo:ok' : `pageScrollTo:fail ${failure}` }
      enqueue(() => {
        if (disposed) { return }
        try { callback(options, ok ? 'success' : 'fail', result) }
        finally { if (!disposed) { callback(options, 'complete', result) } }
      })
    }
    const scrollTop = options?.scrollTop
    const duration = options?.duration === undefined ? 300 : options.duration
    if (options?.selector !== undefined) { return notify('selector unsupported in Web Preview') }
    if (typeof scrollTop !== 'number' || !Number.isFinite(scrollTop)) { return notify('scrollTop must be a finite number') }
    if (typeof duration !== 'number' || !Number.isFinite(duration) || duration < 0) { return notify('duration must be a non-negative finite number') }

    const from = window.scrollY
    const reducedMotion = duration > 0 ? window.matchMedia?.('(prefers-reduced-motion: reduce)') : undefined
    const start = window.performance.now()
    let frame: number | undefined
    const cancel = () => {
      if (frame !== undefined) { window.cancelAnimationFrame(frame) }
      if (!disposed) { notify('cancel') }
    }
    const advance = (now: number) => {
      if (cancelScroll !== cancel) { return }
      const elapsed = now - start
      const done = elapsed >= duration || from === scrollTop || reducedMotion?.matches
      let failure: string | undefined
      try {
        if (done || elapsed > 0) {
          const top = done ? scrollTop : scrollTop + (from - scrollTop) * (1 - elapsed / duration) ** 3
          window.scrollTo({ top, behavior: 'instant' })
        }
        if (!done && cancelScroll === cancel) {
          frame = window.requestAnimationFrame(advance)
          return
        }
      }
      catch (error) {
        failure = error instanceof Error ? error.message : String(error)
      }
      if (cancelScroll === cancel) {
        cancelScroll = undefined
        notify(failure)
      }
    }
    const previous = cancelScroll
    cancelScroll = cancel
    previous?.()
    advance(start)
  }
  const supported: Record<string, unknown> = {
    chooseMessageFile: filePicker.chooseMessageFile,
    pageScrollTo,
    getWindowInfo: windowInfo,
    getSystemInfoSync: systemInfo,
    getDeviceInfo: () => ({ platform: 'web', model: 'Varo Web Preview', system: navigator.userAgent }),
    getAppBaseInfo: () => ({ language: navigator.language, theme: scheme(), version: 'Web Preview' }),
    ...(theme && { onThemeChange: theme.add, offThemeChange: theme.remove }),
    getLaunchOptionsSync: launchOptions,
    getEnterOptionsSync: launchOptions,
    getCurrentPages: () => {
      const page = getPage()
      return page ? [page] : []
    },
    nextTick: (handler: unknown) => {
      if (typeof handler !== 'function') { throw new TypeError('wx.nextTick 需要回调函数') }
      enqueue(() => Reflect.apply(handler, undefined, []))
    },
    getSystemInfo: (value: unknown) => {
      const options = asRecord(value)
      enqueue(() => {
        const result = { ...systemInfo(), errMsg: 'getSystemInfo:ok' }
        callback(options, 'success', result)
        callback(options, 'complete', result)
      })
    },
    getNetworkType: (value: unknown) => {
      if (disposed) { return }
      const options = asRecord(value)
      enqueue(() => {
        if (disposed) { return }
        const result = { networkType: networkType(navigator.onLine), errMsg: 'getNetworkType:ok' }
        try { callback(options, 'success', result) }
        finally { if (!disposed) { callback(options, 'complete', result) } }
      })
    },
    onNetworkStatusChange: network.add,
    offNetworkStatusChange: network.remove,
    createCanvasContext: (canvasId: unknown, owner?: unknown) => {
      if (typeof canvasId !== 'string' || !canvasId) { throw new TypeError('wx.createCanvasContext 需要 canvasId') }
      return createPreviewCanvasContext(canvasId, owner)
    },
    createSelectorQuery: () => new PreviewSelectorQuery(getPage(), enqueue),
    onWindowResize: resize.add,
    offWindowResize: resize.remove,
  }
  const unavailable = (name: string) => (value?: unknown) => {
    const error = new Error(`Web 兼容预览不支持 wx.${name}，请在微信环境中使用此能力。`)
    const options = asRecord(value)
    const failure = { errMsg: `${name}:fail unsupported in Web Preview` }
    if (typeof options?.fail === 'function' || typeof options?.complete === 'function') {
      enqueue(() => {
        callback(options, 'fail', failure)
        callback(options, 'complete', failure)
      })
      return
    }
    throw error
  }
  Object.assign(supported, apis)
  for (const name of ['login', 'requestPayment', 'getUserProfile', 'getUserInfo', 'getPhoneNumber', 'scanCode', 'chooseImage', 'chooseMedia', 'request', 'uploadFile', 'downloadFile']) {
    if (!Object.hasOwn(supported, name)) { supported[name] = unavailable(name) }
  }
  supported.canIUse = (name: unknown) => typeof name === 'string' && Object.hasOwn(supported, name)

  return {
    wx: supported,
    ownsImageUrl: filePicker.ownsImageUrl,
    dispose() {
      disposed = true
      cancelScroll?.()
      cancelScroll = undefined
      resize.remove()
      network.remove()
      theme?.remove()
      filePicker.dispose()
    },
  }
}

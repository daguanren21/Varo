import type { Root } from 'glass-easel-miniprogram-adapter'
import type { NativeArtifactBundle } from './artifacts.ts'
import type { WeappWebHarness } from './harness.ts'
import type { NativeHost } from './native-host.ts'
import type { WeappWebRuntimeSession } from './session.ts'
import * as glassEasel from 'glass-easel'
import { MiniProgramEnv } from 'glass-easel-miniprogram-adapter'
import { PreviewBackend } from './backend.ts'
import { resolveWeappWebHarness } from './harness.ts'
import { createNativeHost } from './native-host.ts'
import { tencentMapDemoKey } from './tencent-map.ts'
import './native-elements.css'

export interface MountWeappWebPreviewOptions {
  mount: HTMLElement
  artifacts: NativeArtifactBundle
  session: WeappWebRuntimeSession
  harness?: Partial<WeappWebHarness>
}

function assetUrl(artifacts: NativeArtifactBundle, path: string, host: NativeHost | undefined): string {
  if (/^https?:\/\//i.test(path)) {
    const url = new URL(path)
    if (url.username || url.password) { throw new Error('预览图片地址不能包含凭据') }
    return url.href
  }
  if (/^data:image\/(?:png|jpeg|gif|webp|svg\+xml)[;,]/i.test(path)) { return path }
  let url = path
  if (!path.startsWith('blob:')) {
    if (/^[a-z][a-z\d+.-]*:/i.test(path) || path.startsWith('//')) {
      throw new Error(`不支持的预览资源地址：${path}`)
    }
    const key = Object.hasOwn(artifacts.assets, path) ? path : path.replace(/^\.\//, '').replace(/^\//, '')
    if (key.split('/').includes('..')) { throw new Error('预览资源不能越过小程序产物根目录') }
    const asset = artifacts.assets[key]
    if (!asset) { throw new Error(`小程序预览缺少资源：${key}`) }
    url = new URL(asset, window.location.href).href
  }
  // Check the final URL: even a relative asset name can resolve to a different preview's blob.
  if (url.startsWith('blob:') && !host?.ownsImageUrl?.(url)) {
    throw new Error(`不支持的预览资源地址：${path}`)
  }
  return url
}

export async function mountWeappWebPreview(options: MountWeappWebPreviewOptions): Promise<() => void> {
  const { mount, artifacts, session } = options
  session.signal.throwIfAborted()
  const harness = resolveWeappWebHarness(options.harness)
  const query = session.query ?? {}
  const reachBottomDistance = artifacts.components[session.pagePath]?.config.onReachBottomDistance ?? 50
  let lastScrollTop = 0
  let reachedBottom = false
  let root: Root | undefined
  let nativeHost: NativeHost | undefined
  let pageState: 'created' | 'loading' | 'shown' | 'hidden' = 'created'
  let closed = false
  const backend = new PreviewBackend()
  backend.onEvent(glassEasel.Event.triggerBackendEvent)
  const errorListener: Parameters<typeof glassEasel.addGlobalErrorListener>[0] = error => session.fail(error)
  const setVisibility = (visible: boolean) => {
    if (closed || !root) { return }
    const next = visible ? 'shown' : 'hidden'
    if (pageState === next) { return }
    // App registration precedes page load. Their initial visibility can differ.
    const startsHidden = pageState === 'loading' && !visible
    pageState = next
    if (visible && typeof Reflect.get(root.get(), 'onReachBottom') === 'function') { lastScrollTop = window.scrollY }
    nativeHost?.emitAppVisibility(visible)
    if (startsHidden || closed || pageState !== next) { return }
    nativeHost?.emitPageLifetime(visible ? 'onShow' : 'onHide')
    if (closed || pageState !== next) { return }
    root.getComponent().triggerPageLifetime(visible ? 'show' : 'hide', [])
  }
  const onVisibility = () => {
    try { setVisibility(document.visibilityState !== 'hidden') }
    catch (error) {
      close()
      session.fail(error)
    }
  }
  const onResize = () => {
    if (closed || !root) { return }
    root.getComponent().triggerPageLifetime('resize', [{ size: { windowWidth: window.innerWidth, windowHeight: window.innerHeight } }])
  }
  const entersBottom = (scrollTop: number) => {
    const previous = lastScrollTop
    lastScrollTop = scrollTop
    const maxScrollTop = document.documentElement.scrollHeight - window.innerHeight
    const threshold = maxScrollTop - reachBottomDistance
    if (maxScrollTop <= 0 || scrollTop < threshold) {
      reachedBottom = false
      return false
    }
    // Appending rows can move the previous position outside the new threshold between events.
    if (scrollTop <= previous || (reachedBottom && previous >= threshold)) { return false }
    reachedBottom = true
    return true
  }
  const reportRejection = (result: unknown) => {
    if (result && typeof result === 'object' && 'then' in result) {
      void Promise.resolve(result).catch(error => session.fail(error))
    }
  }
  const onScroll = () => {
    if (closed || !root || pageState !== 'shown') { return }
    const page = root.get()
    const onPageScroll: unknown = Reflect.get(page, 'onPageScroll')
    const onReachBottom: unknown = Reflect.get(page, 'onReachBottom')
    if (typeof onPageScroll !== 'function' && typeof onReachBottom !== 'function') { return }
    const scrollTop = window.scrollY
    const entering = typeof onReachBottom === 'function' && entersBottom(scrollTop)
    try {
      if (typeof onPageScroll === 'function') { reportRejection(Reflect.apply(onPageScroll, page, [{ scrollTop }])) }
      if (entering && !closed && pageState === 'shown') { reportRejection(Reflect.apply(onReachBottom, page, [])) }
    }
    catch (error) { session.fail(error) }
  }
  const close = () => {
    if (closed) { return }
    closed = true
    session.signal.removeEventListener('abort', close)
    document.removeEventListener('visibilitychange', onVisibility)
    window.removeEventListener('resize', onResize)
    window.removeEventListener('scroll', onScroll)
    // A throwing user hook must not skip unload, child detachment or host disposal.
    let failures: unknown[] | undefined
    const cleanup = (action: () => void) => {
      try { action() }
      catch (error) { (failures ??= []).push(error) }
    }
    if (pageState === 'shown') {
      cleanup(() => nativeHost?.emitPageLifetime('onHide'))
      cleanup(() => root?.getComponent().triggerPageLifetime('hide', []))
    }
    cleanup(() => nativeHost?.emitAppVisibility(false))
    if (pageState !== 'created') { cleanup(() => nativeHost?.emitPageLifetime('onUnload')) }
    cleanup(() => root?.release())
    cleanup(() => nativeHost?.dispose())
    backend.destroy()
    glassEasel.removeGlobalErrorListener(errorListener)
    mount.replaceChildren()
    failures?.forEach(error => session.fail(error))
  }
  glassEasel.addGlobalErrorListener(errorListener)
  session.signal.addEventListener('abort', close, { once: true })

  try {
    const env = new MiniProgramEnv()
    const nativeComponents = harness.registerNativeElements(env, artifacts.builtinTemplates, {
      mapKey: tencentMapDemoKey,
      resolveAssetUrl: path => assetUrl(artifacts, path, nativeHost),
      reportError: error => session.fail(error),
    })
    const space = env.createCodeSpace('varo-preview', true)
    for (const [tag, definition] of Object.entries(nativeComponents)) {
      space.getComponentSpace().setGlobalUsingComponent(tag, definition)
    }
    const associated = env.associateBackend(backend)
    for (const [path, css] of Object.entries(artifacts.styles)) {
      associated.registerStyleSheetContent(path, css)
      space.addStyleSheet(path, path, path === 'app' ? undefined : artifacts.components[path]?.styleScope)
    }
    for (const [path, component] of Object.entries(artifacts.components)) {
      space.addComponentStaticConfig(path, component.config)
      space.addCompiledTemplate(path, component.template)
      if (!Object.hasOwn(artifacts.styles, path)) { space.addStyleSheet(path, undefined, component.styleScope) }
    }
    nativeHost = createNativeHost(artifacts, space, session.pagePath, error => session.fail(error), harness, query)
    nativeHost.register()
    if (closed) { throw new Error('小程序预览初始化已中断') }
    const pageQuery = Object.entries(query).map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`).join('&')
    const pageUrl = pageQuery ? `${session.pagePath}?${pageQuery}` : session.pagePath
    const createdRoot = associated.createRoot('wx-page', space, pageUrl)
    if (closed) {
      createdRoot.release()
      throw new Error('小程序预览初始化已中断')
    }
    root = createdRoot
    if (!nativeHost.getPage()) { nativeHost.setPage(root.get()) }
    const placeholder = document.createElement('span')
    mount.append(placeholder)
    const parentElement = mount as unknown as glassEasel.GeneralBackendElement
    const placeholderElement = placeholder as unknown as glassEasel.GeneralBackendElement
    root.attach(parentElement, placeholderElement)
    if (closed) { throw new Error('小程序预览初始化已中断') }
    pageState = 'loading'
    nativeHost.emitPageLifetime('onLoad')
    if (closed) { throw new Error('小程序预览初始化已中断') }
    setVisibility(document.visibilityState !== 'hidden')
    if (closed) { throw new Error('小程序预览初始化已中断') }
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('resize', onResize)
    window.addEventListener('scroll', onScroll, { passive: true })
    await new Promise<void>((resolve, reject) => backend.render(error => error ? reject(error) : resolve()))
    await nativeHost.whenReady()
    if (!closed) { nativeHost.emitPageLifetime('onReady') }
    if (!closed) { session.ready(artifacts.digest) }
    return close
  }
  catch (error) {
    close()
    throw error
  }
}

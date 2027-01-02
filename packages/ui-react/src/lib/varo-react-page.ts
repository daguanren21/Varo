// Generated from registry/utils/react-page/varo-react-page.ts; edit the Registry source.
import type { MiniProgramEventLike, MiniProgramPageAdapter, ReactMiniProgramRoot } from '@weapp-vite/react'
import type { FunctionComponent, ReactElement } from 'react'
import { createReactMiniProgramRoot } from '@weapp-vite/react'
import { createContext, createElement, Suspense, useCallback, useContext, useEffectEvent, useLayoutEffect, useSyncExternalStore } from 'react'

export interface ReactPageState {
  readonly query: Readonly<Record<string, string | undefined>>
  readonly visible: boolean
  readonly ready: boolean
}

export interface ReactPageOptions {
  pageScroll?: boolean
  reachBottom?: boolean
  pullDownRefresh?: boolean
}

export interface ReactPageDefinition {
  onLoad: (this: MiniProgramPageAdapter, query?: ReactPageState['query']) => void
  onShow: (this: MiniProgramPageAdapter) => void
  onReady: (this: MiniProgramPageAdapter) => void
  onHide: (this: MiniProgramPageAdapter) => void
  onUnload: (this: MiniProgramPageAdapter) => void
  onPageScroll?: (this: MiniProgramPageAdapter, event: { scrollTop: number }) => void
  onReachBottom?: (this: MiniProgramPageAdapter) => void | Promise<void>
  onPullDownRefresh?: (this: MiniProgramPageAdapter) => void | Promise<void>
  __weapp_vite_react_event: (this: MiniProgramPageAdapter, event: MiniProgramEventLike) => void
}

type EnabledPageEvents<Options extends ReactPageOptions> = {
  [K in keyof ReactPageOptions as Options[K] extends true ? `on${Capitalize<K>}` : never]-?:
  NonNullable<ReactPageDefinition[`on${Capitalize<K>}`]>
}

type PageActionHandler = () => void | Promise<void>

interface PageAction {
  handler?: PageActionHandler
  finish?: () => void
}

interface PageScroll {
  top: number
  subscribe: (listener: () => void) => () => void
  update: (top: number) => void
}

function createPageScroll(): PageScroll {
  const listeners = new Set<() => void>()
  const scroll: PageScroll = {
    top: 0,
    subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    update(top) {
      if (!Number.isFinite(top) || top === scroll.top) { return }
      scroll.top = top
      for (const notify of listeners) { notify() }
    },
  }
  return scroll
}

export interface ReactPageWindow {
  readonly windowWidth: number
  readonly windowHeight: number
  readonly screenWidth: number
  readonly screenHeight: number
  readonly pixelRatio: number
  /** Screen coordinates from WeChat, not padding relative to the page. */
  readonly safeArea: Readonly<{ left: number, top: number, right: number, bottom: number }> | null
}

interface PageStore<T> {
  subscribe: (listener: () => void) => () => void
  getSnapshot: () => T | null
  setVisible: (visible: boolean) => void
}

function readWindow(host: typeof wx, previous: ReactPageWindow | null): ReactPageWindow | null {
  let info: WechatMiniprogram.WindowInfo
  try { info = host.getWindowInfo() }
  catch { return null }
  const { windowWidth, windowHeight, screenWidth, screenHeight, pixelRatio, safeArea } = info
  const area = previous?.safeArea
  if (previous && previous.windowWidth === windowWidth && previous.windowHeight === windowHeight
    && previous.screenWidth === screenWidth && previous.screenHeight === screenHeight && previous.pixelRatio === pixelRatio
    && area?.left === safeArea?.left && area?.right === safeArea?.right
    && area?.top === safeArea?.top && area?.bottom === safeArea?.bottom) { return previous }
  return Object.freeze({
    windowWidth,
    windowHeight,
    screenWidth,
    screenHeight,
    pixelRatio,
    safeArea: safeArea ? Object.freeze({ left: safeArea.left, top: safeArea.top, right: safeArea.right, bottom: safeArea.bottom }) : null,
  })
}

function watchWindow(host: typeof wx, refresh: () => void) {
  if (typeof host.getWindowInfo !== 'function') { return }
  refresh()
  if (typeof host.onWindowResize !== 'function' || typeof host.offWindowResize !== 'function') { return }
  try { host.onWindowResize(refresh) }
  catch (error) { console.error('[Varo] wx.onWindowResize failed', error) }
  return () => host.offWindowResize(refresh)
}

export type ColorScheme = 'light' | 'dark'
export type ColorSchemePreference = ColorScheme | 'system'

function watchScheme(host: typeof wx, receive: (scheme: ColorScheme) => void) {
  function change({ theme }: { theme?: ColorScheme }) {
    if (theme === 'light' || theme === 'dark') { receive(theme) }
  }
  if (typeof host.getAppBaseInfo === 'function') {
    try { change(host.getAppBaseInfo()) }
    catch { /* An event can still provide the first theme. */ }
  }
  if (typeof host.onThemeChange !== 'function' || typeof host.offThemeChange !== 'function') { return }
  try { host.onThemeChange(change) }
  catch (error) { console.error('[Varo] wx.onThemeChange failed', error) }
  return () => host.offThemeChange(change)
}

type KeyboardHeightReport = WechatMiniprogram.OnKeyboardHeightChangeListenerResult

function watchKeyboard(host: typeof wx, change: (event: KeyboardHeightReport) => void) {
  if (typeof host.onKeyboardHeightChange !== 'function' || typeof host.offKeyboardHeightChange !== 'function') { return }
  try { host.onKeyboardHeightChange(change) }
  catch (error) { console.error('[Varo] wx.onKeyboardHeightChange failed', error) }
  return () => host.offKeyboardHeightChange(change)
}

function readKeyboard(_host: typeof wx, previous: number | null, { height }: KeyboardHeightReport) {
  return Number.isFinite(height) && height >= 0 ? height : previous
}

export interface ReactNetworkStatus {
  readonly networkType: 'wifi' | '2g' | '3g' | '4g' | '5g' | 'unknown' | 'none'
  /** A query can report an unknown transport without an explicit connectivity flag. */
  readonly isConnected: boolean | null
  /** Stable across transport changes, replaced on every reconnection in this subscription. */
  readonly lastRecovery: Readonly<{ count: number }> | null
}

interface NetworkReport {
  networkType: ReactNetworkStatus['networkType']
  isConnected?: boolean
}

function watchNetwork(host: typeof wx, receive: (report: NetworkReport | null) => void) {
  let awaitingInitial = true
  function initial(report: NetworkReport | null) {
    if (!awaitingInitial) { return }
    awaitingInitial = false
    receive(report)
  }
  // WeChat's removal type accepts GeneralCallbackResult but requires the same listener.
  function change(report: NetworkReport | WechatMiniprogram.GeneralCallbackResult) {
    if (!('networkType' in report)) { return }
    awaitingInitial = false
    receive(report)
  }

  // Register first. A live change between query and response supersedes that response.
  const live = typeof host.onNetworkStatusChange === 'function' && typeof host.offNetworkStatusChange === 'function'
  if (live) {
    try { host.onNetworkStatusChange(change) }
    catch (error) { console.error('[Varo] wx.onNetworkStatusChange failed', error) }
  }
  if (awaitingInitial && typeof host.getNetworkType === 'function') {
    try { host.getNetworkType({ success: initial, fail: () => initial(null) }) }
    catch { initial(null) }
  }
  return live ? () => host.offNetworkStatusChange(change) : undefined
}

function readNetwork(_host: typeof wx, previous: ReactNetworkStatus | null, report: NetworkReport | null): ReactNetworkStatus | null {
  if (!report) { return null }
  const { networkType } = report
  const isConnected = report.isConnected ?? (networkType === 'unknown' ? null : networkType !== 'none')
  if (previous?.networkType === networkType && previous.isConnected === isConnected) { return previous }
  // A whole outage can be batched into one render. Different subscriptions
  // can also reach the same count, so preserve the identity of each recovery.
  const prior = previous?.lastRecovery ?? null
  const lastRecovery = previous?.isConnected === false && isConnected === true
    ? Object.freeze({ count: (prior?.count ?? 0) + 1 })
    : prior
  return Object.freeze({ networkType, isConnected, lastRecovery })
}

function createPageStore<T, Event>(
  visible: boolean,
  watch: (host: typeof wx, receive: (event: Event) => void) => (() => void) | undefined,
  read: (host: typeof wx, previous: T | null, event: Event) => T | null,
): PageStore<T> {
  let snapshot: T | null = null
  let detach: (() => void) | undefined
  let generation = 0
  const listeners = new Set<() => void>()

  function publish(next: T | null) {
    if (snapshot === next) { return }
    snapshot = next
    for (const notify of listeners) { notify() }
  }

  function start() {
    if (typeof wx === 'undefined') { return }
    const host = wx
    const current = generation
    detach = watch(host, (event) => {
      if (current === generation) { publish(read(host, snapshot, event)) }
    })
  }

  function stop() {
    // Queued events from an earlier subscription can arrive after hide → show.
    generation++
    const remove = detach
    detach = undefined
    try { remove?.() }
    catch (error) { console.error('[Varo] Failed to remove page listener', error) }
    finally { publish(null) }
  }

  return {
    subscribe(listener) {
      listeners.add(listener)
      if (visible && listeners.size === 1) { start() }
      return () => {
        listeners.delete(listener)
        if (!listeners.size) { stop() }
      }
    },
    getSnapshot: () => snapshot,
    setVisible(value) {
      if (visible === value) { return }
      visible = value
      if (!visible) { stop() }
      else if (listeners.size) { start() }
    },
  }
}

interface MountedPage {
  readonly root: ReactMiniProgramRoot
  readonly view: ReactElement
  readonly scroll: PageScroll | undefined
  readonly reachBottom?: PageAction
  readonly pullDownRefresh?: PageAction
  stopRefreshOnShow?: boolean
  window?: PageStore<ReactPageWindow>
  keyboard?: PageStore<number>
  network?: PageStore<ReactNetworkStatus>
  scheme?: PageStore<ColorScheme>
  state: ReactPageState
  committed: boolean
  updating: boolean
  failure?: { error: unknown }
}

function setStoreVisibility(page: MountedPage, visible: boolean) {
  page.keyboard?.setVisible(visible)
  page.window?.setVisible(visible)
  page.network?.setVisible(visible)
  page.scheme?.setVisible(visible)
}

const PageContext = createContext<ReactPageState | null>(null)
const InstanceContext = createContext<MountedPage | null>(null)

export function useReactPage(): ReactPageState {
  const state = useContext(PageContext)
  if (!state) { throw new Error('useReactPage must be used inside a createReactPage view') }
  return state
}

function usePageAction(name: 'reachBottom' | 'pullDownRefresh', handler: PageActionHandler) {
  const action = useContext(InstanceContext)?.[name]
  if (!action) { throw new Error(`Page action requires createReactPage(View, { ${name}: true })`) }
  const run = useEffectEvent(handler)
  useLayoutEffect(() => {
    if (action.handler) { throw new Error(`Duplicate ${name} handler on one React page`) }
    action.handler = run
    return () => {
      action.handler = undefined
      action.finish?.()
    }
  }, [action, name])
}

export function useReachBottom(handler: PageActionHandler): void {
  usePageAction('reachBottom', handler)
}

export function usePullDownRefresh(handler: PageActionHandler): void {
  usePageAction('pullDownRefresh', handler)
}

// Cleanup can also run on owner removal or onShow, outside the action promise.
// Report host failures separately: never replace the handler error or stop a later pull.
async function stopPageRefresh() {
  try { await wx.stopPullDownRefresh() }
  catch (error) { console.error('[Varo] wx.stopPullDownRefresh failed', error) }
}

async function runPageAction(page: MountedPage, action: PageAction) {
  if (action.finish) { return }
  const finish = () => {
    if (action.finish !== finish) { return }
    action.finish = undefined
    if (action !== page.pullDownRefresh) { return }
    // stopPullDownRefresh acts on the current page, not the page that started it.
    if (page.state.visible) { void stopPageRefresh() }
    else { page.stopRefreshOnShow = true }
  }
  action.finish = finish
  try {
    const pending = action.handler?.()
    if (pending) { await pending }
  }
  finally { finish() }
}

/** Share a live WeChat window snapshot only while this page is shown. */
export function usePageWindow(): ReactPageWindow | null {
  const page = useContext(InstanceContext)
  if (!page) { throw new Error('usePageWindow must be used inside a createReactPage view') }
  const subscribe = useCallback((listener: () => void) => {
    // Only allocate a store for pages that actually mount a window consumer.
    page.window ??= createPageStore<ReactPageWindow, void>(page.state.visible, watchWindow, readWindow)
    return page.window.subscribe(listener)
  }, [page])
  return useSyncExternalStore(subscribe, () => page.window?.getSnapshot() ?? null)
}

/** Null means no report for this visible page yet. A reported zero means closed. */
export function useKeyboardHeight(): number | null {
  const page = useContext(InstanceContext)
  if (!page) { throw new Error('useKeyboardHeight must be used inside a createReactPage view') }
  const subscribe = useCallback((listener: () => void) => {
    page.keyboard ??= createPageStore<number, KeyboardHeightReport>(page.state.visible, watchKeyboard, readKeyboard)
    return page.keyboard.subscribe(listener)
  }, [page])
  return useSyncExternalStore(subscribe, () => page.keyboard?.getSnapshot() ?? null)
}

/** Fixed preferences need no device subscription. A missing system report is not a light-mode preference. */
export function useColorScheme(preference: ColorSchemePreference = 'system'): ColorScheme | null {
  const page = useContext(InstanceContext)
  if (!page) { throw new Error('useColorScheme must be used inside a createReactPage view') }
  const subscribe = useCallback((listener: () => void) => {
    if (preference !== 'system') { return () => {} }
    page.scheme ??= createPageStore<ColorScheme, ColorScheme>(page.state.visible, watchScheme, (_host, _previous, scheme) => scheme)
    return page.scheme.subscribe(listener)
  }, [page, preference])
  return useSyncExternalStore(subscribe, () => preference === 'system' ? page.scheme?.getSnapshot() ?? null : preference)
}

/** Device connectivity only: no requests, service probes or automatic retries. */
export function useNetworkStatus(): ReactNetworkStatus | null {
  const page = useContext(InstanceContext)
  if (!page) { throw new Error('useNetworkStatus must be used inside a createReactPage view') }
  const subscribe = useCallback((listener: () => void) => {
    page.network ??= createPageStore(page.state.visible, watchNetwork, readNetwork)
    return page.network.subscribe(listener)
  }, [page])
  return useSyncExternalStore(subscribe, () => page.network?.getSnapshot() ?? null)
}

/** Observe a threshold, not every pixel. Page lifecycle subscribers stay independent. */
export function usePageScrollThreshold(threshold: number): boolean {
  const scroll = useContext(InstanceContext)?.scroll
  if (!scroll) { throw new Error('usePageScrollThreshold requires createReactPage(View, { pageScroll: true })') }
  if (!Number.isFinite(threshold) || threshold < 0) { throw new RangeError('Page scroll threshold must be a non-negative finite number') }
  const { visible } = useReactPage()
  return useSyncExternalStore(scroll.subscribe, () => visible && scroll.top > 0 && scroll.top >= threshold)
}

// React reports uncaught view errors asynchronously. A committed boundary
// distinguishes a valid empty or suspended view from a failed tree.
function PageTree({ page, state }: { page: MountedPage, state: ReactPageState }) {
  useLayoutEffect(() => {
    page.committed = true
    return () => { page.committed = false }
  }, [page])
  return createElement(PageContext, { value: state }, createElement(InstanceContext, { value: page }, page.view))
}

/** Pass the returned options to WeChat Page() in a dynamic React entry. */
export function createReactPage<const Options extends ReactPageOptions>(
  View: FunctionComponent, options: Options,
): ReactPageDefinition & EnabledPageEvents<Options>
export function createReactPage(View: FunctionComponent, options?: ReactPageOptions): ReactPageDefinition
export function createReactPage(View: FunctionComponent, { pageScroll, reachBottom, pullDownRefresh }: ReactPageOptions = {}): ReactPageDefinition {
  // The same route may be pushed more than once. Never share a root or its SID
  // lookup between instances, or put React internals in serializable Page data.
  const pages = new WeakMap<MiniProgramPageAdapter, MountedPage | null>()

  function unload(host: MiniProgramPageAdapter) {
    const page = pages.get(host)
    if (!page) { return }
    // WeChat loads a given receiver once. New roots start reusing SIDs at r1,
    // so a retired receiver must never accept a second generation of events.
    pages.set(host, null)
    if (page.pullDownRefresh) { page.pullDownRefresh.finish = undefined }
    try { setStoreVisibility(page, false) }
    finally { page.root.unmount() }
  }

  function deliver(host: MiniProgramPageAdapter, page: MountedPage, event?: MiniProgramEventLike) {
    if (page.failure) { return }
    page.updating = true
    try {
      if (event) { page.root.dispatchEvent(event) }
      else { page.root.render(createElement(PageTree, { page, state: page.state })) }
    }
    catch (error) {
      checkDelivery(host, page, { error })
      throw error
    }
    finally {
      page.updating = false
    }
    checkDelivery(host, page)
  }

  function checkDelivery(host: MiniProgramPageAdapter, page: MountedPage, prior?: { error: unknown }) {
    if (page.committed && !page.failure) { return }
    if (pages.get(host) === page) { unload(host) }
    if (!page.failure) { return }
    if (prior) { throw new AggregateError([prior.error, page.failure.error], 'React event and page update failed') }
    throw page.failure.error
  }

  function update(host: MiniProgramPageAdapter, key: 'visible' | 'ready', value: boolean) {
    const page = pages.get(host)
    if (!page?.committed || page.state[key] === value) { return }
    page.state = Object.freeze({ ...page.state, [key]: value })
    if (key === 'visible') {
      setStoreVisibility(page, value)
      if (value && page.stopRefreshOnShow) {
        page.stopRefreshOnShow = false
        void stopPageRefresh()
      }
    }
    deliver(host, page)
  }

  const definition: ReactPageDefinition = {
    onLoad(query) {
      if (pages.has(this)) { throw new Error('React page is already mounted or retired; onLoad runs once per instance') }
      const page: MountedPage = {
        root: createReactMiniProgramRoot({
          setData: (payload, callback) => {
            if (pages.get(this) !== page || page.failure) { return }
            // setData runs inside React's commit. Throwing through that callback
            // corrupts the shared reconciler. Report after commit, including for
            // updates scheduled by an effect rather than a page/event callback.
            try { this.setData(payload, callback) }
            catch (error) {
              page.failure = { error }
              if (!page.updating) { setTimeout(() => checkDelivery(this, page), 0) }
            }
          },
        }),
        view: createElement(Suspense, { fallback: null }, createElement(View)),
        scroll: pageScroll ? createPageScroll() : undefined,
        reachBottom: reachBottom ? {} : undefined,
        pullDownRefresh: pullDownRefresh ? {} : undefined,
        committed: false,
        updating: false,
        state: Object.freeze({
          query: Object.freeze(Object.assign(Object.create(null), query)),
          visible: false,
          ready: false,
        }),
      }
      pages.set(this, page)
      try { deliver(this, page) }
      catch (error) {
        unload(this)
        throw error
      }
    },
    onShow() { update(this, 'visible', true) },
    onReady() { update(this, 'ready', true) },
    onHide() { update(this, 'visible', false) },
    onUnload() { unload(this) },
    __weapp_vite_react_event(event) {
      const page = pages.get(this)
      if (page?.committed) { deliver(this, page, event) }
    },
  }
  // WeChat sends high-frequency scroll events only when the page declares this method.
  if (pageScroll) {
    definition.onPageScroll = function ({ scrollTop }) {
      const page = pages.get(this)
      if (page?.committed && page.state.visible) { page.scroll?.update(scrollTop) }
    }
  }
  if (reachBottom) {
    definition.onReachBottom = function () {
      const page = pages.get(this)
      if (page?.committed && page.state.visible && page.reachBottom?.handler) {
        return runPageAction(page, page.reachBottom)
      }
    }
  }
  if (pullDownRefresh) {
    definition.onPullDownRefresh = function () {
      const page = pages.get(this)
      if (page?.committed && page.state.visible && page.pullDownRefresh) {
        return runPageAction(page, page.pullDownRefresh)
      }
    }
  }
  return definition
}

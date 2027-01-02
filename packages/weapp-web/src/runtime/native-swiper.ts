import type { GeneralComponent } from 'glass-easel'

interface SwiperConfig {
  autoplay: boolean
  circular: boolean
  current: number
  duration: number
  indicatorDots: boolean
  interval: number
  vertical: boolean
}

export interface NativeSwiper {
  host: HTMLElement
  update: (config: SwiperConfig) => void
  detach: () => void
}

interface Drag {
  id: number
  pointerTarget?: Element
  x: number
  y: number
  extent: number
  locked: boolean
}

export function attachNativeSwiper(
  component: GeneralComponent,
  host: HTMLElement,
  track: HTMLElement,
  dots: HTMLElement,
  config: SwiperConfig,
): NativeSwiper {
  const events = new AbortController()
  const { signal } = events
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')
  let items: NodeListOf<HTMLElement>
  let requested = config.current
  let current = 0
  let autoplay: number | undefined
  let finish: number | undefined
  let drag: Drag | undefined
  let adjacent: HTMLElement | undefined
  let outgoing: HTMLElement | undefined

  function enabled() {
    return items.length > 1 && !host.hidden && host.getAttribute('aria-disabled') !== 'true'
  }

  function bound(index: number) {
    return Math.max(0, Math.min(index, items.length - 1))
  }

  function neighbor(step: number) {
    return config.circular ? (current + step + items.length) % items.length : bound(current + step)
  }

  function schedule() {
    window.clearTimeout(autoplay)
    if (config.autoplay && enabled() && !drag && neighbor(1) !== current) {
      const delay = finish === undefined || reducedMotion?.matches ? config.interval : Math.max(config.interval, config.duration)
      autoplay = window.setTimeout(() => select(neighbor(1), 1, 'autoplay'), delay)
    }
  }

  function mark(index: number, active: boolean) {
    const item = items[index]!
    item.toggleAttribute('inert', !active)
    item.setAttribute('aria-hidden', String(!active))
    dots.children[index]?.setAttribute('aria-current', String(active))
  }

  function syncHost() {
    if (!host.hasAttribute('role')) { host.setAttribute('role', 'region') }
    host.setAttribute('aria-roledescription', 'carousel')
    if (!host.hasAttribute('aria-label') && !host.hasAttribute('aria-labelledby')) { host.setAttribute('aria-label', '轮播图') }
    if (enabled()) { host.dataset.nativeSwiperAxis = config.vertical ? 'vertical' : 'horizontal' }
    else { delete host.dataset.nativeSwiperAxis }
    if (component.data.tabindex === '' || component.data.tabindex == null) { host.tabIndex = enabled() ? 0 : -1 }
    track.setAttribute('aria-live', config.autoplay ? 'off' : 'polite')
    const count = config.indicatorDots && items.length > 1 ? items.length : 0
    dots.hidden = count === 0
    if (dots.childElementCount !== count) {
      dots.replaceChildren()
      for (let i = 0; i < count; i++) { dots.append(host.ownerDocument.createElement('span')) }
      dots.children[current]?.setAttribute('aria-current', 'true')
    }
    schedule()
  }

  function resetMotion() {
    window.clearTimeout(finish)
    finish = undefined
    if (adjacent) { delete adjacent.dataset.nativeSwiperSide }
    if (outgoing) { delete outgoing.dataset.nativeSwiperSide }
    adjacent = outgoing = undefined
    track.style.transitionDuration = '0ms'
    track.style.transform = ''
  }

  function position(next: number, step: number, distance: string) {
    if (adjacent !== items[next]) {
      if (adjacent) { delete adjacent.dataset.nativeSwiperSide }
      adjacent = items[next]
    }
    const side = step < 0 ? 'before' : 'after'
    if (adjacent!.dataset.nativeSwiperSide !== side) { adjacent!.dataset.nativeSwiperSide = side }
    track.style.transform = `${config.vertical ? 'translateY' : 'translateX'}(${distance})`
  }

  function select(next: number, step: number, source: 'touch' | 'autoplay' | '') {
    if (next === current) { return }
    if (finish !== undefined) {
      resetMotion()
      // Commit the previous destination before starting another track transition.
      void track.offsetWidth
    }
    const duration = reducedMotion?.matches ? 0 : config.duration
    outgoing = items[current]!
    outgoing.dataset.nativeSwiperSide = 'center'
    mark(current, false)
    current = next
    if (source) { requested = next }
    mark(current, true)
    track.style.transitionDuration = `${duration}ms`
    position(current, step, `${-step * 100}%`)
    const detail = { current, source, currentItemId: items[current]!.getAttribute('item-id') ?? '' }
    // Commit before notifying: a handler may synchronously set current or detach the swiper.
    finish = window.setTimeout(() => {
      resetMotion()
      component.triggerEvent('animationfinish', detail, { bubbles: false, composed: false })
    }, duration)
    schedule()
    if (source) { component.triggerEvent('change', detail, { bubbles: false, composed: false }) }
  }

  function releaseDrag() {
    const target = drag?.pointerTarget
    if (drag && target?.hasPointerCapture?.(drag.id)) { target.releasePointerCapture(drag.id) }
    drag = undefined
  }

  function refreshItems() {
    releaseDrag()
    resetMotion()
    // Slotted descendants can include other swipers. Only this track's direct items participate.
    items = track.querySelectorAll<HTMLElement>(':scope > wx-swiper-item')
    current = bound(requested)
    syncHost()
    items.forEach((item, index) => {
      item.setAttribute('role', 'group')
      item.setAttribute('aria-roledescription', `slide ${index + 1} of ${items.length}`)
      mark(index, index === current)
    })
  }

  function begin(target: EventTarget | null, point: PointerEvent | Touch, id: number, pointer: boolean) {
    if (drag || !enabled() || !(target instanceof Element) || target.closest('wx-swiper') !== host
      || target.closest('input, textarea, select, wx-canvas')) { return }
    const bounds = host.getBoundingClientRect()
    drag = { id, pointerTarget: pointer ? target : undefined, x: point.clientX, y: point.clientY, extent: config.vertical ? bounds.height : bounds.width, locked: false }
    window.clearTimeout(autoplay)
    if (pointer && point instanceof PointerEvent && point.isTrusted) { target.setPointerCapture(id) }
  }

  function move(event: Event, point: PointerEvent | Touch, end: boolean) {
    if (!drag) { return }
    const x = point.clientX - drag.x
    const y = point.clientY - drag.y
    const delta = config.vertical ? y : x
    const cross = config.vertical ? x : y
    if (!drag.locked && Math.max(Math.abs(delta), Math.abs(cross)) > 10) {
      if (Math.abs(cross) >= Math.abs(delta)) {
        // Leave capture in place until pointerup: the enclosing refresher
        // still needs the release even if the finger leaves this slide.
        drag = undefined
        schedule()
        return
      }
      drag.locked = true
      resetMotion()
    }
    const step = delta < 0 ? 1 : -1
    const next = neighbor(step)
    if (end) {
      const accept = drag.locked && next !== current && Math.abs(delta) >= Math.max(16, Math.min(48, drag.extent / 6))
      const locked = drag.locked
      releaseDrag()
      if (accept) { select(next, step, 'touch') }
      else {
        if (locked) { resetMotion() }
        schedule()
      }
    }
    else if (drag.locked) {
      event.preventDefault()
      if (next === current) { resetMotion() }
      else { position(next, step, `${-step * Math.min(drag.extent, Math.abs(delta))}px`) }
    }
  }

  function cancel() {
    if (drag?.locked) { resetMotion() }
    releaseDrag()
    schedule()
  }

  host.addEventListener('keydown', (event) => {
    if (!enabled() || drag || event.target !== host || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) { return }
    const previous = config.vertical ? 'ArrowUp' : 'ArrowLeft'
    const next = config.vertical ? 'ArrowDown' : 'ArrowRight'
    if (event.key !== previous && event.key !== next) { return }
    event.preventDefault()
    const step = event.key === next ? 1 : -1
    select(neighbor(step), step, 'touch')
  }, { signal })
  host.addEventListener('pointerdown', (event) => {
    if (event.button === 0) { begin(event.target, event, event.pointerId, true) }
  }, { signal })
  for (const type of ['pointermove', 'pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    host.addEventListener(type, (event) => {
      if (!drag?.pointerTarget || event.pointerId !== drag.id) { return }
      if (type === 'pointercancel' || type === 'lostpointercapture') { cancel() }
      else { move(event, event, type === 'pointerup') }
    }, { signal })
  }
  host.addEventListener('touchstart', (event) => {
    const point = event.changedTouches[0]
    if (point && event.touches.length === 1) { begin(event.target, point, point.identifier, false) }
  }, { signal })
  for (const type of ['touchmove', 'touchend', 'touchcancel'] as const) {
    host.addEventListener(type, (event) => {
      // Browsers may deliver both event streams for one contact. Only its initiator owns it.
      if (!drag || drag.pointerTarget) { return }
      const point = event.changedTouches[0]
      if (type === 'touchcancel' || event.touches.length > 1) { cancel() }
      else if (point?.identifier === drag.id) { move(event, point, type === 'touchend') }
    }, { signal, passive: false })
  }

  const observer = new MutationObserver(refreshItems)
  observer.observe(track, { childList: true })
  refreshItems()
  return {
    host,
    update(next) {
      const reposition = next.current !== config.current
      if (next.vertical !== config.vertical || !enabled() || reposition) {
        releaseDrag()
        if (!enabled() || next.vertical !== config.vertical || finish === undefined) { resetMotion() }
      }
      config = next
      if (reposition) {
        requested = config.current
        const index = bound(requested)
        select(index, Math.sign(index - current), '')
      }
      syncHost()
    },
    detach() {
      events.abort()
      observer.disconnect()
      releaseDrag()
      resetMotion()
      window.clearTimeout(autoplay)
    },
  }
}

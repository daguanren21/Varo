// Generated from registry/utils/react-host/varo-react-weapp-vite.ts; edit the Registry source.
import type { WeappCompilerPlugin, WeappCompilerPluginController } from 'weapp-vite/config'
import type { NativeEvents, NativeFields } from './varo-react-host'
import { TextDecoder } from 'node:util'

type HostName = keyof NativeFields
type HostTable = {
  [K in HostName]: {
    attributes: Record<keyof NativeFields[K], string>
    events: readonly NativeEvents[K][]
    tag?: string
    fixed?: string
    children?: boolean
  }
}

const touch = ['TouchStart', 'TouchMove', 'TouchEnd', 'TouchCancel'] as const
const keyboard = {
  adjustPosition: 'adjust-position',
  confirmHold: 'confirm-hold',
  confirmType: 'confirm-type',
  cursorSpacing: 'cursor-spacing',
  holdKeyboard: 'hold-keyboard',
}
const textEvents = ['Input', 'Change', 'Focus', 'Blur', 'Confirm', 'KeyboardHeightChange'] as const
const hosts: HostTable = {
  'share-button': {
    tag: 'button',
    attributes: { ariaLabel: 'aria-label' },
    fixed: 'open-type="share"',
    events: [],
    children: true,
  },
  'robot-chat': {
    tag: 'wechat-robot-chat',
    attributes: { ariaLabel: 'aria-label' },
    fixed: 'generic:operate-card="varo-robot-operate-card"',
    events: ['QueryCallback', 'BackHome'],
  },
  'text-input': {
    tag: 'input',
    attributes: {
      text: 'value',
      type: 'type',
      password: 'password',
      placeholder: 'placeholder',
      ariaLabel: 'aria-label',
      ...keyboard,
      maxLength: 'maxlength',
      focus: 'focus',
      autoFocus: 'auto-focus',
      disabled: 'disabled',
    },
    events: textEvents,
  },
  'image': {
    attributes: { src: 'src', mode: 'mode', alt: 'aria-label', lazyLoad: 'lazy-load' },
    events: ['Load', 'Error'],
  },
  'textarea': {
    attributes: {
      text: 'value',
      placeholder: 'placeholder',
      disabled: 'disabled',
      maxLength: 'maxlength',
      ...keyboard,
      autoHeight: 'auto-height',
      focus: 'focus',
      ariaLabel: 'aria-label',
    },
    events: [...textEvents, 'LineChange'],
  },
  'slider': {
    attributes: { min: 'min', max: 'max', step: 'step', current: 'value', disabled: 'disabled', showValue: 'show-value', ariaLabel: 'aria-label' },
    events: ['Change', 'Changing'],
  },
  'scroll-view': {
    attributes: {
      scrollX: 'scroll-x',
      scrollTop: 'scroll-top',
      scrollWithAnimation: 'scroll-with-animation',
      refresherEnabled: 'refresher-enabled',
      refresherThreshold: 'refresher-threshold',
      refresherTriggered: 'refresher-triggered',
    },
    fixed: 'scroll-y="{{!i.p.value.scrollX}}"',
    events: ['Scroll', 'RefresherRefresh', 'RefresherRestore', 'RefresherAbort', 'ScrollToLower'],
    children: true,
  },
  'swiper': {
    attributes: {
      ariaLabel: 'aria-label',
      current: 'current',
      autoplay: 'autoplay',
      interval: 'interval',
      duration: 'duration',
      circular: 'circular',
      vertical: 'vertical',
      indicatorDots: 'indicator-dots',
    },
    events: ['Change', 'AnimationFinish'],
    children: true,
  },
  'swiper-item': { attributes: { itemId: 'item-id' }, events: [], children: true },
  'touch-view': { tag: 'view', attributes: {}, events: touch, children: true },
  'modal-view': { tag: 'view', attributes: {}, events: touch, children: true },
  'canvas': {
    attributes: { canvasId: 'canvas-id', disableScroll: 'disable-scroll', ariaLabel: 'aria-label' },
    fixed: 'type="2d"',
    events: [...touch, 'Error'],
  },
  'map': {
    attributes: {
      latitude: 'latitude',
      longitude: 'longitude',
      scale: 'scale',
      minScale: 'min-scale',
      maxScale: 'max-scale',
      markers: 'markers',
      polylines: 'polyline',
      circles: 'circles',
      polygons: 'polygons',
      includePoints: 'include-points',
      showLocation: 'show-location',
      showCompass: 'show-compass',
      showScale: 'show-scale',
      enableZoom: 'enable-zoom',
      enableScroll: 'enable-scroll',
      enableRotate: 'enable-rotate',
      enableSatellite: 'enable-satellite',
      enableTraffic: 'enable-traffic',
      rotate: 'rotate',
      skew: 'skew',
      subkey: 'subkey',
      ariaLabel: 'aria-label',
    },
    events: ['Updated', 'RegionChange', 'MarkerTap', 'CalloutTap', 'ControlTap', 'LabelTap', 'PoiTap', 'AnchorPointTap', 'Error'],
    children: true,
  },
}

function renderBranch(name: HostName, children: string, root: boolean) {
  const host = hosts[name]
  const tag = host.tag ?? name
  const attributes = [
    `wx:elif="{{i.nn === 'varo-${name}'}}"`,
    'id="{{i.p.id}}"',
    'class="{{i.cl}}"',
    'style="{{i.st}}"',
    'data-sid="{{i.sid}}"',
    'hidden="{{i.p.hidden}}"',
  ]
  if (host.fixed) { attributes.push(host.fixed) }
  for (const [key, attr] of Object.entries(host.attributes)) { attributes.push(`${attr}="{{i.p.value.${key}}}"`) }
  const prefix = name === 'modal-view' ? 'catch' : 'bind'
  for (const event of host.events) {
    const binding = name === 'robot-chat'
      ? `bind:${event.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()}`
      : `${prefix}${event.toLowerCase()}`
    attributes.push(`${binding}="__weapp_vite_react_event"`)
  }
  // Tap bubbles to the root; binding it again on descendants would double-dispatch it.
  if (root) { attributes.push('bind:tap="__weapp_vite_react_event"') }
  const start = `<${tag} ${attributes.join(' ')}`
  return host.children ? `${start}>${children}</${tag}>` : `${start} />`
}

// Keep the built-in input usable without this plugin. When enabled, attach
// the events that the stock dynamic template omits, without replacing its tag.
function bindInputEvents(branch: string, depth: number) {
  const input = /^<block [^>]+>\s*<input\s[^>]*\/>/.exec(branch)?.[0]
  if (!input?.includes(' bindinput="__weapp_vite_react_event"') || !input.includes(' data-sid="{{i.sid}}"')) {
    throw new Error('[varo-react] Unsupported dynamic input template')
  }
  validateTapOwner(input, depth)
  const missing = new Set(['focus', 'blur', 'confirm', 'keyboardheightchange'])
  for (const [, event, handler] of input.matchAll(/\s(?:bind|catch):?(focus|blur|confirm|keyboardheightchange)\s*=\s*["']([^"']*)["']/g)) {
    if (!missing.delete(event) || handler !== '__weapp_vite_react_event') {
      throw new Error(`[varo-react] Incompatible input ${event} binding`)
    }
  }
  let extra = ''
  for (const event of missing) { extra += ` bind${event}="__weapp_vite_react_event"` }
  return `${input.slice(0, -2).trimEnd() + extra} ${branch.slice(input.length - 2)}`
}

export interface VaroReactHostsOptions {
  /** Deepest host index, including text. Omit to preserve the compiler's original limit. */
  maxDepth?: number
}

const minDepth = 4
const maxSupportedDepth = 12

function validateTapOwner(attrs: string, depth: number) {
  const taps = attrs.match(/\s(?:capture-)?(?:bind|catch):?tap\s*=/g)?.length ?? 0
  const valid = depth === 0 ? taps === 1 && attrs.includes(' bind:tap="__weapp_vite_react_event"') : taps === 0
  if (!valid) {
    throw new Error(`[varo-react] Invalid React tap delegation at depth ${depth}`)
  }
}

function childLoop(list: 'root.cn' | 'i.cn', next: number) {
  return `<block wx:for="{{${list}}}" wx:key="sid" wx:for-item="child"> <template is="react_node_${next}" data="{{i:child}}" /> </block>`
}

// Only duplicate verified, non-root levels. A stray root tap binding would
// dispatch the same gesture twice, and a skipped edge would drop an entire subtree.
function childTemplate(node: string, depth: number, terminal: boolean) {
  const loop = /<view wx:elif="\{\{i\.nn === 'view'\}\}"[^>]*>([\s\S]*?)<\/view>/.exec(node)?.[1]
  const expected = terminal
    ? `<text wx:if="{{!i.p.hidden && i.cn && i.cn.length}}">[React] Children omitted: maximum template depth (${depth})</text>`
    : childLoop('i.cn', depth + 1)
  if (!loop || loop.trim().replace(/\s+/g, ' ') !== expected
    || !node.includes(`<block wx:if="{{i.nn === '#text'}}">{{i.v}}</block>`)) {
    throw new Error(`[varo-react] Unsupported React child template at depth ${depth}`)
  }
  for (const tag of ['view', 'text', 'button']) {
    const start = node.indexOf(`<${tag} wx:elif="{{i.nn === '${tag}'}}"`)
    const end = node.indexOf('>', start)
    const attrs = node.slice(start, end)
    if (start < 0 || !attrs.includes(' data-sid="{{i.sid}}"') || !node.startsWith(`${loop}</${tag}>`, end + 1)) {
      throw new Error(`[varo-react] Incompatible ${tag} template at depth ${depth}`)
    }
    validateTapOwner(attrs, depth)
  }
  return loop
}

function expandTerminal(interior: string, terminal: string, last: number, maxDepth: number) {
  const levels = []
  for (let depth = last; depth < maxDepth; depth++) {
    levels.push(interior
      .replace(`name="react_node_${last - 1}"`, `name="react_node_${depth}"`)
      .replaceAll(`is="react_node_${last}"`, `is="react_node_${depth + 1}"`))
  }
  levels.push(terminal
    .replace(`name="react_node_${last}"`, `name="react_node_${maxDepth}"`)
    .replaceAll(`maximum template depth (${last})`, `maximum template depth (${maxDepth})`))
  return levels.join('\n')
}

function extendTemplate(code: string, maxDepth: number | undefined, robotChat = false) {
  const names = (Object.keys(hosts) as HostName[]).filter(name => name !== 'robot-chat' || robotChat)
  const depths = code.match(/<template name="react_node_\d+">/g)?.length ?? 0
  const last = depths - 1
  const roots = code.matchAll(/<template name="react_root">([\s\S]*?)<\/template>/g)
  const root = roots.next().value?.[1]
  if (!root || !roots.next().done || root.trim().replace(/\s+/g, ' ') !== childLoop('root.cn', 0)) {
    throw new Error('[varo-react] Missing or incompatible React root template')
  }
  if (last < minDepth) {
    throw new Error('[varo-react] Missing or incompatible React dynamic node templates')
  }
  if (maxDepth !== undefined && maxDepth < last) {
    throw new Error(`[varo-react] maxDepth cannot reduce the compiler's native depth ${last}`)
  }
  let count = 0
  let interior = ''
  const extended = code.replace(/<template name="react_node_(\d+)">[\s\S]*?<\/template>/g, (node, index) => {
    const depth = count++
    const input = node.indexOf(`<block wx:elif="{{i.nn === 'input'}}">`)
    if (input < 0 || index !== String(depth) || node.includes('i.nn === \'varo-')) {
      throw new Error(`[varo-react] Unsupported or already extended React runtime template at depth ${index}`)
    }
    const loop = childTemplate(node, depth, depth === last)
    const branches = names.map(name => renderBranch(name, loop, depth === 0))
    const template = `${node.slice(0, input)}${branches.join('\n  ')}\n  ${bindInputEvents(node.slice(input), depth)}`
    if (depth === last - 1) { interior = template }
    if (depth === last && maxDepth !== undefined && maxDepth > last) {
      return expandTerminal(interior, template, last, maxDepth)
    }
    return template
  })
  if (count !== depths || count !== code.split('<template name="react_node_').length - 1) {
    throw new Error('[varo-react] Missing or incompatible React dynamic node templates')
  }
  return extended
}

type Bundle = Parameters<NonNullable<WeappCompilerPluginController['generateBundle']>>[0]

function assetText(bundle: Bundle, name: string) {
  const file = bundle[name]
  if (file?.type !== 'asset') { return }
  return typeof file.source === 'string' ? file.source : new TextDecoder().decode(file.source)
}

// The plugin and its abstract node are local to the page. Never put the custom
// tag in the shared runtime imported by unrelated pages or the operate card.
function robotPageBindings(maxDepth: number | undefined) {
  const pages = new Map<string, Record<string, string>>()
  let providerEnabled = false
  let runtime: string | undefined
  let scopedTemplate: string | undefined
  return (bundle: Bundle, isDev: boolean) => {
    const base = assetText(bundle, 'runtime/base.wxml')
    if (!base && !isDev && bundle['app.json']) {
      throw new Error('[varo-react] Missing runtime/base.wxml; use the WeChat dynamic React renderer')
    }
    // Watch builds may re-emit just the changed page, without the app or runtime.
    if (base && base !== runtime) {
      runtime = base
      scopedTemplate = undefined
    }
    const app = assetText(bundle, 'app.json')
    if (app) {
      const plugin = JSON.parse(app).plugins?.varoRobot
      providerEnabled = plugin?.provider === 'wx8c631f7e9f2465e1' && typeof plugin.version === 'string' && !!plugin.version.trim()
    }
    for (const name of Object.keys(bundle)) {
      if (!name.endsWith('.json') || name === 'app.json') { continue }
      const page = name.slice(0, -5)
      const config = assetText(bundle, name)
      pages.delete(page)
      if (!config || !/wechat-robot-chat|varo-robot-operate-card|plugin:\/\/varoRobot\/chat/.test(config)) { continue }
      const components: Record<string, string> | undefined = JSON.parse(config).usingComponents
      if (components && ('varo-robot-operate-card' in components || 'wechat-robot-chat' in components
        || Object.values(components).includes('plugin://varoRobot/chat'))) {
        pages.set(page, components)
      }
    }
    for (const [page, components] of pages) {
      const file = bundle[`${page}.wxml`]
      if (file?.type !== 'asset') { continue }
      const markup = assetText(bundle, file.fileName)
      if (!markup?.includes('is="react_root"')) { continue }
      if (components['wechat-robot-chat'] !== 'plugin://varoRobot/chat') {
        throw new Error(`[varo-react] ${page} requires wechat-robot-chat: plugin://varoRobot/chat in usingComponents`)
      }
      const card = components['varo-robot-operate-card']
      if (typeof card !== 'string' || !card.trim() || card.includes('://')) {
        throw new Error(`[varo-react] ${page} requires a local varo-robot-operate-card in usingComponents`)
      }
      if (!providerEnabled) {
        throw new Error(`[varo-react] ${page} requires the chatbotwidget provider and version in app.json plugins.varoRobot`)
      }
      const baseImport = /<import src="(?:\.\.?\/)*runtime\/base\.wxml"\s*\/>/
      if (!runtime || !baseImport.test(markup)) {
        throw new Error(`[varo-react] Incompatible dynamic React template for ${page}`)
      }
      scopedTemplate ??= extendTemplate(runtime, maxDepth, true)
      file.source = markup.replace(baseImport, scopedTemplate)
    }
  }
}

/** Build-time only. Extend the WeChat dynamic template without changing the React reconciler. */
export function varoReactHosts({ maxDepth }: VaroReactHostsOptions = {}): WeappCompilerPlugin {
  if (maxDepth !== undefined && (!Number.isSafeInteger(maxDepth) || maxDepth < minDepth || maxDepth > maxSupportedDepth)) {
    throw new RangeError(`[varo-react] maxDepth must be an integer from ${minDepth} to ${maxSupportedDepth}`)
  }
  return {
    name: 'varo-react-hosts',
    phase: 'output',
    create({ platform, isDev }) {
      if (platform !== 'weapp') { throw new Error('[varo-react] Native hosts require the WeChat compiler') }
      const bindRobotPages = robotPageBindings(maxDepth)
      return {
        generateBundle(bundle) { bindRobotPages(bundle, isDev) },
        transformTemplate({ fileName, code }) {
          return fileName === 'runtime/base.wxml' ? { code: extendTemplate(code, maxDepth) } : null
        },
      }
    },
  }
}

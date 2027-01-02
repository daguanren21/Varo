// Generated from registry/utils/react-config/varo-config.ts; edit the Registry source.
import type { ReactNode } from 'react'
import { createContext, createElement, useContext, useMemo } from 'react'

export const zhCN = {
  cancel: '取消',
  confirm: '确定',
  close: '关闭',
  loading: '加载中',
  clear: '清除',
  empty: '暂无数据',
  done: '完成',
  noMatch: '暂无匹配项',
  offline: '当前网络已断开',
  recovered: '网络连接已恢复',
  retry: '重试',
  noMore: '没有更多了',
  loadMore: '加载更多',
  today: '今天',
  previous: '上一页',
  next: '下一页',
  expand: '展开',
  collapse: '收起',
  share: '分享',
  search: '搜索',
  select: '请选择',
  chooseFile: '选择文件',
  uploading: '上传中',
  failed: '失败',
  remove: '移除',
  zoomIn: '放大',
  zoomOut: '缩小',
  upload: '上传',
  uploadFailed: '上传失败',
  previousMonth: '上个月',
  nextMonth: '下个月',
  weekdays: ['日', '一', '二', '三', '四', '五', '六'],
  more: '更多',
  less: '收起',
}
export type VaroMessages = typeof zhCN
export const enUS: VaroMessages = {
  cancel: 'Cancel',
  confirm: 'Confirm',
  close: 'Close',
  loading: 'Loading',
  clear: 'Clear',
  empty: 'No data',
  done: 'Done',
  noMatch: 'No matches',
  offline: 'You are offline',
  recovered: 'Back online',
  retry: 'Retry',
  noMore: 'No more items',
  loadMore: 'Load more',
  today: 'Today',
  previous: 'Previous',
  next: 'Next',
  expand: 'Show more',
  collapse: 'Show less',
  share: 'Share',
  search: 'Search',
  select: 'Select',
  chooseFile: 'Choose file',
  uploading: 'Uploading',
  failed: 'Failed',
  remove: 'Remove',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  upload: 'Upload',
  uploadFailed: 'Upload failed',
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
  weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  more: 'More',
  less: 'Less',
}

Object.freeze(zhCN.weekdays)
Object.freeze(enUS.weekdays)
Object.freeze(zhCN)
Object.freeze(enUS)

const locales = { 'zh-CN': zhCN, 'en-US': enUS }
export type VaroLocale = keyof typeof locales
export type VaroSize = 'sm' | 'md' | 'lg'

export interface VaroDefaults {
  button?: { size?: VaroSize, shape?: 'default' | 'round' | 'square', variant?: 'solid' | 'outline' | 'ghost' | 'text', loadingText?: string }
  input?: { size?: VaroSize, clearable?: boolean }
  empty?: { size?: VaroSize, description?: string }
  pagination?: { mode?: 'simple' | 'multi' }
}
export interface VaroConfigOptions {
  locale?: VaroLocale
  messages?: Partial<VaroMessages>
  size?: VaroSize
  reducedMotion?: boolean
  defaults?: VaroDefaults
}
export interface VaroConfig {
  locale: VaroLocale
  messages: VaroMessages
  size?: VaroSize
  reducedMotion: boolean
  defaults: VaroDefaults
}

const Context = createContext<VaroConfig>({ locale: 'zh-CN', messages: zhCN, reducedMotion: false, defaults: {} })

export function useVaroConfig(): VaroConfig {
  return useContext(Context)
}

export function ConfigScope({ locale, messages, size, reducedMotion, defaults, children }: VaroConfigOptions & { children?: ReactNode }) {
  const parent = useVaroConfig()
  const config = useMemo<VaroConfig>(() => {
    if (!locale && !messages && !size && !defaults && reducedMotion === undefined) { return parent }
    const language = locale ?? parent.locale
    if (language !== 'zh-CN' && language !== 'en-US') { throw new TypeError('Unsupported Varo locale') }
    const base = language === parent.locale ? parent.messages : locales[language]
    const phrases = messages ? { ...base, ...messages } : base
    if (!Array.isArray(phrases.weekdays) || phrases.weekdays.length !== 7) { throw new RangeError('Expected seven weekday labels') }
    const inherited = parent.defaults
    return {
      locale: language,
      messages: phrases,
      size: size ?? parent.size,
      reducedMotion: reducedMotion ?? parent.reducedMotion,
      defaults: defaults
        ? {
            button: { ...inherited.button, ...defaults.button },
            input: { ...inherited.input, ...defaults.input },
            empty: { ...inherited.empty, ...defaults.empty },
            pagination: { ...inherited.pagination, ...defaults.pagination },
          }
        : inherited,
    }
  }, [parent, locale, messages, size, reducedMotion, defaults])
  return createElement(Context.Provider, { value: config }, children)
}

import type { GenUIAdapter, GenUISurface, GenUISurfaceStatus, UIMessage } from '@tanstack/ai-client'
import { genUiSurfaces } from '@tanstack/ai-client'

// This local activity updates one report surface. Its document remains untrusted.
const activityType = 'daily-report'
const adapter: GenUIAdapter = {
  name: 'local-report',
  client: {
    extractSurfaces(messages) {
      let latest: GenUISurface | undefined
      for (const message of messages) {
        for (const part of message.parts) {
          if (!part || typeof part !== 'object' || !('type' in part) || part.type !== 'activity'
            || !('activityType' in part) || part.activityType !== activityType || !('content' in part)) { continue }
          const payload = part.content
          if (!payload || typeof payload !== 'object' || !('status' in payload)) { continue }
          const { status } = payload
          if (status !== 'ready' && status !== 'streaming' && status !== 'cancelled' && status !== 'error') { continue }
          latest = {
            id: activityType, status, document: 'document' in payload ? payload.document : undefined,
            issues: status === 'error' ? [{ message: '本地报表读取失败' }] : [], extra: undefined,
          }
        }
      }
      return latest ? [latest] : []
    },
  },
}

const reports = [
  { day: '周一', gross: 300, refund: 48 },
  { day: '周二', gross: 350, refund: 30 },
]
const formats = [{ id: 'brief', label: '精简版' }, { id: 'detail', label: '明细版' }]
export const reportActions = ['preview'] as const

export interface ReportPreview {
  edition: number
  revision: string
  surface: GenUISurface
  valid: boolean
  selected: { format: string }
  preview: boolean
}

function activity(id: string, status: GenUISurfaceStatus, data?: unknown): UIMessage {
  return { id, role: 'activity', parts: [{ type: 'activity', activityType, content: { status, document: data } }] }
}

export function createReportPreview(edition = 0, mode: GenUISurfaceStatus | 'invalid' = 'ready'): ReportPreview {
  const revision = `r${edition}`
  const messages = [activity(`${revision}-start`, 'streaming')]
  if (mode === 'ready' || mode === 'invalid') {
    const { day, gross, refund } = reports[edition % reports.length]
    const parts = [
      { type: 'metric', id: 'net', label: `${day}实收`, value: `¥${gross - refund}` },
      { type: 'text', id: 'note', text: '已扣除当日退款。选择预览格式，核对日报内容。' },
      { type: 'choice', id: 'format', label: '预览格式', options: formats },
      { type: 'action', id: 'show', name: 'preview', label: '预览日报' },
    ]
    const data = mode === 'ready'
      ? { revision, parts }
      : { revision, parts: [...parts, { type: 'link', id: 'external', href: 'https://example.invalid' }] }
    messages.push(activity(`${revision}-complete`, 'ready', data))
  }
  else if (mode !== 'streaming') {
    messages.push(activity(`${revision}-end`, mode))
  }
  const [surface] = genUiSurfaces({ adapter, messages })
  return { edition, revision, surface, valid: mode === 'ready', selected: { format: 'brief' }, preview: false }
}

export function selectReportFormat(report: ReportPreview, format: string) {
  if (!formats.some(item => item.id === format) || format === report.selected.format) { return report }
  return { ...report, selected: { format }, preview: false }
}

export function reportReceipt(report: ReportPreview) {
  if (!report.valid) { return '' }
  const detail = report.selected.format === 'detail'
  if (!report.preview) { return detail ? '当前格式：明细版' : '当前格式：精简版' }
  const { day, gross, refund } = reports[report.edition % reports.length]
  return detail ? `${day}明细：订单 ¥${gross}，退款 ¥${refund}，实收 ¥${gross - refund}。` : `${day}实收 ¥${gross - refund}。`
}

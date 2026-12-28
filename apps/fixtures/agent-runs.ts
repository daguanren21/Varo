// Local source records and immutable recovery points. No order API, server job or publication.
const orders = [128, 80, 92]
const refundBackup = [18, 30]
const gross = orders.reduce((total, amount) => total + amount, 0)
const initialSnapshots = [
  { id: 'orders', revision: 'orders-1', title: '订单已读取', timeLabel: '步骤 1', summary: `已读取 ${orders.length} 笔订单，合计 ¥${gross}，尚未核对退款。`, restorable: true },
  { id: 'audit', revision: 'audit-1', title: '退款待核对', timeLabel: '步骤 2', summary: '主表缺少退款记录。可从本地备份重新核对。', restorable: true },
] as const

type ReportSnapshot = typeof initialSnapshots[number] | {
  id: 'report'
  revision: string
  title: string
  timeLabel: string
  summary: string
  restorable: true
  refunds: number
  net: number
}
export type ReportSection = 'tasks' | 'tree' | 'history'
const sections = [
  { id: 'tasks', title: '任务列表' },
  { id: 'tree', title: '执行树' },
  { id: 'history', title: '检查点' },
] as const

export function reportSections(selected: ReportSection) {
  return sections.map(item => ({ ...item, active: selected === item.id, variant: selected === item.id ? 'solid' as const : 'outline' as const }))
}

export interface ReportRun {
  current: ReportSnapshot
  checkpoints: readonly ReportSnapshot[]
  loadedAt: number
  updatedAt: number
}

export function createReportRun(): ReportRun {
  const updatedAt = Date.now()
  return { current: initialSnapshots[1], checkpoints: initialSnapshots, loadedAt: updatedAt - 1, updatedAt }
}

function transition(run: ReportRun, current: ReportSnapshot): ReportRun {
  return {
    ...run,
    current,
    updatedAt: Math.max(Date.now(), run.updatedAt + 1),
  }
}

export function restoreReport(run: ReportRun, intent: { id: string, revision: string }) {
  const found = run.checkpoints.find(item => item.id === intent.id && item.revision === intent.revision)
  return found && found !== run.current ? transition(run, found) : run
}

export function recoverReport(run: ReportRun, taskId: string) {
  if (taskId !== 'refund' || run.current.id === 'report') { return run }
  const refunds = refundBackup.reduce((total, amount) => total + amount, 0)
  const net = gross - refunds
  const report: ReportSnapshot = {
    id: 'report', revision: String(run.updatedAt), title: '日报已生成', timeLabel: '步骤 3',
    summary: `扣除 ${refundBackup.length} 笔退款 ¥${refunds} 后，实收 ¥${net}。日报尚未发布。`,
    restorable: true, refunds, net,
  }
  return { ...transition(run, report), checkpoints: [...initialSnapshots, report] }
}

export function reportTasks(run: ReportRun) {
  const { current } = run
  const complete = current.id === 'report'
  const missing = current.id === 'audit'
  return [
    { id: 'orders', title: '读取订单', status: 'completed', summary: `${orders.length} 笔订单 · ¥${gross}`, updatedAt: run.loadedAt },
    {
      id: 'refund', title: '核对退款', status: complete ? 'completed' : missing ? 'failed' : 'queued',
      summary: complete ? `已核对 ${refundBackup.length} 笔退款 · ¥${current.refunds}` : missing ? '主表缺少退款记录，重试将读取本地备份。' : '等待从检查点继续。',
      retryable: missing, updatedAt: run.updatedAt,
    },
    {
      id: 'publish', title: '发布日报', status: complete ? 'needs-approval' : 'queued',
      summary: complete ? `实收 ¥${current.net}，仅查看，不会发布。` : '等待核对结果。', updatedAt: run.updatedAt,
    },
  ] as const
}

export function reportNodes(run: ReportRun) {
  const complete = run.current.id === 'report'
  const status = complete ? 'completed' : run.current.id === 'audit' ? 'failed' : 'queued'
  return [
    { id: 'root', kind: 'agent', title: '日报助手', status: complete ? 'waiting' : status, summary: run.current.summary },
    { id: 'orders', parentId: 'root', kind: 'tool', title: '读取订单', status: 'completed', summary: `订单金额：${orders.join('、')} 元。` },
    { id: 'audit', parentId: 'root', kind: 'agent', title: '对账助手', status, summary: complete ? '已按本地备份计算实收。' : '负责核对退款和实收。' },
    { id: 'refund', parentId: 'audit', kind: 'tool', title: '读取退款记录', status, summary: complete ? `退款金额：${refundBackup.join('、')} 元。` : run.current.summary },
    { id: 'publish', parentId: 'root', kind: 'agent', title: '发布助手', status: complete ? 'waiting' : 'queued', summary: complete ? '仍需人工审批。' : '等待生成日报。' },
  ] as const
}

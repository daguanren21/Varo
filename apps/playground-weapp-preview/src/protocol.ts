import { docsPreviewScenarios } from './docs-scenarios'

export const previewChannel = 'varo-weapp-preview'

export const previewScenarios = [
  {
    id: 'controls',
    title: '基础交互',
    page: 'pages/web-preview/index',
    description: '按钮、受控输入、插槽与组件生命周期',
  },
  {
    id: 'button',
    title: 'Button 按钮',
    page: 'pages/web-preview-button/index',
    description: '按钮样式、尺寸、点击计数与禁用及加载状态',
  },
  {
    id: 'dialog',
    title: 'Dialog 对话框',
    page: 'pages/web-preview-dialog/index',
    description: '原生 Dialog 组合、同步取消关闭和状态更新顺序',
  },
  {
    id: 'agent',
    title: 'Agent 内容',
    page: 'pages/web-preview-agent/index',
    description: '原生 Markdown 与可取消的流式内容',
  },
  {
    id: 'map',
    title: '原生地图',
    page: 'pages/web-preview-map/index',
    description: 'VMap 坐标、标记与 regionchange',
  },
  {
    id: 'robot-chat',
    title: '机器人对话',
    page: 'pages/web-preview-robot-chat/index',
    description: 'chatbotwidget 插件会话面、operateCard 与 queryCallback',
  },
  {
    id: 'rag',
    title: 'RAG 流程',
    page: 'pages/web-preview-rag/index',
    description: '五阶段检索增强生成与来源引用',
  },
  {
    id: 'agent-console',
    title: 'Agent 写作工作台',
    page: 'blocks-lab/agent-console/index',
    description: '上下文、快捷命令、消息队列与工具审批',
  },
  {
    id: 'agent-inbox',
    title: 'Agent 收件箱',
    page: 'pages/agent-inbox-demo/index',
    description: '任务筛选、连续问答与审批摘要',
  },
  {
    id: 'agent-runs',
    title: 'Agent 任务中心',
    page: 'blocks-lab/agent-runs/index',
    description: '离开摘要、执行树与检查点恢复',
  },
  {
    id: 'agent-voice',
    title: 'Agent 语音便签',
    page: 'blocks-lab/agent-voice/index',
    description: '语音输入界面，录音需要微信宿主授权',
  },
  {
    id: 'agent-artifacts',
    title: 'Agent 产物审阅',
    page: 'agent-studio/artifacts/index',
    description: '版本预览、差异、批注和审阅决定',
  },
  {
    id: 'agent-memory',
    title: 'Agent 记忆管理',
    page: 'agent-studio/memory/index',
    description: '编辑、暂停、恢复和删除本地记忆',
  },
  {
    id: 'agent-side-question',
    title: 'Agent 独立提问',
    page: 'blocks-lab/agent-side-question/index',
    description: '在不修改主会话的情况下提问',
  },
  {
    id: 'agent-generative',
    title: 'Agent 生成式界面',
    page: 'agent-studio/generative/index',
    description: '预定义组件与应用授权动作',
  },
  ...docsPreviewScenarios,
] as const

export type PreviewScenarioId = (typeof previewScenarios)[number]['id']

export type PreviewFrameMessage
  = | { channel: typeof previewChannel, type: 'ready', session: string, scenario: PreviewScenarioId, artifact: string }
    | { channel: typeof previewChannel, type: 'error', session: string, scenario: PreviewScenarioId, message: string }
    | { channel: typeof previewChannel, type: 'height', session: string, scenario: PreviewScenarioId, height: number }

export function isPreviewScenario(value: unknown): value is PreviewScenarioId {
  return previewScenarios.some(scenario => scenario.id === value)
}

export function isPreviewFrameMessage(value: unknown): value is PreviewFrameMessage {
  if (!value || typeof value !== 'object') { return false }
  const candidate = value as Record<string, unknown>
  if (candidate.channel !== previewChannel || typeof candidate.session !== 'string' || !isPreviewScenario(candidate.scenario)) { return false }
  return (candidate.type === 'ready' && typeof candidate.artifact === 'string')
    || (candidate.type === 'error' && typeof candidate.message === 'string')
    || (candidate.type === 'height' && typeof candidate.height === 'number' && Number.isFinite(candidate.height) && candidate.height > 0)
}

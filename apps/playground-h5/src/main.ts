import type { Component } from 'vue'
import { createTheme, VaroConfigProvider } from '@varo-ui/theme'
import { createApp, h } from 'vue'
import App from './App.vue'
import ActivityDemo from './features/ActivityDemo.vue'
import AgentArtifactsDemo from './features/AgentArtifactsDemo.vue'
import AgentConsoleDemo from './features/AgentConsoleDemo.vue'
import AgentDisclosureDemo from './features/AgentDisclosureDemo.vue'
import AgentGenerativeDemo from './features/AgentGenerativeDemo.vue'
import AgentInboxDemo from './features/AgentInboxDemo.vue'
import AgentMemoryDemo from './features/AgentMemoryDemo.vue'
import AgentRunsDemo from './features/AgentRunsDemo.vue'
import AgentSideQuestionDemo from './features/AgentSideQuestionDemo.vue'
import AgentVoiceDemo from './features/AgentVoiceDemo.vue'
import ApplicationBlocksDemo from './features/ApplicationBlocksDemo.vue'
import AttachmentDemo from './features/AttachmentDemo.vue'
import ChatBlocksDemo from './features/ChatBlocksDemo.vue'
import DataWorkspaceDemo from './features/DataWorkspaceDemo.vue'
import FileTypeDemo from './features/FileTypeDemo.vue'
import MarketingBlocksDemo from './features/MarketingBlocksDemo.vue'
import ModelCompareDemo from './features/ModelCompareDemo.vue'
import NavigationUpgradeDemo from './features/NavigationUpgradeDemo.vue'
import OperationsDemo from './features/OperationsDemo.vue'
import SignatureHistoryDemo from './features/SignatureHistoryDemo.vue'
import SourceChatDemo from './features/SourceChatDemo.vue'
import TimeFieldDemo from './features/TimeFieldDemo.vue'
import WorkspaceDemo from './features/WorkspaceDemo.vue'
import './styles/varo.css'
import './styles.css'

const theme = createTheme({
  primary: '#07c160',
  success: '#13b248',
  warning: '#fa9200',
  error: '#eb3437',
  neutral: '#303133',
  info: '#73767a',
})

const demo = new URLSearchParams(window.location.search).get('demo')
let root: Component = App
if (demo === 'chat-blocks') { root = ChatBlocksDemo }
else if (demo === 'source-chat') { root = SourceChatDemo }
else if (demo === 'workspace') { root = WorkspaceDemo }
else if (demo === 'activity') { root = ActivityDemo }
else if (demo === 'application-blocks') { root = ApplicationBlocksDemo }
else if (demo === 'marketing-blocks') { root = MarketingBlocksDemo }
else if (demo === 'model-compare') { root = ModelCompareDemo }
else if (demo === 'operations') { root = OperationsDemo }
else if (demo === 'data-workspace') { root = DataWorkspaceDemo }
else if (demo === 'attachments') { root = AttachmentDemo }
else if (demo === 'component-navigation') { root = NavigationUpgradeDemo }
else if (demo === 'time-field') { root = TimeFieldDemo }
else if (demo === 'file-type') { root = FileTypeDemo }
else if (demo === 'agent-disclosure') { root = AgentDisclosureDemo }
else if (demo === 'agent-console') { root = AgentConsoleDemo }
else if (demo === 'agent-inbox') { root = AgentInboxDemo }
else if (demo === 'agent-runs') { root = AgentRunsDemo }
else if (demo === 'agent-voice') { root = AgentVoiceDemo }
else if (demo === 'agent-artifacts') { root = AgentArtifactsDemo }
else if (demo === 'agent-memory') { root = AgentMemoryDemo }
else if (demo === 'agent-side-question') { root = AgentSideQuestionDemo }
else if (demo === 'agent-generative') { root = AgentGenerativeDemo }
else if (demo === 'signature-history') { root = SignatureHistoryDemo }

const componentDemos: Record<string, true> = {
  'component-navigation': true,
  'time-field': true,
  'file-type': true,
  'agent-disclosure': true,
  'agent-console': true,
  'agent-inbox': true,
  'agent-runs': true,
  'agent-voice': true,
  'agent-artifacts': true,
  'agent-memory': true,
  'agent-side-question': true,
  'agent-generative': true,
  'signature-history': true,
}
const surface = Object.hasOwn(componentDemos, demo ?? '')
  ? {
      render: () => h('div', [
        h('nav', { 'aria-label': '组件导航', 'style': 'padding:8px 16px;background:var(--varo-ui-bg)' }, [
          h('a', { href: '?', style: 'color:var(--varo-ui-primary);font-size:14px' }, '返回组件目录'),
        ]),
        h(root),
      ]),
    }
  : root

createApp(surface).use(VaroConfigProvider, { theme }).mount('#app')

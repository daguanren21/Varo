import type { DefaultTheme } from 'vitepress'
import { cp } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import sirv from 'sirv'
import { defineConfig } from 'vitepress'
import { createComponentSidebarGroups } from '../src/component-catalog.js'

const workspacePath = (relativePath: string) => fileURLToPath(new URL(relativePath, import.meta.url))
const docsBase = process.env.DOCS_BASE || '/'
const docsAsset = (path: string) => `${docsBase}${path.replace(/^\/+/, '')}`
const docsPort = Number(process.env.DOCS_PORT || 5173)
const weappPreviewDir = workspacePath('../../playground-weapp-preview/dist')

type LocalSearchRender = NonNullable<DefaultTheme.LocalSearchOptions['_render']>
const searchRenderFlag = '__varoSearchRenderWithoutCode'
const searchFilterInstalled = '__varoSearchCodeFilterInstalled'

type SearchMarkdownEnvironment = Parameters<LocalSearchRender>[1] & {
  [searchRenderFlag]?: boolean
}

type SearchMarkdownRenderer = Parameters<LocalSearchRender>[2] & {
  [searchFilterInstalled]?: boolean
}

function installSearchCodeFilter(md: SearchMarkdownRenderer) {
  if (md[searchFilterInstalled]) { return }

  for (const ruleName of ['fence', 'code_block'] as const) {
    const renderRule = md.renderer.rules[ruleName]
    if (!renderRule) { continue }
    md.renderer.rules[ruleName] = (tokens, index, options, env, self) => {
      if ((env as SearchMarkdownEnvironment)[searchRenderFlag]) { return '' }
      return renderRule(tokens, index, options, env, self)
    }
  }

  // VitePress shares this renderer with page builds, so normal page envs must retain the original rules.
  md[searchFilterInstalled] = true
}

export const renderSearchMarkdown: LocalSearchRender = async (source, env, md) => {
  const searchEnvironment = env as SearchMarkdownEnvironment
  installSearchCodeFilter(md)
  searchEnvironment[searchRenderFlag] = true
  try {
    const html = await md.renderAsync(source, env)
    return env.frontmatter?.search === false ? '' : html
  }
  finally {
    delete searchEnvironment[searchRenderFlag]
  }
}

export default defineConfig({
  title: 'Varo',
  description: '面向 Vue 3 H5 与 Wevu 小程序的 Registry-first 双端移动 UI 系统。',
  base: docsBase,
  cleanUrls: true,
  lastUpdated: true,
  async buildEnd({ outDir }) {
    await cp(weappPreviewDir, join(outDir, 'weapp-preview'), { recursive: true })
  },
  markdown: {
    languages: ['bash', 'css', 'json', 'ts', 'tsx', 'vue'],
  },
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: docsAsset('/brand-assets/varo-symbol.svg') }],
    ['link', { rel: 'alternate icon', href: docsAsset('/favicon.ico') }],
    ['link', { rel: 'apple-touch-icon', href: docsAsset('/apple-touch-icon.png') }],
    ['meta', { name: 'theme-color', media: '(prefers-color-scheme: light)', content: '#f7f8fa' }],
    ['meta', { name: 'theme-color', media: '(prefers-color-scheme: dark)', content: '#0b1016' }],
  ],
  vite: {
    server: { host: 'localhost', port: docsPort, strictPort: true },
    plugins: [
      tailwindcss(),
      {
        name: 'varo-docs-weapp-preview',
        configureServer(server) {
          server.middlewares.use(`${docsBase}weapp-preview`, sirv(weappPreviewDir, { dev: true }))
        },
      },
    ],
    resolve: {
      alias: {
        '@varo-ui/ai': workspacePath('../../../packages/agent-core/src/index.ts'),
        '@varo/hooks': workspacePath('../../../packages/hooks/src/index.ts'),
        '@varo/shared': workspacePath('../../../packages/shared/src/index.ts'),
        '@varo/utils': workspacePath('../../../packages/utils/src/index.ts'),
        '@varo-ui/theme': workspacePath('../../../packages/theme/src/index.ts'),
        '@varo-ui/headless': workspacePath('../../../packages/primitives-core/src/index.ts'),
        '@varo/primitives-h5': workspacePath('../../../packages/primitives-h5/src/index.ts'),
        '@varo-ui/h5/source/style.css': workspacePath('../../../packages/ui-h5/src/style.css'),
        '@varo-ui/h5/primitives': workspacePath('../../../packages/ui-h5/src/primitives.ts'),
        '@varo-ui/h5': workspacePath('../../../packages/ui-h5/src/index.ts'),
      },
    },
  },
  themeConfig: {
    logo: {
      light: '/brand-assets/varo-lockup.svg',
      dark: '/brand-assets/varo-lockup-dark.svg',
      alt: 'Varo',
    },
    siteTitle: false,
    socialLinks: [
      { icon: 'github', link: 'https://github.com/daguanren21/Varo', ariaLabel: 'GitHub' },
    ],
    search: {
      provider: 'local',
      options: {
        _render: renderSearchMarkdown,
        detailedView: true,
        translations: {
          button: { buttonText: '搜索文档', buttonAriaLabel: '搜索文档' },
          modal: {
            displayDetails: '显示详情',
            resetButtonTitle: '清除搜索',
            backButtonTitle: '返回',
            noResultsText: '未找到相关文档',
            footer: {
              selectText: '选择',
              navigateText: '切换',
              closeText: '关闭',
            },
          },
        },
        locales: {
          en: {
            translations: {
              button: { buttonText: 'Search docs', buttonAriaLabel: 'Search documentation' },
              modal: {
                displayDetails: 'Display details',
                resetButtonTitle: 'Clear search',
                backButtonTitle: 'Back',
                noResultsText: 'No matching documentation found',
                footer: {
                  selectText: 'Select',
                  navigateText: 'Navigate',
                  closeText: 'Close',
                },
              },
            },
          },
        },
      },
    },
  },
  locales: {
    root: {
      label: '简体中文',
      lang: 'zh-CN',
      title: 'Varo',
      description: '面向 Vue 3 H5 与 Wevu 小程序的 Registry-first 双端移动 UI 系统。',
      themeConfig: {
        search: {
          provider: 'local',
          options: {
            detailedView: true,
            translations: {
              button: { buttonText: '搜索文档', buttonAriaLabel: '搜索文档' },
              modal: {
                displayDetails: '显示详情',
                resetButtonTitle: '清除搜索',
                backButtonTitle: '返回',
                noResultsText: '未找到相关文档',
                footer: {
                  selectText: '选择',
                  navigateText: '切换',
                  closeText: '关闭',
                },
              },
            },
          },
        },
        nav: [
          { text: 'Registry', link: '/guide/installation' },
          { text: '组件', link: '/components/' },
          { text: 'Blocks', link: '/blocks/build-your-own' },
          { text: 'AI Agent', link: '/ai/' },
          {
            text: '文档与资源',
            items: [
              { text: 'Primitives', link: '/primitives/' },
              { text: '跨端示例', link: '/examples/' },
              { text: '零售工程接入', link: '/guide/retail-starter' },
              { text: '商业提案（未开售）', link: '/commercial/retail-starter' },
              { text: '主题配置', link: '/guide/theme' },
              { text: '色彩系统', link: '/guide/colors' },
              { text: '国际化', link: '/guide/i18n' },
              { text: '参与贡献', link: '/guide/contributing' },
              { text: 'DeepWiki', link: 'https://deepwiki.com/daguanren21/Varo' },
            ],
          },
        ],
        sidebar: [
          {
            text: '开始使用',
            items: [
              { text: '安装指南', link: '/guide/installation' },
              { text: '自建组件库 · Registry', link: '/guide/shadcn-mode' },
              { text: '零售工程接入', link: '/guide/retail-starter' },
              { text: '主题配置', link: '/guide/theme' },
              { text: '色彩系统', link: '/guide/colors' },
              { text: '国际化配置', link: '/guide/i18n' },
            ],
          },
          {
            text: '组件文档',
            items: [
              { text: '组件总览', link: '/components/' },
              ...createComponentSidebarGroups('zh'),
            ],
          },
          {
            text: 'AI Agent 组件',
            items: [
              { text: '总览与实时演示', link: '/ai/' },
              {
                text: '对话与流式',
                collapsed: true,
                items: [
                  { text: 'AgentLoading', link: '/ai/loading' },
                  { text: 'AgentThinking', link: '/ai/thinking' },
                  { text: 'AgentMarkdown', link: '/ai/markdown' },
                  { text: 'AgentStream', link: '/ai/stream' },
                  { text: 'AgentMessage', link: '/ai/message' },
                  { text: 'AgentConversation', link: '/ai/conversation' },
                  { text: 'AgentMessageScroller', link: '/ai/message-scroller' },
                ],
              },
              {
                text: '执行与审批',
                collapsed: true,
                items: [
                  { text: 'AgentToolChip', link: '/ai/tool-chip' },
                  { text: 'AgentToolResult', link: '/ai/tool-result' },
                  { text: 'AgentTaskList', link: '/ai/task-list' },
                  { text: 'AgentActivity', link: '/ai/activity' },
                  { text: 'AgentApproval', link: '/ai/approval' },
                  { text: 'AgentToolApproval', link: '/ai/tool-approval' },
                  { text: 'AgentRecommendation', link: '/ai/recommendation' },
                  { text: 'AgentEventRenderer', link: '/ai/event-renderer' },
                ],
              },
              {
                text: '输入与操作',
                collapsed: true,
                items: [
                  { text: 'AgentRadioGroup', link: '/ai/radio-group' },
                  { text: 'AgentPromptSuggestions', link: '/ai/prompt-suggestions' },
                  { text: 'AgentComposer', link: '/ai/composer' },
                  { text: 'AgentResponseActions', link: '/ai/response-actions' },
                  { text: 'AgentSelectionActions', link: '/ai/selection-actions' },
                  { text: 'AgentCommandSearch', link: '/ai/command-search' },
                ],
              },
              {
                text: '上下文与产物',
                collapsed: true,
                items: [
                  { text: 'AgentArtifact', link: '/ai/artifact' },
                  { text: 'AgentAttachmentList', link: '/ai/attachments' },
                  { text: 'AgentSourceList', link: '/ai/sources' },
                  { text: 'AgentCitations', link: '/ai/citations' },
                  { text: 'AgentRagPipeline', link: '/ai/rag-pipeline' },
                  { text: 'AgentContextCard', link: '/ai/context-card' },
                  { text: 'A2UI 原生界面', link: '/ai/agent-a2ui' },
                  { text: 'AgentCodeBlock', link: '/ai/code-block' },
                  { text: 'AgentFileDiff', link: '/ai/file-diff' },
                  { text: 'AgentImageGeneration', link: '/ai/image-generation' },
                ],
              },
              {
                text: '数据与工作区',
                collapsed: true,
                items: [
                  { text: 'AgentSidebar', link: '/ai/sidebar' },
                  { text: 'AgentInsightCard', link: '/ai/insight-card' },
                  { text: 'AgentDiffTable', link: '/ai/diff-table' },
                  { text: 'AgentRecordsTable', link: '/ai/records-table' },
                  { text: 'AgentFilterTable', link: '/ai/filter-table' },
                  { text: 'AgentFlowchart', link: '/ai/flowchart' },
                  { text: 'AgentFineTune', link: '/ai/fine-tune' },
                  { text: 'AgentChat Block', link: '/ai/agent-chat' },
                  { text: 'AgentWorkspace Block', link: '/ai/agent-workspace' },
                  { text: 'AgentSourceChat Block', link: '/ai/agent-source-chat' },
                  { text: 'AgentActivity Block', link: '/ai/agent-activity-block' },
                  { text: 'Agent Decision Card', link: '/ai/agent-decision' },
                  { text: 'Agent Inbox Block', link: '/ai/agent-inbox' },
                  { text: 'Model Compare', link: '/ai/agent-model-compare' },
                  { text: 'Attachment Composer', link: '/ai/agent-attachment-composer' },
                  { text: 'Context Meter 上下文用量', link: '/ai/agent-context-meter' },
                  { text: 'Run Controls 队列与运行控制', link: '/ai/agent-run-controls' },
                  { text: 'Slash Commands 快捷命令', link: '/ai/agent-slash-commands' },
                  { text: 'Voice Note 语音便签', link: '/ai/agent-voice-note' },
                  { text: 'Run Tree 执行树', link: '/ai/agent-run-tree' },
                  { text: 'Checkpoint 检查点', link: '/ai/agent-checkpoint' },
                  { text: 'Away Summary 离开摘要', link: '/ai/agent-away-summary' },
                  { text: 'Task Center 任务中心', link: '/ai/agent-task-center' },
                  { text: 'Artifact Review 产物审阅', link: '/ai/agent-artifact-review' },
                  { text: 'Artifact Workspace 产物工作台', link: '/ai/agent-artifact-workspace' },
                  { text: 'Memory Panel 记忆管理', link: '/ai/agent-memory-panel' },
                  { text: 'Side Question 独立提问', link: '/ai/agent-side-question' },
                  { text: 'Generative UI 生成式界面', link: '/ai/agent-generative-ui' },
                ],
              },
            ],
          },
          {
            text: 'Primitives',
            items: [
              { text: '总览', link: '/primitives/' },
              {
                text: '基础控件',
                collapsed: false,
                items: [
                  { text: 'Button', link: '/primitives/button' },
                  { text: 'Input', link: '/primitives/input' },
                ],
              },
              {
                text: '选择与切换',
                collapsed: false,
                items: [
                  { text: 'Number Field', link: '/primitives/number-field' },
                  { text: 'Checkbox', link: '/primitives/checkbox' },
                  { text: 'Radio Group', link: '/primitives/radio-group' },
                  { text: 'Switch', link: '/primitives/switch' },
                  { text: 'Tabs', link: '/primitives/tabs' },
                  { text: 'Select', link: '/primitives/select' },
                ],
              },
              {
                text: '内容与布局',
                collapsed: false,
                items: [
                  { text: 'Image', link: '/primitives/image' },
                  { text: 'Cell', link: '/primitives/cell' },
                  { text: 'Sticky', link: '/primitives/sticky' },
                ],
              },
              {
                text: '展开与轻浮层',
                collapsed: false,
                items: [
                  { text: 'Collapsible', link: '/primitives/collapsible' },
                  { text: 'Accordion', link: '/primitives/accordion' },
                  { text: 'Popover', link: '/primitives/popover' },
                ],
              },
              {
                text: '遮罩与弹层',
                collapsed: false,
                items: [
                  { text: 'Dialog', link: '/primitives/dialog' },
                  { text: 'Overlay', link: '/primitives/overlay' },
                  { text: 'Popup', link: '/primitives/popup' },
                ],
              },
            ],
          },
          {
            text: 'Blocks',
            items: [
              { text: '构建你自己的 Block', link: '/blocks/build-your-own' },
              { text: 'Profile Edit', link: '/blocks/profile-edit' },
              { text: 'Order Filter', link: '/blocks/order-filter' },
              { text: 'Agent Chat', link: '/ai/' },
              { text: '零售工具 Blocks', link: '/blocks/retail-tools' },
              { text: '应用工作流 Blocks', link: '/blocks/application-blocks' },
              { text: 'Marketing Blocks', link: '/blocks/marketing-blocks' },
              { text: 'Mobile Operations', link: '/blocks/mobile-operations' },
              { text: 'Data Workspace', link: '/blocks/data-workspace' },
            ],
          },
          {
            text: '示例',
            items: [{ text: '跨端演示', link: '/examples/' }],
          },
          {
            text: '商业提案',
            items: [{ text: '零售前端模板（未开售）', link: '/commercial/retail-starter' }],
          },
          {
            text: '社区',
            items: [{ text: '如何贡献', link: '/guide/contributing' }],
          },
        ],
        outline: { level: [2, 3], label: '本页导航' },
        docFooter: { prev: '上一页', next: '下一页' },
        darkModeSwitchLabel: '外观',
        sidebarMenuLabel: '菜单',
        returnToTopLabel: '返回顶部',
      },
    },
    en: {
      label: 'English',
      lang: 'en-US',
      title: 'Varo',
      description: 'A Registry-first mobile UI system for Vue 3 H5 and Wevu mini programs.',
      themeConfig: {
        search: {
          provider: 'local',
          options: {
            detailedView: true,
            translations: {
              button: { buttonText: 'Search docs', buttonAriaLabel: 'Search documentation' },
              modal: {
                displayDetails: 'Display details',
                resetButtonTitle: 'Clear search',
                backButtonTitle: 'Back',
                noResultsText: 'No matching documentation found',
                footer: {
                  selectText: 'Select',
                  navigateText: 'Navigate',
                  closeText: 'Close',
                },
              },
            },
          },
        },
        nav: [
          { text: 'Registry', link: '/en/guide/installation' },
          { text: 'Components', link: '/en/components/' },
          { text: 'Blocks', link: '/en/blocks/build-your-own' },
          { text: 'AI Agent', link: '/en/ai/' },
          {
            text: 'Docs',
            items: [
              { text: 'Primitives', link: '/en/primitives/' },
              { text: 'Cross-platform Examples', link: '/en/examples/' },
              { text: 'Retail Starter integration', link: '/en/guide/retail-starter' },
              { text: 'Commercial proposal (not on sale)', link: '/en/commercial/retail-starter' },
              { text: 'Theme', link: '/en/guide/theme' },
              { text: 'Color System', link: '/en/guide/colors' },
              { text: 'Internationalization', link: '/en/guide/i18n' },
              { text: 'Contributing', link: '/en/guide/contributing' },
              { text: 'DeepWiki', link: 'https://deepwiki.com/daguanren21/Varo' },
            ],
          },
        ],
        sidebar: [
          {
            text: 'Getting Started',
            items: [
              { text: 'Installation', link: '/en/guide/installation' },
              { text: 'Build your own UI kit', link: '/en/guide/shadcn-mode' },
              { text: 'Retail Starter integration', link: '/en/guide/retail-starter' },
              { text: 'Theme', link: '/en/guide/theme' },
              { text: 'Color System', link: '/en/guide/colors' },
              { text: 'Internationalization', link: '/en/guide/i18n' },
            ],
          },
          {
            text: 'Components',
            items: [
              { text: 'Overview', link: '/en/components/' },
              ...createComponentSidebarGroups('en'),
            ],
          },
          {
            text: 'AI Agent Components',
            items: [
              { text: 'Overview and Live Demo', link: '/en/ai/' },
              {
                text: 'Conversation and Streaming',
                collapsed: true,
                items: [
                  { text: 'AgentLoading', link: '/en/ai/loading' },
                  { text: 'AgentThinking', link: '/en/ai/thinking' },
                  { text: 'AgentMarkdown', link: '/en/ai/markdown' },
                  { text: 'AgentStream', link: '/en/ai/stream' },
                  { text: 'AgentMessage', link: '/en/ai/message' },
                  { text: 'AgentConversation', link: '/en/ai/conversation' },
                  { text: 'AgentMessageScroller', link: '/en/ai/message-scroller' },
                ],
              },
              {
                text: 'Execution and Approval',
                collapsed: true,
                items: [
                  { text: 'AgentToolChip', link: '/en/ai/tool-chip' },
                  { text: 'AgentToolResult', link: '/en/ai/tool-result' },
                  { text: 'AgentTaskList', link: '/en/ai/task-list' },
                  { text: 'AgentActivity', link: '/en/ai/activity' },
                  { text: 'AgentApproval', link: '/en/ai/approval' },
                  { text: 'AgentToolApproval', link: '/en/ai/tool-approval' },
                  { text: 'AgentRecommendation', link: '/en/ai/recommendation' },
                  { text: 'AgentEventRenderer', link: '/en/ai/event-renderer' },
                ],
              },
              {
                text: 'Prompt and Actions',
                collapsed: true,
                items: [
                  { text: 'AgentRadioGroup', link: '/en/ai/radio-group' },
                  { text: 'AgentPromptSuggestions', link: '/en/ai/prompt-suggestions' },
                  { text: 'AgentComposer', link: '/en/ai/composer' },
                  { text: 'AgentResponseActions', link: '/en/ai/response-actions' },
                  { text: 'AgentSelectionActions', link: '/en/ai/selection-actions' },
                  { text: 'AgentCommandSearch', link: '/en/ai/command-search' },
                ],
              },
              {
                text: 'Context and Artifacts',
                collapsed: true,
                items: [
                  { text: 'AgentArtifact', link: '/en/ai/artifact' },
                  { text: 'AgentAttachmentList', link: '/en/ai/attachments' },
                  { text: 'AgentSourceList', link: '/en/ai/sources' },
                  { text: 'AgentCitations', link: '/en/ai/citations' },
                  { text: 'AgentRagPipeline', link: '/en/ai/rag-pipeline' },
                  { text: 'AgentContextCard', link: '/en/ai/context-card' },
                  { text: 'Native A2UI surfaces', link: '/en/ai/agent-a2ui' },
                  { text: 'AgentCodeBlock', link: '/en/ai/code-block' },
                  { text: 'AgentFileDiff', link: '/en/ai/file-diff' },
                  { text: 'AgentImageGeneration', link: '/en/ai/image-generation' },
                ],
              },
              {
                text: 'Data and Workspace',
                collapsed: true,
                items: [
                  { text: 'AgentSidebar', link: '/en/ai/sidebar' },
                  { text: 'AgentInsightCard', link: '/en/ai/insight-card' },
                  { text: 'AgentDiffTable', link: '/en/ai/diff-table' },
                  { text: 'AgentRecordsTable', link: '/en/ai/records-table' },
                  { text: 'AgentFilterTable', link: '/en/ai/filter-table' },
                  { text: 'AgentFlowchart', link: '/en/ai/flowchart' },
                  { text: 'AgentFineTune', link: '/en/ai/fine-tune' },
                  { text: 'AgentChat Block', link: '/en/ai/agent-chat' },
                  { text: 'AgentWorkspace Block', link: '/en/ai/agent-workspace' },
                  { text: 'AgentSourceChat Block', link: '/en/ai/agent-source-chat' },
                  { text: 'AgentActivity Block', link: '/en/ai/agent-activity-block' },
                  { text: 'Agent Decision Card', link: '/en/ai/agent-decision' },
                  { text: 'Agent Inbox Block', link: '/en/ai/agent-inbox' },
                  { text: 'Model Compare', link: '/en/ai/agent-model-compare' },
                  { text: 'Attachment Composer', link: '/en/ai/agent-attachment-composer' },
                  { text: 'Context Meter', link: '/en/ai/agent-context-meter' },
                  { text: 'Queue and Run Controls', link: '/en/ai/agent-run-controls' },
                  { text: 'Slash Commands', link: '/en/ai/agent-slash-commands' },
                  { text: 'Voice Note', link: '/en/ai/agent-voice-note' },
                  { text: 'Run Tree', link: '/en/ai/agent-run-tree' },
                  { text: 'Checkpoint', link: '/en/ai/agent-checkpoint' },
                  { text: 'Away Summary', link: '/en/ai/agent-away-summary' },
                  { text: 'Task Center Block', link: '/en/ai/agent-task-center' },
                  { text: 'Artifact Review', link: '/en/ai/agent-artifact-review' },
                  { text: 'Artifact Workspace Block', link: '/en/ai/agent-artifact-workspace' },
                  { text: 'Memory Panel', link: '/en/ai/agent-memory-panel' },
                  { text: 'Side Question Block', link: '/en/ai/agent-side-question' },
                  { text: 'Generative UI', link: '/en/ai/agent-generative-ui' },
                ],
              },
            ],
          },
          {
            text: 'Primitives',
            items: [
              { text: 'Overview', link: '/en/primitives/' },
              {
                text: 'Foundation',
                collapsed: false,
                items: [
                  { text: 'Button', link: '/en/primitives/button' },
                  { text: 'Input', link: '/en/primitives/input' },
                ],
              },
              {
                text: 'Selection & Toggle',
                collapsed: false,
                items: [
                  { text: 'Number Field', link: '/en/primitives/number-field' },
                  { text: 'Checkbox', link: '/en/primitives/checkbox' },
                  { text: 'Radio Group', link: '/en/primitives/radio-group' },
                  { text: 'Switch', link: '/en/primitives/switch' },
                  { text: 'Tabs', link: '/en/primitives/tabs' },
                  { text: 'Select', link: '/en/primitives/select' },
                ],
              },
              {
                text: 'Content & Layout',
                collapsed: false,
                items: [
                  { text: 'Image', link: '/en/primitives/image' },
                  { text: 'Cell', link: '/en/primitives/cell' },
                  { text: 'Sticky', link: '/en/primitives/sticky' },
                ],
              },
              {
                text: 'Disclosure & Floating',
                collapsed: false,
                items: [
                  { text: 'Collapsible', link: '/en/primitives/collapsible' },
                  { text: 'Accordion', link: '/en/primitives/accordion' },
                  { text: 'Popover', link: '/en/primitives/popover' },
                ],
              },
              {
                text: 'Layers',
                collapsed: false,
                items: [
                  { text: 'Dialog', link: '/en/primitives/dialog' },
                  { text: 'Overlay', link: '/en/primitives/overlay' },
                  { text: 'Popup', link: '/en/primitives/popup' },
                ],
              },
            ],
          },
          {
            text: 'Blocks',
            items: [
              { text: 'Build Your Own Block', link: '/en/blocks/build-your-own' },
              { text: 'Profile Edit', link: '/en/blocks/profile-edit' },
              { text: 'Order Filter', link: '/en/blocks/order-filter' },
              { text: 'Agent Chat', link: '/en/ai/' },
              { text: 'Retail Tools Blocks', link: '/en/blocks/retail-tools' },
              { text: 'Application Workflow Blocks', link: '/en/blocks/application-blocks' },
              { text: 'Marketing Blocks', link: '/en/blocks/marketing-blocks' },
              { text: 'Mobile Operations', link: '/en/blocks/mobile-operations' },
              { text: 'Data Workspace', link: '/en/blocks/data-workspace' },
            ],
          },
          {
            text: 'Examples',
            items: [{ text: 'Cross-platform Demo', link: '/en/examples/' }],
          },
          {
            text: 'Commercial proposal',
            items: [{ text: 'Retail Starter (not on sale)', link: '/en/commercial/retail-starter' }],
          },
          {
            text: 'Community',
            items: [{ text: 'Contributing', link: '/en/guide/contributing' }],
          },
        ],
        outline: { level: [2, 3], label: 'On this page' },
        docFooter: { prev: 'Previous page', next: 'Next page' },
        darkModeSwitchLabel: 'Appearance',
        sidebarMenuLabel: 'Menu',
        returnToTopLabel: 'Back to top',
      },
    },
  },
})

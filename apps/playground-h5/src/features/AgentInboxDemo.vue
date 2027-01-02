<script setup lang="ts">
import type { AgentDecision, AgentDecisionIntent } from '../components/agent-ui/agent-decision.types'
import type { AgentInboxTask } from '../components/blocks/agent-inbox.types'
import { computed, ref, shallowRef, watch } from 'vue'
import { decisionAnswerLabel, decisionSubmission, isDecisionAnswered } from '../components/agent-ui/agent-decision.types'
import AgentDecisionCard from '../components/agent-ui/AgentDecisionCard.vue'
import AgentInbox from '../components/blocks/agent-inbox.vue'
import { VButton } from '../components/ui/button'

const decision = shallowRef<AgentDecision>({
  id: 'format',
  title: '报告使用什么格式？',
  allowCustom: true,
  status: 'pending',
  description: '选择输出形式。回答只更新当前页面中的本地任务。',
  options: [{ id: 'checklist', label: '核对清单', recommended: true }, { id: 'summary', label: '简短摘要' }],
})
const questions = shallowRef<AgentDecision[]>([
  {
    id: 'sections',
    title: '报告需要哪些内容？',
    multiple: true,
    status: 'pending',
    options: [
      { id: 'overview', label: '项目概况', recommended: true },
      { id: 'risks', label: '风险清单' },
      { id: 'archive', label: '历史档案', disabled: true },
    ],
  },
  {
    id: 'audience',
    title: '主要读者是谁？',
    allowCustom: true,
    status: 'pending',
    options: [{ id: 'team', label: '项目组' }, { id: 'reviewers', label: '评审组' }],
  },
])
const sources = ['申请记录', '核验清单']
const tasks = shallowRef<AgentInboxTask[]>([
  { id: 'format', title: '确认报告格式', detail: '等待你选择报告的输出形式。', status: 'needs-input' },
  { id: 'sources', title: '汇总本地来源', detail: '上次读取没有完成。可重新读取此页的示例资料。', status: 'failed', retryable: true },
  { id: 'outline', title: '准备报告提纲', detail: '提纲已包含目的、依据和结论三部分。', status: 'completed' },
])
const showFlow = shallowRef(false)
const visibleTasks = computed<AgentInboxTask[]>(() => {
  if (!showFlow.value) { return tasks.value }
  const accepted = questions.value.filter(isDecisionAnswered)
  return [
    {
      id: 'preferences',
      title: '补充报告要求',
      summary: accepted.length ? `已选择：${accepted.map(decisionAnswerLabel).join('；')}` : '选择报告内容和主要读者。',
      status: accepted.length === questions.value.length ? 'completed' : 'needs-input',
    },
    {
      id: 'publish',
      title: '发布报告',
      status: 'needs-approval',
      summary: '拟向评审组分享报告，仅供查看。',
      detail: '范围：评审组的所有成员。查看不会批准或发送报告。',
    },
  ]
})
const activeId = shallowRef('')
const active = computed(() => visibleTasks.value.find(task => task.id === activeId.value))
const demo = ref<HTMLElement>()
watch(activeId, (id, previous) => {
  const target = id ? '[data-agent-inbox-demo="task"] h3' : `[data-inbox-task="${previous}"] button`
  demo.value?.querySelector<HTMLElement>(target)?.focus()
}, { flush: 'post' })

function openTask(id: string) {
  if (!activeId.value && visibleTasks.value.some(task => task.id === id && !task.disabled)) { activeId.value = id }
}

function retryTask(id: string) {
  if (activeId.value || showFlow.value) { return }
  const task = tasks.value.find(task => task.id === id)
  if (id !== 'sources' || task?.status !== 'failed' || !task.retryable || task.disabled) { return }
  const detail = `已汇总 ${sources.length} 条资料：${sources.join('、')}。`
  tasks.value = tasks.value.map(item => item.id === id ? { ...item, status: 'completed', detail, retryable: false } : item)
}

function answerDecision(intent: AgentDecisionIntent) {
  const task = active.value
  if (!task || task.disabled || task.status !== 'needs-input') { return }
  const current = task.id === 'preferences' ? questions.value.find(item => !isDecisionAnswered(item)) : decision.value
  if (!current || current.id !== intent.decisionId) { return }
  const answer = decisionSubmission(current, intent.answer)
  if (!answer) { return }
  const accepted: AgentDecision = { ...current, status: 'answered', answer }
  if (task.id === 'preferences') {
    questions.value = questions.value.map(item => item.id === current.id ? accepted : item)
    return
  }
  if (task.id !== current.id) { return }
  if (answer.kind === 'text' && answer.text.length > 120) {
    decision.value = { ...current, status: 'error', error: '请将格式说明控制在 120 字以内。' }
    return
  }
  decision.value = accepted
  const detail = `已选择：${decisionAnswerLabel(accepted)}。`
  tasks.value = tasks.value.map(item => item.id === task.id ? { ...item, status: 'completed', detail } : item)
}
</script>

<template>
  <section id="agent-inbox-demo" ref="demo" class="mx-auto box-border grid min-h-screen w-full max-w-2xl min-w-0 grid-cols-1 content-start gap-3 bg-[var(--varo-ui-bg)] p-3 pb-[calc(env(safe-area-inset-bottom)+12px)] text-sm text-[var(--varo-ui-text)]" aria-label="Agent 任务收件箱">
    <header class="flex min-w-0 flex-wrap items-center justify-between gap-x-2 rounded-xl bg-[var(--varo-ui-surface)] pr-1 pl-3">
      <h2 class="m-0 py-2 text-sm font-semibold">
        Agent 任务收件箱
      </h2>
      <VButton v-if="active" variant="text" class="!min-h-10 !px-2" @click="activeId = ''">
        返回任务列表
      </VButton>
      <VButton v-else variant="text" class="!min-h-10 !px-2" @click="showFlow = !showFlow">
        {{ showFlow ? '返回基础任务' : '连续问答与审批' }}
      </VButton>
    </header>
    <div v-if="active" class="grid min-w-0 grid-cols-1 gap-3 [overflow-wrap:anywhere]" data-agent-inbox-demo="task">
      <h3 class="m-0 text-base font-semibold" tabindex="-1">
        {{ active.title }}
      </h3>
      <AgentDecisionCard v-if="active.id === decision.id" :decision="decision" @answer="answerDecision" />
      <AgentDecisionCard v-else-if="active.id === 'preferences'" :decision="questions" @answer="answerDecision" />
      <p v-else class="m-0 min-w-0 rounded-r-xl border-l-2 border-[var(--varo-ui-primary-text)] bg-[var(--varo-ui-primary-soft)] p-3 leading-[22px] whitespace-pre-wrap">
        {{ active.detail }}
      </p>
    </div>
    <AgentInbox v-else :key="Number(showFlow)" :tasks="visibleTasks" @open="openTask" @retry="retryTask" />
    <p class="m-0 text-xs leading-[18px] text-[var(--varo-ui-text-regular)]">
      本地演示。页面持有任务与结果；组件只发出打开、重试或回答请求。
    </p>
  </section>
</template>

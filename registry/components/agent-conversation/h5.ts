import type { ChatClientSnapshot, UIMessage } from '@tanstack/ai-client'
import type { PropType } from 'vue'
import type { ClassValue } from '../../lib/cn'
import type { AgentApprovalPreview, AgentRenderedMessage } from './presentation'
import type { AgentChoice, AgentConversationEntry, AgentPartStatus, AgentStreamStatus, AgentToolPart, AgentTraceStep } from './types'
import { computed, defineComponent, h, nextTick, onBeforeUnmount, onMounted, shallowRef, useId, watch } from 'vue'
import { cn } from '../../lib/cn'
import { AgentMarkdown } from './AgentMarkdown'
import { agentApprovalChoiceAllowed, agentApprovalPreviewRows, agentCanResolveApproval, agentCanRetryInterrupts, agentConversationProjection, agentInputBlocked, agentPartStatusLabels, agentSnapshotProjection, agentStreamIsFinal, agentStreamNotice, agentToolOutcomeLabels, agentTraceDetail, agentTraceDuration } from './presentation'
import '../../styles/varo.css'
import '../../styles/varo-agent.css'
import './agent-conversation.css'
import './agent-markdown.css'

export { AgentMarkdown }
export type { AgentChoice, AgentConversationEntry, AgentConversationMessage, AgentTraceStep } from './types'
export type { AgentPartStatus, AgentStreamStatus, AgentToolPart } from './types'

const quietButton = 'inline-flex min-h-10 items-center justify-center rounded-xl border border-[var(--varo-agent-border)] bg-[var(--varo-agent-surface)] px-3 text-xs font-bold text-[var(--varo-agent-foreground)] transition-colors hover:bg-[var(--varo-agent-surface-strong)] disabled:cursor-not-allowed disabled:opacity-45'
function partMark(status: AgentPartStatus) {
  if (status === 'completed') { return 'bg-[var(--varo-agent-success)]' }
  if (status === 'failed') { return 'bg-[var(--varo-agent-danger)]' }
  if (status === 'running') { return 'agent-ui__pulse bg-[var(--varo-agent-primary)]' }
  return 'bg-[var(--varo-agent-border-strong)]'
}
export const AgentLoading = defineComponent({
  name: 'AgentLoading',
  props: {
    active: { type: Boolean, default: true },
    label: { type: String, default: 'Agent 正在处理' },
    startedAt: Number,
    variant: { type: String as PropType<'dots' | 'grid' | 'orbit'>, default: 'grid' },
  },
  setup(props) {
    const elapsed = shallowRef(0)
    const mountedAt = Date.now()
    const pixels = computed(() => Array.from({ length: props.variant === 'grid' ? 9 : 3 }, (_, index) => index + 1))
    let timer: ReturnType<typeof setInterval> | undefined
    const update = () => {
      const startedAt = props.startedAt ?? mountedAt
      elapsed.value = Math.max(0, (Date.now() - startedAt) / 1000)
    }
    const stop = () => {
      clearInterval(timer)
      timer = undefined
    }
    const start = () => {
      if (timer || !props.active) { return }
      update()
      timer = setInterval(update, 100)
    }
    watch(() => props.active, active => (active ? start() : stop()))
    onMounted(start)
    onBeforeUnmount(stop)

    return () => h('div', { 'class': 'agent-loading flex min-h-12 items-center gap-3 text-[var(--varo-agent-foreground)]', 'data-active': String(props.active), 'role': 'status' }, [
      props.variant === 'orbit'
        ? h('span', { 'class': 'agent-loading__orbit relative h-[30px] w-[30px] flex-none rounded-full border border-[var(--varo-agent-border-strong)]', 'aria-hidden': 'true' }, [
            h('i', { class: 'agent-loading__orbit-dot absolute left-1/2 top-[-2px] h-2 w-2 -translate-x-1/2 rounded-full bg-[var(--varo-agent-primary)]' }),
          ])
        : h('span', {
            'class': props.variant === 'dots'
              ? 'flex h-5 w-[30px] flex-none items-center gap-1 bg-transparent'
              : 'box-border grid h-[30px] w-[30px] flex-none grid-cols-3 grid-rows-3 gap-[3px] rounded-[10px] bg-[var(--varo-agent-fill)] p-1',
            'aria-hidden': 'true',
          }, pixels.value.map(index => h('i', {
            class: ['agent-loading__pixel block flex-none bg-[var(--varo-agent-primary)] opacity-20', props.variant === 'dots' ? 'h-1.5 w-1.5 rounded-full' : 'h-full w-full rounded-sm'],
            style: { animationDelay: `${index * 45}ms` },
          }))),
      h('span', { class: 'flex min-w-0 flex-1 items-baseline justify-between gap-3' }, [
        h('span', { class: 'min-w-0 truncate text-[13px] font-semibold' }, props.label),
        h('span', { class: 'flex-none text-[12px] tabular-nums text-[var(--varo-agent-muted)]' }, `${elapsed.value.toFixed(1)}s`),
      ]),
    ])
  },
})

export const AgentMessage = defineComponent({
  name: 'AgentMessage',
  props: {
    label: String,
    role: { type: String as PropType<'assistant' | 'system' | 'user'>, default: 'assistant' },
    timestamp: String,
  },
  setup(props, { slots }) {
    return () => h('article', {
      'class': ['agent-message flex w-full min-w-0 items-start gap-2.5', props.role === 'user' && 'justify-end'],
      'data-role': props.role,
    }, [
      props.role !== 'user' ? h('span', { 'class': 'grid h-7 w-7 flex-none place-items-center rounded-[9px] bg-[var(--varo-agent-primary-soft)] text-xs font-bold text-[var(--varo-ui-primary-text)]', 'aria-hidden': 'true' }, 'V') : null,
      h('div', { class: ['agent-message__column grid min-w-0 max-w-[85%] grid-cols-1 gap-1', props.role === 'user' && 'justify-items-end'] }, [
        props.label || props.timestamp
          ? h('header', { class: 'flex w-full min-w-0 flex-wrap items-center justify-between gap-1 px-1 text-xs text-[var(--varo-agent-text)] [overflow-wrap:anywhere]' }, [
              h('span', props.label || (props.role === 'assistant' ? 'Varo Agent' : props.role === 'user' ? '你' : '系统')),
              props.timestamp ? h('time', props.timestamp) : null,
            ])
          : null,
        h('div', {
          class: [
            'min-w-11 max-w-full border px-3.5 py-2.5 text-sm leading-[22px] [overflow-wrap:anywhere]',
            props.role === 'user'
              ? 'rounded-[14px_4px_14px_14px] border-transparent bg-[var(--varo-agent-primary-soft)] text-[var(--varo-agent-foreground)]'
              : props.role === 'system'
                ? 'rounded-[4px_16px_16px_16px] border-dashed border-[var(--varo-agent-border)] bg-[var(--varo-agent-surface-strong)] text-[var(--varo-agent-foreground)]'
                : 'rounded-[4px_14px_14px_14px] border-transparent bg-[var(--varo-agent-fill)] text-[var(--varo-agent-foreground)]',
          ],
        }, slots.default?.()),
      ]),
    ])
  },
})

export const AgentThinking = defineComponent({
  name: 'AgentThinking',
  props: {
    className: { type: [String, Array, Object] as PropType<ClassValue>, default: undefined },
    defaultExpandedIds: { type: Array as PropType<string[]>, default: () => [] },
    expandable: { type: Boolean, default: false },
    expandedIds: { type: Array as PropType<string[]>, default: undefined },
    defaultOpen: { type: Boolean, default: false },
    label: { type: String, default: 'Agent 执行轨迹' },
    open: { type: Boolean as PropType<boolean | undefined>, default: undefined },
    steps: { type: Array as PropType<AgentTraceStep[]>, default: () => [] },
  },
  emits: {
    'update:open': (_value: boolean) => true,
    'update:expandedIds': (_value: string[]) => true,
  },
  setup(props, { emit }) {
    const disclosureId = `agent-thinking-${useId()}`
    const localExpandedIds = shallowRef([...props.defaultExpandedIds])
    const expandedIds = computed(() => props.expandedIds ?? localExpandedIds.value)
    watch(() => props.steps.map(step => step.id), (ids) => {
      localExpandedIds.value = localExpandedIds.value.filter(id => ids.includes(id))
    }, { immediate: true })
    function toggleStep(step: AgentTraceStep) {
      if (!props.expandable || !agentTraceDetail(step)) { return }
      const next = expandedIds.value.includes(step.id)
        ? expandedIds.value.filter(id => id !== step.id)
        : [...expandedIds.value, step.id]
      if (props.expandedIds == null) { localExpandedIds.value = next }
      emit('update:expandedIds', next)
    }
    const localOpen = shallowRef(props.defaultOpen)
    const currentOpen = computed(() => props.open ?? localOpen.value)
    const completed = computed(() => props.steps.filter(step => step.status === 'completed').length)

    return () => h('section', {
      'class': cn('agent-thinking overflow-hidden rounded-2xl border border-[var(--varo-agent-border)] bg-[var(--varo-agent-surface)] shadow-sm', props.className),
      'data-open': String(currentOpen.value),
    }, [
      h('button', {
        'aria-expanded': String(currentOpen.value),
        'class': 'agent-thinking__trigger',
        'type': 'button',
        'onClick': () => {
          const open = !currentOpen.value
          if (props.open === undefined) { localOpen.value = open }
          emit('update:open', open)
        },
      }, [
        h('span', { 'class': 'agent-thinking__icon', 'aria-hidden': 'true' }, [
          h('svg', {
            'viewBox': '0 0 24 24',
            'fill': 'none',
            'stroke': 'currentColor',
            'stroke-width': '1.8',
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round',
          }, [
            h('path', { d: 'M12 3l1.45 3.75a3 3 0 0 0 1.8 1.8L19 10l-3.75 1.45a3 3 0 0 0-1.8 1.8L12 17l-1.45-3.75a3 3 0 0 0-1.8-1.8L5 10l3.75-1.45a3 3 0 0 0 1.8-1.8L12 3Z' }),
            h('path', { d: 'M5 3v4M3 5h4M19 17v4M17 19h4' }),
          ]),
        ]),
        h('span', { class: 'agent-thinking__copy' }, [
          h('strong', { class: 'agent-thinking__title' }, props.label),
          h('small', { class: 'agent-thinking__summary' }, `${completed.value}/${props.steps.length} 已完成`),
        ]),
        h('svg', {
          'class': 'agent-thinking__chevron',
          'viewBox': '0 0 24 24',
          'fill': 'none',
          'stroke': 'currentColor',
          'stroke-width': '2',
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
          'aria-hidden': 'true',
        }, [
          h('path', { d: 'm6 9 6 6 6-6' }),
        ]),
      ]),
      currentOpen.value
        ? h('div', { class: 'agent-thinking__body' }, props.steps.map((step) => {
            const detail = agentTraceDetail(step)
            const expandable = props.expandable && !!detail
            const expanded = expandedIds.value.includes(step.id)
            const detailId = `${disclosureId}-${encodeURIComponent(step.id)}`
            return h('article', {
              'class': 'agent-thinking__step',
              'data-status': step.status,
              'key': step.id,
            }, [
              h('span', { 'class': ['agent-thinking__dot', partMark(step.status)], 'aria-hidden': 'true' }),
              h('span', { class: 'agent-thinking__step-copy' }, [
                h(expandable ? 'button' : 'span', {
                  'class': ['agent-thinking__step-header', expandable && 'agent-thinking__step-trigger'],
                  'type': expandable ? 'button' : undefined,
                  'aria-expanded': expandable ? String(expanded) : undefined,
                  'aria-controls': expandable ? detailId : undefined,
                  'onClick': expandable ? () => toggleStep(step) : undefined,
                }, [
                  h('strong', step.title),
                  h('span', { class: 'agent-thinking__step-meta' }, [
                    props.expandable ? h('small', agentPartStatusLabels[step.status]) : null,
                    agentTraceDuration(step) ? h('small', agentTraceDuration(step)) : null,
                    expandable
                      ? h('svg', {
                          'class': ['agent-thinking__row-chevron', expanded && 'is-open'],
                          'viewBox': '0 0 24 24',
                          'fill': 'none',
                          'stroke': 'currentColor',
                          'stroke-width': '2',
                          'aria-hidden': 'true',
                        }, [h('path', { d: 'm6 9 6 6 6-6' })])
                      : null,
                  ]),
                ]),
                detail ? h('small', { id: detailId, class: 'agent-thinking__detail', hidden: expandable && !expanded }, detail) : null,
              ]),
            ])
          }))
        : null,
    ])
  },
})

export const AgentToolChip = defineComponent({
  name: 'AgentToolChip',
  props: {
    compact: Boolean,
    tool: { type: Object as PropType<AgentToolPart>, required: true },
  },
  setup(props) {
    return () => h('span', { 'class': 'agent-tool inline-flex max-w-full items-center gap-2 rounded-xl border border-[var(--varo-agent-border)] bg-[var(--varo-agent-surface)] px-2.5 py-1.5', 'data-status': props.tool.status }, [
      h('i', { class: ['h-2 w-2 flex-none rounded-full', partMark(props.tool.outcome ? 'waiting' : props.tool.status)] }),
      h('span', { class: 'grid min-w-0' }, [
        h('strong', { class: 'truncate text-[12px] text-[var(--varo-agent-foreground)]' }, props.tool.name),
        props.tool.summary && !props.compact ? h('small', { class: 'whitespace-pre-wrap break-words text-[11px] text-[var(--varo-agent-muted)]' }, props.tool.summary) : null,
        !props.compact ? h('small', { class: 'text-[11px] text-[var(--varo-agent-muted)]' }, props.tool.outcome ? agentToolOutcomeLabels[props.tool.outcome] : agentPartStatusLabels[props.tool.status]) : null,
      ]),
    ])
  },
})
export const AgentApproval = defineComponent({
  name: 'AgentApproval',
  props: {
    approveText: { type: String, default: '确认' },
    choices: { type: Array as PropType<AgentChoice[]>, default: () => [] },
    defaultValue: { type: String, default: '' },
    description: String,
    disabled: Boolean,
    preview: Object as PropType<AgentApprovalPreview>,
    rejectText: { type: String, default: '拒绝' },
    statusText: { type: String, default: '需要你的确认' },
    title: { type: String, required: true },
    value: String,
    warning: String,
  },
  emits: {
    'approve': (_value: string) => true,
    'reject': () => true,
    'update:value': (_value: string) => true,
  },
  setup(props, { emit, slots }) {
    const previewRows = computed(() => agentApprovalPreviewRows(props.preview))
    const internalValue = shallowRef(props.value ?? props.defaultValue)
    const currentValue = computed(() => props.value ?? internalValue.value)
    const canApprove = computed(() => !props.disabled && agentApprovalChoiceAllowed(props.choices, currentValue.value))
    const groupName = useId()
    function select(value: string, event: Event) {
      if (props.value != null) {
        // Native radios switch before change fires. The host may decline the new selection.
        const group = (event.currentTarget as HTMLInputElement).closest('.agent-approval__choices')
        group?.querySelectorAll('input').forEach((radio) => { radio.checked = radio.value === props.value })
      }
      if (props.disabled || value === currentValue.value || !props.choices.length || !agentApprovalChoiceAllowed(props.choices, value)) { return }
      if (props.value == null) { internalValue.value = value }
      emit('update:value', value)
    }
    return () => h('section', { 'class': 'agent-approval', 'role': 'group', 'aria-label': props.title }, [
      h('header', { class: 'agent-approval__header' }, [
        h('span', { 'class': 'agent-approval__icon', 'aria-hidden': 'true' }, [
          h('svg', {
            'fill': 'none',
            'stroke': 'currentColor',
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round',
            'stroke-width': 1.8,
            'viewBox': '0 0 24 24',
          }, [
            h('path', { d: 'm12 3-7 3v5c0 4.6 3 8.6 7 10 4-1.4 7-5.4 7-10V6z' }),
            h('path', { d: 'M12 8v4 M12 16h.01' }),
          ]),
        ]),
        h('span', { class: 'agent-approval__heading' }, [
          h('small', { class: 'agent-approval__eyebrow', role: 'status' }, props.statusText),
          h('strong', { class: 'agent-approval__title' }, props.title),
          props.description
            ? h('span', { class: 'agent-approval__description' }, props.description)
            : null,
        ]),
      ]),
      previewRows.value.length
        ? h('div', { class: 'agent-approval__preview' }, previewRows.value.map(row => h('span', { class: 'agent-approval__description' }, row)))
        : null,
      props.choices.length > 0
        ? h('div', { class: 'agent-approval__choices' }, props.choices.map(choice =>
            h('label', {
              'class': 'agent-approval__choice',
              'data-disabled': String(Boolean(choice.disabled)),
              'data-selected': String(choice.value === currentValue.value),
              'key': choice.value,
            }, [
              h('input', {
                class: 'agent-approval__radio',
                checked: choice.value === currentValue.value,
                disabled: props.disabled || choice.disabled,
                name: groupName,
                type: 'radio',
                value: choice.value,
                onChange: (event: Event) => select(choice.value, event),
              }),
              h('span', { class: 'agent-approval__choice-copy' }, [
                h('strong', choice.label),
                choice.description
                  ? h('small', choice.description)
                  : null,
              ]),
            ]),
          ))
        : null,
      props.warning ? h('p', { class: 'm-0 whitespace-pre-wrap break-all text-sm text-[var(--varo-ui-warning-text)]', role: 'alert' }, props.warning) : null,
      slots.default?.(),
      h('footer', { class: 'agent-approval__footer' }, [
        h('button', {
          class: 'agent-approval__reject',
          disabled: props.disabled,
          type: 'button',
          onClick: () => { if (!props.disabled) { emit('reject') } },
        }, props.rejectText),
        h('button', {
          class: 'agent-approval__approve',
          disabled: !canApprove.value,
          type: 'button',
          onClick: () => { if (canApprove.value) { emit('approve', currentValue.value) } },
        }, props.approveText),
      ]),
    ])
  },
})
export const AgentPromptSuggestions = defineComponent({
  name: 'AgentPromptSuggestions',
  props: {
    disabled: Boolean,
    suggestions: { type: Array as PropType<string[]>, default: () => [] },
  },
  emits: { select: (_value: string) => true },
  setup(props, { emit }) {
    return () => h('div', { class: 'flex max-w-full gap-2 overflow-x-auto pb-1' }, props.suggestions.map(suggestion =>
      h('button', {
        class: 'min-h-9 flex-none rounded-full border border-[var(--varo-agent-border)] bg-[var(--varo-agent-surface)] px-3 text-[12px] font-semibold text-[var(--varo-agent-text)] hover:border-[var(--varo-agent-primary)] hover:text-[var(--varo-agent-primary)] disabled:cursor-not-allowed disabled:opacity-45',
        disabled: props.disabled,
        key: suggestion,
        type: 'button',
        onClick: () => { if (!props.disabled) { emit('select', suggestion) } },
      }, suggestion),
    ))
  },
})

export const AgentComposer = defineComponent({
  name: 'AgentComposer',
  props: {
    ariaLabel: { type: String, default: 'Agent 输入' },
    busy: Boolean,
    disabled: Boolean,
    maxLength: { type: Number, default: 4000 },
    modelValue: { type: String, default: '' },
    placeholder: { type: String, default: '给 Agent 发送消息…' },
    suggestions: { type: Array as PropType<string[]>, default: () => [] },
    submitDisabled: Boolean,
  },
  emits: {
    'submit': (_value: string) => true,
    'update:modelValue': (_value: string) => true,
  },
  setup(props, { emit, slots }) {
    let composing = false
    const reconcileInput = (input: HTMLTextAreaElement) => {
      void nextTick(() => {
        if (!composing && input.value !== props.modelValue) { input.value = props.modelValue }
      })
    }
    const submit = (value = props.modelValue) => {
      const normalized = value.trim()
      if (!normalized || props.busy || props.disabled || props.submitDisabled) { return }
      emit('submit', normalized)
    }
    return () => h('div', { class: 'agent-composer grid w-full min-w-0 grid-cols-1 gap-2.5' }, [
      h(AgentPromptSuggestions, { disabled: props.busy || props.disabled || props.submitDisabled, suggestions: props.suggestions, onSelect: submit }),
      h('div', { class: 'agent-composer__shell flex min-h-14 min-w-0 items-center gap-2 rounded-[18px] border border-[var(--varo-agent-border)] bg-[var(--varo-agent-surface)] p-2 shadow-sm' }, [
        slots.leading?.(),
        h('textarea', {
          'aria-label': props.ariaLabel,
          'class': 'max-h-40 min-h-10 min-w-0 flex-1 resize-none border-0 bg-transparent px-2 py-2.5 text-sm leading-5 text-[var(--varo-agent-foreground)] outline-none placeholder:text-[var(--varo-agent-muted)]',
          'disabled': props.busy || props.disabled,
          'maxlength': props.maxLength,
          'placeholder': props.placeholder,
          'rows': 1,
          'value': props.modelValue,
          'onInput': (event: Event) => {
            if (props.busy || props.disabled) { return }
            if (event.target instanceof HTMLTextAreaElement) {
              emit('update:modelValue', event.target.value)
              reconcileInput(event.target)
            }
          },
          'onCompositionstart': () => { composing = true },
          'onCompositionend': (event: CompositionEvent) => {
            composing = false
            if (event.target instanceof HTMLTextAreaElement) { reconcileInput(event.target) }
          },
          'onKeydown': (event: KeyboardEvent) => {
            if (props.busy || props.disabled || event.isComposing) { return }
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault()
              submit()
            }
          },
        }),
        slots.trailing?.(),
        h(
          'button',
          {
            'aria-label': props.busy ? 'Agent 正在处理' : '发送',
            'class': 'grid h-11 w-11 flex-none place-items-center self-center rounded-full bg-[var(--varo-agent-primary)] text-lg font-bold text-[var(--varo-agent-primary-foreground)] shadow-sm transition-transform active:translate-y-px disabled:opacity-45',
            'disabled': props.busy || props.disabled || props.submitDisabled || !props.modelValue.trim(),
            'type': 'button',
            'onClick': () => submit(),
          },
          props.busy
            ? h(
                'span',
                { 'aria-hidden': 'true', 'class': 'flex items-center gap-0.5' },
                Array.from({ length: 3 }, (_, index) =>
                  h('i', {
                    class: 'agent-ui__pulse h-1 w-1 rounded-full bg-current',
                    style: { animationDelay: `${index * 90}ms` },
                  })),
              )
            : h('svg', {
                'fill': 'none',
                'stroke': 'currentColor',
                'stroke-linecap': 'round',
                'stroke-linejoin': 'round',
                'stroke-width': 1.9,
                'viewBox': '0 0 24 24',
                'width': 20,
                'height': 20,
                'aria-hidden': 'true',
              }, [
                h('path', { d: 'm4 12 16-8-5 16-3.5-6.5L4 12Z' }),
                h('path', { d: 'M11.5 13.5 20 4' }),
              ]),
        ),
      ]),
    ])
  },
})

export const AgentStream = defineComponent({
  name: 'AgentStream',
  props: {
    className: { type: [String, Array, Object] as PropType<ClassValue>, default: undefined },
    content: { type: String, default: '' },
    cursor: { type: Boolean, default: true },
    error: String,
    final: Boolean,
    retryable: { type: Boolean, default: true },
    status: { type: String as PropType<AgentStreamStatus>, default: 'idle' },
  },
  emits: { retry: () => true },
  setup(props, { emit, slots }) {
    return () => h('div', { 'class': cn('agent-stream text-sm leading-7 text-[var(--varo-agent-foreground)]', props.className), 'data-status': props.status, 'aria-live': 'polite' }, [
      h(AgentMarkdown, { content: props.content, final: props.final || agentStreamIsFinal(props.status) }),
      props.cursor && props.status === 'streaming' ? h('i', { class: 'agent-ui__cursor ml-1 inline-block h-[1.15em] w-0.5 rounded-full bg-[var(--varo-agent-primary)] align-[-.18em]' }) : null,
      agentStreamNotice(props.status) ? h('p', { class: 'mt-2 text-xs text-[var(--varo-agent-muted)]', role: 'status' }, agentStreamNotice(props.status)) : null,
      props.status === 'failed' ? h('div', { class: 'mt-2.5 flex min-h-11 items-center justify-between gap-3 rounded-xl bg-[var(--varo-agent-danger-soft)] px-3 py-2.5 text-xs text-[var(--varo-agent-danger)]', role: 'alert' }, [h('span', props.error || '生成失败，请重试'), props.retryable ? h('button', { class: quietButton, type: 'button', onClick: () => { if (props.retryable) { emit('retry') } } }, '重试') : null]) : null,
      props.status === 'completed' && slots.actions ? h('div', { class: 'mt-3 flex flex-wrap gap-2' }, slots.actions()) : null,
    ])
  },
})

export const AgentResponseActions = defineComponent({
  name: 'AgentResponseActions',
  props: { content: { type: String, default: '' }, disabled: Boolean },
  emits: { copy: () => true, dislike: () => true, like: () => true, retry: () => true },
  setup(props, { emit }) {
    const feedback = shallowRef('')
    let timer: ReturnType<typeof setTimeout> | undefined
    let revision = 0
    function invalidate() {
      revision++
      clearTimeout(timer)
      feedback.value = ''
    }
    watch(() => [props.content, props.disabled], invalidate, { flush: 'sync' })
    onBeforeUnmount(invalidate)
    const copy = async () => {
      if (props.disabled || !props.content) { return }
      invalidate()
      const request = revision
      try {
        await navigator.clipboard.writeText(props.content)
      }
      catch {
        if (request === revision) { feedback.value = '复制失败，请手动复制' }
        return
      }
      if (request !== revision) { return }
      feedback.value = '已复制'
      timer = setTimeout(() => { feedback.value = '' }, 1200)
      emit('copy')
    }
    const action = (label: string, value: string, handler: () => void) => h('button', { 'aria-label': label, 'class': quietButton, 'disabled': props.disabled, 'type': 'button', 'onClick': handler }, value)
    return () => h('div', { 'class': 'flex flex-wrap gap-1.5', 'role': 'toolbar', 'aria-label': '回答操作' }, [
      action('复制回答', '复制', copy),
      feedback.value ? h('span', { class: 'self-center text-xs text-[var(--varo-ui-text-regular)]', role: 'status' }, feedback.value) : null,
      action('重新生成', '重试', () => emit('retry')),
      action('有帮助', '赞', () => emit('like')),
      action('没有帮助', '踩', () => emit('dislike')),
    ])
  },
})
const AgentMessageParts = defineComponent({
  name: 'AgentMessageParts',
  props: {
    message: { type: Object as PropType<AgentRenderedMessage>, required: true },
    stream: Boolean,
    error: String,
    retryable: { type: Boolean, default: true },
  },
  emits: { retry: () => true },
  setup(props, { emit, slots }) {
    return () => {
      const message = props.message
      let lastText: AgentRenderedMessage['segments'][number] | undefined
      for (const segment of message.segments) { if (segment.kind === 'text') { lastText = segment } }
      const status = message.status
      return h('div', { class: 'agent-message-parts grid min-w-0 gap-3' }, [
        ...message.segments.map((segment) => {
          if (segment.kind === 'thinking') {
            return h(AgentThinking, { key: segment.id, label: '推理过程', defaultOpen: status === 'streaming', steps: segment.steps })
          }
          if (segment.kind === 'tool' && segment.tool) {
            return h('div', { 'key': segment.id, 'class': 'grid min-w-0 gap-2', 'data-message-part': 'tool' }, [
              h(AgentToolChip, { tool: segment.tool, compact: Boolean(segment.content || segment.tool.error) }),
              segment.content ? h('span', { class: 'text-xs text-[var(--varo-agent-muted)]' }, segment.tool.outcome ? agentToolOutcomeLabels[segment.tool.outcome] : agentPartStatusLabels[segment.tool.status]) : null,
              segment.tool.error && segment.tool.error !== segment.content ? h('p', { class: 'whitespace-pre-wrap break-words text-xs text-[var(--varo-agent-danger)]' }, segment.tool.error) : null,
              segment.content ? h('pre', { class: 'whitespace-pre-wrap break-words text-xs' }, segment.content) : null,
            ])
          }
          if (segment.kind === 'data') {
            return h('pre', { 'key': segment.id, 'class': 'whitespace-pre-wrap break-words text-xs', 'data-message-part': 'data' }, segment.content)
          }
          return h(AgentMessage, { key: segment.id, label: message.label, role: message.role, timestamp: message.timestamp }, {
            default: () => props.stream && message.role !== 'user'
              ? h(AgentStream, {
                  content: segment.content,
                  error: segment === lastText ? props.error : undefined,
                  final: message.final || segment !== lastText,
                  status: segment === lastText ? status : 'completed',
                  retryable: props.retryable,
                  onRetry: () => emit('retry'),
                })
              : h(AgentMarkdown, { content: segment.content, final: true }),
          })
        }),
        !lastText && (props.error || agentStreamNotice(status))
          ? h(AgentStream, { error: props.error, final: message.final, status, retryable: props.retryable, onRetry: () => emit('retry') })
          : null,
        status === 'completed' ? slots.actions?.() : null,
      ])
    }
  },
})

export const AgentConversation = defineComponent({
  name: 'AgentConversation',
  props: {
    messages: { type: Array as PropType<readonly AgentConversationEntry[]>, default: () => [] },
    contextMessages: { type: Array as PropType<readonly UIMessage[]>, default: undefined },
  },
  setup(props) {
    const messages = computed(() => agentConversationProjection(props.messages, props.contextMessages).filter(message => message.segments.length))
    return () => h('div', { 'class': 'grid gap-3', 'role': 'log', 'aria-live': 'polite' }, messages.value.map(message => h(AgentMessageParts, { key: message.id, message })))
  },
})
export const AgentEventRenderer = defineComponent({
  name: 'AgentEventRenderer',
  props: {
    snapshot: { type: Object as PropType<ChatClientSnapshot>, required: true },
    retryable: { type: Boolean, default: true },
  },
  emits: { approve: (_value: string) => true, reject: (_value: string) => true, retry: () => true, retryInterrupts: () => true, cancelInterrupts: () => true },
  setup(props, { emit, slots }) {
    const clock = shallowRef(Date.now())
    watch(() => props.snapshot.interruptState.interrupts, () => { clock.value = Date.now() })
    const projection = computed(() => agentSnapshotProjection(props.snapshot, 'full', clock.value))
    watch(projection, ({ nextApprovalExpiry }, _, onCleanup) => {
      if (nextApprovalExpiry === undefined) { return }
      const timer = setTimeout(() => { clock.value = Date.now() }, Math.min(nextApprovalExpiry - Date.now(), 2_147_483_647))
      onCleanup(() => clearTimeout(timer))
    }, { immediate: true })
    const retry = () => {
      if (props.retryable && projection.value.status === 'failed' && !agentInputBlocked(props.snapshot)) { emit('retry') }
    }

    return () => {
      const display = projection.value
      const transactionKey = display.transactionKey
      const recover = (action: 'retryInterrupts' | 'cancelInterrupts') => {
        const current = projection.value
        if (current.transactionKey !== transactionKey) { return }
        if (action === 'retryInterrupts' && current.canRetryInterrupts && agentCanRetryInterrupts(props.snapshot)) { emit('retryInterrupts') }
        if (action === 'cancelInterrupts' && current.canCancelInterrupts) { emit('cancelInterrupts') }
      }
      return h('div', { 'class': 'grid gap-3', 'data-status': display.status }, [
        display.renderedMessage
          ? h(AgentMessageParts, { message: display.renderedMessage, stream: true, error: display.error, retryable: props.retryable, onRetry: retry }, { actions: slots.actions })
          : display.error ? h(AgentStream, { error: display.error, status: 'failed', retryable: props.retryable, onRetry: retry }) : null,
        display.interruptNotice
          ? h('p', { class: 'text-xs text-[var(--varo-agent-muted)]', role: 'status' }, display.interruptNotice)
          : null,
        display.status === 'streaming' && !display.messageText ? h(AgentLoading, { label: '正在生成回答' }) : null,
        ...display.approvals.map(approval => h(AgentApproval, {
          key: approval.key,
          description: approval.description,
          title: approval.title,
          preview: approval.preview,
          statusText: approval.statusText,
          disabled: !approval.canResolve,
          onApprove: () => { if (approval.canResolve && agentCanResolveApproval(props.snapshot, approval)) { emit('approve', approval.id) } },
          onReject: () => { if (approval.canResolve && agentCanResolveApproval(props.snapshot, approval)) { emit('reject', approval.id) } },
        })),
        ...display.interruptErrors.map(error => h('p', { key: error, role: 'alert', class: 'whitespace-pre-wrap break-words text-xs text-[var(--varo-agent-danger)]' }, error)),
        display.canRetryInterrupts || display.canCancelInterrupts
          ? h('div', { class: 'flex flex-wrap gap-2' }, [
              display.canRetryInterrupts ? h('button', { class: quietButton, type: 'button', onClick: () => recover('retryInterrupts') }, '重试中断') : null,
              display.canCancelInterrupts ? h('button', { class: quietButton, type: 'button', onClick: () => recover('cancelInterrupts') }, '取消中断') : null,
            ])
          : null,
        slots.default?.(),
      ])
    }
  },
})

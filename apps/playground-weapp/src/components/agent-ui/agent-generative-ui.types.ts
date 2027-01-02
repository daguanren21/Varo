export interface AgentGenerativeUIOption {
  id: string
  label: string
}

export type AgentGenerativeUIPart
  = | { type: 'text', id: string, text: string }
    | { type: 'metric', id: string, label: string, value: string }
    | { type: 'choice', id: string, label: string, options: readonly AgentGenerativeUIOption[] }
    | { type: 'action', id: string, label: string, name: string }

export interface AgentGenerativeUIDocument {
  revision: string
  parts: readonly AgentGenerativeUIPart[]
}

// Accept the structural client surface, not an SDK instance or a trusted document.
export interface AgentGenerativeUISurface {
  readonly id: string
  readonly status: 'streaming' | 'ready' | 'error' | 'cancelled'
  readonly document?: unknown
  readonly issues?: readonly unknown[]
  readonly extra?: unknown
}

export interface AgentGenerativeUIProps {
  surface: AgentGenerativeUISurface | null
  selected?: Readonly<Record<string, string>>
  allowedActions?: readonly string[]
  disabled?: boolean
}

export type AgentGenerativeUIIntent = {
  surfaceId: string
  revision: string
  partId: string
} & ({ kind: 'choice', value: string } | { kind: 'action', name: string })

function identifier(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Z0-9][\w-]{0,63}$/i.test(value)
    && value !== 'prototype' && !(value in Object.prototype)
}

// A small display alphabet, not a markup, expression or URL sanitizer. A dot
// may end a sentence or separate decimals, but not introduce a domain or IP.
function display(value: unknown, limit: number) {
  return typeof value === 'string' && value.length <= limit && value.trim().length > 0
    && /^[\p{L}\p{M}\p{N} .,!?%$£€¥￥，。！？、：；（）「」“”‘’·—–-]+$/u.test(value)
    && !/\.[^ 0-9]|\.\d+\./.test(value)
}

function dataField(input: object, key: string) {
  const descriptor = Object.getOwnPropertyDescriptor(input, key)
  return descriptor?.enumerable && 'value' in descriptor
}

function record<Key extends string>(input: unknown, keys: readonly Key[]): input is Record<Key, unknown> {
  if (!input || typeof input !== 'object') { return false }
  // Native property transport can supply plain JSON from another JS realm.
  const prototype = Object.getPrototypeOf(input)
  return (prototype === null || Object.getPrototypeOf(prototype) === null)
    && Reflect.ownKeys(input).length === keys.length && keys.every(key => dataField(input, key))
}

function list(input: unknown, limit: number): input is unknown[] {
  if (!Array.isArray(input) || !Array.isArray(Object.getPrototypeOf(input)) || !input.length || input.length > limit
    || Reflect.ownKeys(input).length !== input.length + 1) { return false }
  for (let i = 0; i < input.length; i++) {
    if (!dataField(input, String(i))) { return false }
  }
  return true
}

export function isAgentGenerativeUIDocument(input: unknown): input is AgentGenerativeUIDocument {
  if (!record(input, ['revision', 'parts']) || !identifier(input.revision) || !list(input.parts, 12)) { return false }
  const ids = new Set<string>()
  function unique(id: unknown) {
    if (!identifier(id) || ids.has(id)) { return false }
    ids.add(id)
    return true
  }
  for (const part of input.parts) {
    if (!part || typeof part !== 'object' || !dataField(part, 'type') || !('type' in part)) { return false }
    switch (part.type) {
      case 'text':
        if (!record(part, ['type', 'id', 'text']) || !display(part.text, 256)) { return false }
        break
      case 'metric':
        if (!record(part, ['type', 'id', 'label', 'value']) || !display(part.label, 48) || !display(part.value, 48)) { return false }
        break
      case 'choice':
        if (!record(part, ['type', 'id', 'label', 'options']) || !display(part.label, 48) || !list(part.options, 6)) { return false }
        for (const option of part.options) {
          if (!record(option, ['id', 'label']) || !unique(option.id) || !display(option.label, 48)) { return false }
        }
        break
      case 'action':
        if (!record(part, ['type', 'id', 'label', 'name']) || !display(part.label, 48) || !identifier(part.name)) { return false }
        break
      default:
        return false
    }
    if (!unique(part.id)) { return false }
  }
  return true
}

export interface GenerativeUIControl {
  key: string
  label: string
  value: string
  selected?: boolean
  disabled: boolean
  variant: 'outline' | 'solid'
}

type GenerativeUIRow
  = | Extract<AgentGenerativeUIPart, { type: 'text' | 'metric' }>
    | { type: 'choice' | 'action', id: string, label?: string, role?: 'group', controls: GenerativeUIControl[] }

type GenerativeUIView
  = | { ready: false, failed: boolean, message: string }
    | { ready: true, surfaceId: string, revision: string, rows: GenerativeUIRow[] }

export function generativeUIView(props: AgentGenerativeUIProps, generation: number): GenerativeUIView {
  const { surface } = props
  if (!surface) { return { ready: false, failed: false, message: '暂无生成内容' } }
  const { status } = surface
  switch (status) {
    case 'streaming': return { ready: false, failed: false, message: '正在生成界面' }
    case 'cancelled': return { ready: false, failed: false, message: '已停止生成' }
    case 'error': return { ready: false, failed: true, message: '界面生成失败' }
  }
  const { id: surfaceId, document: data } = surface
  if (status !== 'ready' || !identifier(surfaceId) || !isAgentGenerativeUIDocument(data)) {
    return { ready: false, failed: true, message: '界面内容不受支持' }
  }
  const { revision, parts } = data
  const scope = `${surfaceId}:${revision}:${generation}`
  const disabled = Boolean(props.disabled)
  const rows = parts.map((part): GenerativeUIRow => {
    if (part.type === 'text' || part.type === 'metric') { return part }
    const key = `${scope}:${part.id}`
    if (part.type === 'action') {
      const allowed = Array.isArray(props.allowedActions) && props.allowedActions.includes(part.name)
      return {
        type: part.type,
        id: part.id,
        controls: [{ key, label: part.label, value: part.name, disabled: disabled || !allowed, variant: 'solid' }],
      }
    }
    const current = props.selected?.[part.id]
    const controls = part.options.map((option): GenerativeUIControl => {
      const selected = current === option.id
      return { key: `${key}:${option.id}`, label: option.label, value: option.id, selected, disabled, variant: selected ? 'solid' : 'outline' }
    })
    return { type: part.type, id: part.id, role: 'group', label: part.label, controls }
  })
  return { ready: true, surfaceId, revision, rows }
}

// Resolve the opaque tap against the current view. Never forward a child payload.
export function generativeUIIntent(view: GenerativeUIView, key: string): AgentGenerativeUIIntent | undefined {
  if (!view.ready) { return }
  for (const row of view.rows) {
    if (row.type !== 'choice' && row.type !== 'action') { continue }
    const control = row.controls.find(item => item.key === key)
    if (!control || control.disabled || control.selected) { continue }
    const { surfaceId, revision } = view
    return row.type === 'action'
      ? { kind: 'action', surfaceId, revision, partId: row.id, name: control.value }
      : { kind: 'choice', surfaceId, revision, partId: row.id, value: control.value }
  }
}

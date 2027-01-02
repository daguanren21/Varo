// Generated from registry/components/cascader/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import { Button, Input, Text, View } from '@weapp-vite/react'
import { useEffectEvent, useLayoutEffect, useState } from 'react'
import { cn } from '../../lib/cn'
import { useVaroConfig } from '../../lib/varo-config'
import { useControllableValue } from '../../lib/varo-primitives'

type Key = string | number

export interface CascaderOption {
  children?: readonly CascaderOption[]
  disabled?: boolean
  hasChildren?: boolean
  label: string
  value: Key
}

export interface CascaderLoadContext {
  level: number
  option?: CascaderOption
  path: Key[]
}

export interface CascaderSelection {
  labels: string[]
  options: CascaderOption[]
  value: Key[]
}

export interface VCascaderProps {
  cancelText?: string
  className?: ClassValue
  confirmText?: string
  defaultValue?: readonly Key[]
  defaultVisible?: boolean
  disabled?: boolean
  emptyText?: string
  errorText?: string
  id?: string
  loadChildren?: (context: CascaderLoadContext) => Promise<readonly CascaderOption[]>
  loadingText?: string
  onCancel?: () => void
  onChange?: (value: Key[]) => void
  onConfirm?: (selection: CascaderSelection) => void
  onDraftChange?: (selection: CascaderSelection) => void
  onLoadError?: (failure: CascaderLoadContext & { error: unknown }) => void
  onSearch?: (query: string) => void
  onVisibleChange?: (visible: boolean) => void
  options: readonly CascaderOption[]
  placeholder?: string
  readOnly?: boolean
  retryText?: string
  searchable?: boolean
  searchPlaceholder?: string
  style?: MiniProgramHostProps['style']
  title?: string
  value?: readonly Key[]
  visible?: boolean
}

interface Draft {
  base: readonly Key[]
  value?: readonly Key[]
  level?: number
  branch?: boolean
}

type Options = readonly CascaderOption[]

interface Source {
  options: Options
  loaded?: Options
  failed?: string
  revision: number
}

const empty: Options = []

function branch(option: CascaderOption) {
  return Boolean(option.hasChildren || option.children?.length)
}

// Copy only the ancestors of the loaded branch, never graft on a sibling with the same key.
function attach(options: Options, path: CascaderOption[], children: Options, depth = 0): Options {
  if (depth === path.length) { return children }
  return options.map(item => item === path[depth]
    ? { ...item, children: attach(item.children ?? empty, path, children, depth + 1) }
    : item)
}

function searchPaths(options: Options, query: string) {
  const results: CascaderOption[][] = []
  const path: CascaderOption[] = []
  function visit(items: Options) {
    for (const item of items) {
      path.push(item)
      if (item.label.toLowerCase().includes(query)) { results.push(path.slice()) }
      if (!item.disabled && item.children?.length) { visit(item.children) }
      path.pop()
    }
  }
  visit(options)
  return results
}

function matches(a: readonly Key[], b: readonly Key[]) {
  return a === b || (a.length === b.length && a.every((key, index) => key === b[index]))
}

function resolvePath(options: readonly CascaderOption[], value: readonly Key[]) {
  const path: CascaderOption[] = []
  for (const key of value) {
    const option = options.find(item => item.value === key)
    if (!option || option.disabled) { break }
    path.push(option)
    options = option.children ?? empty
  }
  return path
}

function selection(options: CascaderOption[]): CascaderSelection {
  return { options, labels: options.map(item => item.label), value: options.map(item => item.value) }
}

export function VCascader(props: VCascaderProps) {
  const { messages } = useVaroConfig()
  const visibility = useControllableValue(props.visible, props.defaultVisible ?? false, props.onVisibleChange)
  const committed = useControllableValue(props.value, props.defaultValue ?? [])
  const [draft, setDraft] = useState<Draft>()
  const [search, setSearch] = useState({ text: '', session: 0 })
  const root = props.options.length ? props.options : empty
  const [source, setSource] = useState<Source>(() => ({ options: root, revision: 0 }))
  const tree = source.options === root ? source.loaded ?? root : root
  const value = committed.value.value
  const visible = visibility.value.value
  const locked = Boolean(props.disabled || props.readOnly)
  const requested = draft?.value ?? value
  const path = visible ? resolvePath(tree, requested) : []
  const option = path[path.length - 1]
  const leaf = !!option && !branch(option)
  const last = leaf ? path.length - 1 : path.length
  const level = Math.min(draft?.level ?? last, last)
  const query = search.text.trim().toLowerCase()
  const missingRoot = !root.length && !source.loaded
  const missingBranch = !query && level === path.length && option?.hasChildren && !option.children
  const request = visible && !locked && props.loadChildren && (missingRoot || missingBranch)
    ? JSON.stringify(missingRoot ? [] : [...requested])
    : undefined
  const failed = request !== undefined && source.failed === request
  const pending = request !== undefined && !failed

  // Never reuse cached children or a delayed native tap with replacement data.
  if (source.options !== root) { setSource({ options: root, revision: source.revision + 1 }) }
  else if (source.failed && !failed) { setSource({ ...source, failed: undefined }) }
  // Navigation alone must work even when the committed leaf has disappeared.
  // Only discard an invalid user edit, not a cursor over the remaining prefix.
  const invalidEdit = draft?.value && (path.length !== requested.length || (draft.branch && leaf))
  if (draft && (!visible || !matches(draft.base, value) || invalidEdit)) {
    setDraft(undefined)
  }
  if (search.text && (!visible || locked || !props.searchable)) { clearSearch() }

  const reportError = useEffectEvent((failure: CascaderLoadContext & { error: unknown }) => props.onLoadError?.(failure))
  const load = useEffectEvent(async (active: () => boolean) => {
    if (!props.loadChildren || request === undefined) { return }
    const context = (): CascaderLoadContext => option
      ? { level, option, path: path.map(item => item.value) }
      : { level: 0, path: [] }
    let children: Options
    try {
      children = await props.loadChildren(context())
    }
    catch (error) {
      if (active()) {
        setSource({ ...source, failed: request })
        reportError({ ...context(), error })
      }
      return
    }
    if (active()) {
      setSource({ options: root, loaded: attach(tree, path, children), revision: source.revision + 1 })
    }
  })
  useLayoutEffect(() => {
    if (!pending) { return }
    let active = true
    void load(() => active)
    return () => { active = false }
  }, [pending, request, root, tree, props.loadChildren])

  if (!visible) { return null }
  const options = level === 0 ? tree : path[level - 1].children ?? empty
  const results = query && !missingRoot ? searchPaths(tree, query) : undefined
  const canConfirm = !locked && !query && leaf && path.length === requested.length
  const context = JSON.stringify([props.id, source.revision, locked, query, ...requested])

  function clearSearch() {
    if (search.text) { setSearch({ text: '', session: search.session + 1 }) }
  }

  function navigate(index: number) {
    if (!locked && index !== level) { setDraft({ ...draft, base: value, level: index }) }
  }

  function choose(next: CascaderOption[]) {
    const item = next[next.length - 1]
    if (locked || item.disabled) { return }
    clearSearch()
    if (next.every((entry, index) => entry === path[index]) && requested.length === path.length) {
      navigate(Math.min(next.length, last))
      return
    }
    setDraft({ base: value, value: next.map(entry => entry.value), branch: branch(item) })
    props.onDraftChange?.(selection(next))
  }

  function confirm() {
    if (!canConfirm) { return }
    clearSearch()
    if (!matches(value, requested)) {
      committed.onUpdate(requested)
      props.onChange?.(requested.slice())
    }
    setDraft(undefined)
    props.onConfirm?.(selection(path.slice()))
    visibility.onUpdate(false)
  }

  function cancel() {
    clearSearch()
    setDraft(undefined)
    props.onCancel?.()
    visibility.onUpdate(false)
  }

  function tab(label: string, index: number) {
    return (
      <Button
        key={index}
        className={cn('varo-cascader__tab', index === level && 'varo-active-true')}
        disabled={locked}
        onTap={() => navigate(index)}
      >
        {label}
      </Button>
    )
  }

  return (
    <View id={props.id} className={cn('varo-cascader', props.className)} style={props.style}>
      <View className="varo-cascader__toolbar">
        <Button className="varo-cascader__cancel" onTap={cancel}>{props.cancelText ?? messages.cancel}</Button>
        <Text className="varo-cascader__title">{props.title}</Text>
        <Button key={context} className="varo-cascader__confirm" disabled={!canConfirm} onTap={confirm}>{props.confirmText ?? messages.confirm}</Button>
      </View>
      {props.searchable && (
        <View className="varo-cascader__search">
          <Input
            key={`${search.session}:${locked}`}
            className="varo-cascader__input"
            disabled={locked}
            value={search.text}
            placeholder={props.searchPlaceholder ?? messages.search}
            onInput={({ detail }) => {
              const text = detail.value
              if (locked || typeof text !== 'string' || text === search.text) { return }
              setSearch({ ...search, text })
              props.onSearch?.(text)
            }}
          />
          {search.text && (
            <Button className="varo-cascader__clear" onTap={() => { clearSearch(); props.onSearch?.('') }}>
              {messages.clear}
            </Button>
          )}
        </View>
      )}
      {!query && (
        <View key={`tabs:${context}`} className="varo-cascader__tabs">
          {path.map((item, index) => tab(item.label, index))}
          {!leaf && tab(props.placeholder ?? messages.select, path.length)}
        </View>
      )}
      <View key={`options:${level}:${context}`} className="varo-cascader__options">
        {pending && <Text className="varo-cascader__loading">{props.loadingText ?? messages.loading}</Text>}
        {failed && (
          <>
            <Text className="varo-cascader__error">{props.errorText ?? messages.failed}</Text>
            <Button className="varo-cascader__retry" onTap={() => setSource({ ...source, failed: undefined })}>
              {props.retryText ?? messages.retry}
            </Button>
          </>
        )}
        {!pending && !failed && !(results ?? options).length && (
          <Text className="varo-cascader__empty">{props.emptyText ?? messages.empty}</Text>
        )}
        {results
          ? results.map((match) => {
              const item = match[match.length - 1]
              return (
                <Button
                  key={JSON.stringify(match.map(entry => entry.value))}
                  className={cn('varo-cascader__option varo-cascader__result', branch(item) && 'varo-branch-true')}
                  disabled={locked || item.disabled}
                  onTap={() => choose(match)}
                >
                  {match.map(entry => entry.label).join(' / ')}
                </Button>
              )
            })
          : options.map(item => (
              <Button
                key={`${typeof item.value}:${item.value}`}
                className={cn('varo-cascader__option', path[level] === item && 'varo-active-true', branch(item) && 'varo-branch-true')}
                disabled={locked || item.disabled}
                onTap={() => choose([...path.slice(0, level), item])}
              >
                {item.label}
              </Button>
            ))}
      </View>
    </View>
  )
}

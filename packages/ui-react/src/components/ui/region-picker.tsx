// Generated from registry/components/region-picker/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import type {
  RegionValue,
  VaroRegionLoadContext,
  VaroRegionLoader,
  VaroRegionLoadFailure,
  VaroRegionLoadSuccess,
  VaroRegionOption,
  VaroRegionSelection,
  VaroRegionShortcut,
} from './region-picker.types'
import { Button, Text, View } from '@weapp-vite/react'
import { useEffectEvent, useLayoutEffect, useState } from 'react'
import { cn } from '../../lib/cn'
import { useControllableValue } from '../../lib/varo-primitives'
import {
  isRegionLeaf,
  isRegionPathEnabled,
  regionOptionHasChildren,
  regionOptionsAtLevel,
  replaceRegionChildren,
  resolveRegionSelection,
} from './region-picker.shared'

export type {
  RegionValue,
  VaroRegionLoadContext,
  VaroRegionLoader,
  VaroRegionLoadFailure,
  VaroRegionLoadSuccess,
  VaroRegionOption,
  VaroRegionSelection,
  VaroRegionShortcut,
}

export interface VRegionPickerProps {
  allowIntermediate?: boolean
  cancelText?: string
  className?: ClassValue
  confirmOnLeaf?: boolean
  confirmText?: string
  defaultValue?: RegionValue[]
  defaultVisible?: boolean
  disabled?: boolean
  emptyText?: string
  errorText?: string
  id?: string
  loadChildren?: VaroRegionLoader
  loading?: boolean
  loadingText?: string
  onCancel?: () => void
  onChange?: (path: RegionValue[]) => void
  onClose?: () => void
  onConfirm?: (selection: VaroRegionSelection) => void
  onDraftChange?: (selection: VaroRegionSelection) => void
  onLoadError?: (failure: VaroRegionLoadFailure) => void
  onLoadStart?: (context: VaroRegionLoadContext) => void
  onLoadSuccess?: (success: VaroRegionLoadSuccess) => void
  onVisibleChange?: (visible: boolean) => void
  options?: VaroRegionOption[]
  placeholder?: string
  readOnly?: boolean
  retryText?: string
  shortcuts?: VaroRegionShortcut[]
  style?: MiniProgramHostProps['style']
  title?: string
  value?: RegionValue[]
  visible?: boolean
}

interface PickerState {
  draft?: RegionValue[]
  failed?: boolean
  level?: number
  loaded?: VaroRegionOption[]
  options: VaroRegionOption[]
  value: RegionValue[]
  visible: boolean
}

const emptyOptions: VaroRegionOption[] = []
const emptyPath: RegionValue[] = []

function samePath(left: RegionValue[], right: RegionValue[]) {
  return left === right || (left.length === right.length && left.every((value, index) => value === right[index]))
}

function selectionSnapshot(selection: VaroRegionSelection): VaroRegionSelection {
  return { ...selection, labels: selection.labels.slice(), path: selection.path.slice() }
}

export function VRegionPicker(props: VRegionPickerProps) {
  const control = useControllableValue(props.value, props.defaultValue ?? emptyPath)
  const visibility = useControllableValue(props.visible, props.defaultVisible ?? false, props.onVisibleChange)
  const value = control.value.value
  const visible = visibility.value.value
  // An inline [] is still the same empty source, not an instruction to retry.
  const options = props.options?.length ? props.options : emptyOptions
  const [state, setState] = useState<PickerState>(() => ({ options, value, visible }))

  // An untouched path can resolve further as data arrives. An edited path may only shrink on replacement.
  const reset = visible !== state.visible || !samePath(value, state.value)
  const loaded = options === state.options ? state.loaded : undefined
  const tree = loaded ?? options
  const draft = reset ? undefined : state.draft
  const selection = resolveRegionSelection(tree, draft ?? value)
  const { labels, option, path } = selection
  const leaf = isRegionLeaf(option)
  const lastLevel = leaf ? path.length - 1 : path.length
  const level = reset || state.level == null ? lastLevel : Math.min(state.level, lastLevel)
  if (reset || options !== state.options) {
    setState({ options, value, visible, loaded, draft: draft && path, level: reset || state.level == null ? undefined : level })
  }

  const locked = Boolean(props.disabled || props.readOnly)
  const enabled = isRegionPathEnabled(tree, path)
  const missingRoot = !loaded && tree.length === 0
  const missingBranch = enabled && level === path.length && option?.hasChildren && !option.children?.length
  const needsLoad = Boolean(visible && !locked && props.loadChildren && (missingRoot || missingBranch))
  const failed = needsLoad && state.failed
  const pending = needsLoad && !failed && !props.loading
  const loading = props.loading || pending
  const requestPath = missingRoot ? emptyPath : draft ?? state.value

  const onSuccess = useEffectEvent((result: VaroRegionLoadSuccess) => props.onLoadSuccess?.(result))
  const onError = useEffectEvent((failure: VaroRegionLoadFailure) => props.onLoadError?.(failure))
  const load = useEffectEvent(async (active: () => boolean) => {
    if (!props.loadChildren) { return }
    // A loader or listener may consume its path. Keep the request destination private.
    const context = (): VaroRegionLoadContext => option ? { level, option, path: path.slice() } : { level: 0, path: [] }
    props.onLoadStart?.(context())
    let children: VaroRegionOption[]
    try {
      children = await props.loadChildren(context())
    }
    catch (error) {
      if (active()) {
        setState(current => ({ ...current, failed: true }))
        onError({ ...context(), error })
      }
      return
    }
    if (!active()) { return }
    const next = replaceRegionChildren(tree, path, children)
    setState(current => ({ ...current, loaded: next }))
    onSuccess({ ...context(), options: children })
  })
  useLayoutEffect(() => {
    if (!pending) { return }
    let active = true
    void load(() => active)
    return () => { active = false }
  }, [pending, tree, requestPath, props.loadChildren])

  if (!visible) { return null }
  const current = regionOptionsAtLevel(tree, path, level)
  const parent = path.slice(0, level)
  const disabled = locked || !isRegionPathEnabled(tree, parent)
  const canConfirm = !locked && !loading && !failed && enabled && path.length > 0 && (props.allowIntermediate || leaf)

  function close() {
    visibility.onUpdate(false)
    props.onClose?.()
  }

  function cancel() {
    // A disabled picker cannot commit, but a modal must still offer an exit.
    if (draft || state.level != null) { setState({ ...state, draft: undefined, level: undefined, failed: false }) }
    props.onCancel?.()
    close()
  }

  function commit(result: VaroRegionSelection) {
    if (!samePath(value, result.path)) {
      control.onUpdate(result.path)
      props.onChange?.(result.path.slice())
    }
    props.onConfirm?.(selectionSnapshot(result))
    close()
  }

  function choose(next: RegionValue[], autoConfirm: boolean) {
    if (locked || loading || !next.length || !isRegionPathEnabled(tree, next)) { return }
    const result = resolveRegionSelection(tree, next)
    setState({ ...state, draft: next, level: undefined, failed: false })
    const confirm = autoConfirm && props.confirmOnLeaf && isRegionLeaf(result.option)
    if (!samePath(path, next)) {
      props.onDraftChange?.(confirm ? selectionSnapshot(result) : result)
    }
    if (confirm) { commit(result) }
  }

  function breadcrumb(label: string, index: number) {
    return (
      <Button
        key={index}
        className={cn('varo-region-picker__breadcrumb', index === level && 'varo-active-true')}
        disabled={locked}
        onTap={() => {
          if (!locked && index !== level) { setState({ ...state, level: index, failed: false }) }
        }}
      >
        {label}
      </Button>
    )
  }

  return (
    <View id={props.id} className={cn('varo-region-picker', props.className)} style={props.style} onTap={event => event.stopPropagation()}>
      <View className="varo-region-picker__backdrop" onTap={cancel} />
      <View className="varo-region-picker__panel">
        <View className="varo-region-picker__header">
          <Button className="varo-region-picker__cancel" onTap={cancel}>{props.cancelText ?? '取消'}</Button>
          <Text>{props.title ?? '选择地区'}</Text>
          <Button className={cn('varo-region-picker__confirm', !canConfirm && 'varo-disabled-true')} disabled={!canConfirm} onTap={() => { if (canConfirm) { commit(selection) } }}>
            {props.confirmText ?? '确定'}
          </Button>
        </View>
        {Boolean(props.shortcuts?.length) && (
          <View className="varo-region-picker__shortcuts">
            {props.shortcuts?.map(shortcut => (
              <Button
                key={JSON.stringify([shortcut.label, shortcut.path])}
                className="varo-region-picker__shortcut"
                disabled={locked || loading || !shortcut.path.length || !isRegionPathEnabled(tree, shortcut.path)}
                onTap={() => choose(shortcut.path, false)}
              >
                {shortcut.label}
              </Button>
            ))}
          </View>
        )}
        <View className="varo-region-picker__breadcrumbs">
          {labels.map(breadcrumb)}
          {!leaf && breadcrumb(props.placeholder ?? '请选择', labels.length)}
        </View>
        <View key={JSON.stringify(parent)} className={cn('varo-region-picker__options', (loading || failed || !current.length) && 'varo-region-picker__state')}>
          {loading
            ? props.loadingText ?? '加载中…'
            : failed
              ? (
                  <>
                    <Text>{props.errorText ?? '地区加载失败'}</Text>
                    <Button className="varo-region-picker__retry" onTap={() => setState({ ...state, failed: false })}>
                      {props.retryText ?? '重试'}
                    </Button>
                  </>
                )
              : current.length
                ? current.map(item => (
                    <Button
                      key={`${typeof item.value}:${item.value}`}
                      className={cn('varo-region-picker__option', item.value === path[level] && 'varo-selected-true', (disabled || item.disabled) && 'varo-disabled-true')}
                      disabled={disabled || item.disabled}
                      onTap={() => choose([...parent, item.value], true)}
                    >
                      {item.label}
                      {regionOptionHasChildren(item) && <Text className="varo-region-picker__chevron" />}
                    </Button>
                  ))
                : props.emptyText ?? '暂无可选地区'}
        </View>
      </View>
    </View>
  )
}

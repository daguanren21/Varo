// Generated from registry/components/wizard/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { Text, View } from '@weapp-vite/react'
import { Fragment } from 'react'
import { cn } from '../../lib/cn'
import { useControllableValue } from '../../lib/varo-primitives'
import { VButton } from './button'
import { VProgress } from './progress'

export interface WizardStep {
  id: string
  title: string
  description?: string
}

export interface VWizardProps {
  steps: readonly WizardStep[]
  current?: number
  defaultCurrent?: number
  onChange?: (next: number) => void
  onFinish?: () => void
  onClose?: () => void
  title?: string
  previousText?: string
  nextText?: string
  finishText?: string
  closeText?: string
  nextDisabled?: boolean
  disabled?: boolean
  busy?: boolean
  error?: string
  actionKey?: string | number
  children?: ReactNode | ((index: number) => ReactNode)
  id?: string
  style?: MiniProgramHostProps['style']
  className?: ClassValue
}

export function VWizard({
  steps,
  current,
  defaultCurrent = 0,
  onChange,
  onFinish,
  onClose,
  title,
  previousText = '上一步',
  nextText = '下一步',
  finishText = '完成',
  closeText = '关闭',
  nextDisabled,
  disabled,
  busy,
  error,
  actionKey,
  children,
  id,
  style,
  className,
}: VWizardProps) {
  const position = useControllableValue(current, defaultCurrent, onChange)
  const index = position.value.value
  const step = Number.isInteger(index) && index >= 0 && index < steps.length ? steps[index] : undefined
  const last = index === steps.length - 1
  const locked = Boolean(disabled || busy)
  const navigationDisabled = locked || (current !== undefined && !onChange)

  // Only scalar projections belong in the action key. An owner can revise opaque
  // content through actionKey without remounting the active step's native inputs.
  const signature = [
    id,
    title,
    String(index),
    current !== undefined,
    !!onChange,
    !!onFinish,
    !!onClose,
    previousText,
    nextText,
    finishText,
    closeText,
    nextDisabled,
    disabled,
    busy,
    error,
    typeof actionKey,
    String(actionKey),
  ]
  const ids = new Set<string>()
  for (const item of steps) {
    if (typeof item.id !== 'string' || !item.id.trim() || ids.has(item.id)) {
      throw new TypeError('VWizard requires unique, non-empty step IDs')
    }
    if (typeof item.title !== 'string' || !item.title.trim()) { throw new TypeError('VWizard requires a non-empty step title') }
    ids.add(item.id)
    signature.push(item.id, item.title, item.description)
  }
  const content = !step ? null : typeof children === 'function' ? children(index) : children
  if (typeof content === 'string' || typeof content === 'number' || typeof content === 'bigint') { signature.push(String(content)) }
  const revision = JSON.stringify(signature)

  return (
    <View id={id} className={cn('varo-wizard', className)} style={style} onTap={event => event.stopPropagation()}>
      {(!step || title || onClose) && (
        <View className="varo-wizard__header">
          {!step && <Text className="varo-wizard__empty">暂无可用步骤</Text>}
          {step && title && <Text className="varo-wizard__heading">{title}</Text>}
          {onClose && (
            <VButton key={revision} className="varo-wizard__close" variant="ghost" onClick={() => onClose()}>
              {closeText}
            </VButton>
          )}
        </View>
      )}
      {step && (
        <>
          <VProgress className="varo-wizard__progress" percentage={(index + 1) / steps.length * 100}>
            {`${index + 1}/${steps.length}`}
          </VProgress>
          <Text className="varo-wizard__title">{step.title}</Text>
          {step.description && <Text className="varo-wizard__description">{step.description}</Text>}
          <Fragment key={step.id}>{content}</Fragment>
          {busy && <Text className="varo-wizard__busy">处理中…</Text>}
          {error && <Text className="varo-wizard__error">{error}</Text>}
          <View className="varo-wizard__actions">
            <Fragment key={revision}>
              <VButton
                className="varo-wizard__previous"
                variant="outline"
                disabled={navigationDisabled || index === 0}
                onClick={() => position.onUpdate(index - 1)}
              >
                {previousText}
              </VButton>
              {last
                ? onFinish && (
                  <VButton className="varo-wizard__finish" disabled={locked || nextDisabled} onClick={() => onFinish()}>
                    {finishText}
                  </VButton>
                )
                : (
                    <VButton className="varo-wizard__next" disabled={navigationDisabled || nextDisabled} onClick={() => position.onUpdate(index + 1)}>
                      {nextText}
                    </VButton>
                  )}
            </Fragment>
          </View>
        </>
      )}
    </View>
  )
}

// Generated from registry/components/robot-chat/react.tsx; edit the Registry source.
import type { HostEventHandler, MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import type { VaroRobotChatOptions, VaroRobotChatPlugin } from './robot-chat.types'
import { Text, View } from '@weapp-vite/react'
import { useEffectEvent, useLayoutEffect, useState } from 'react'
import { cn } from '../../lib/cn'
import { keyboardFields, NativeRobotChat, NativeTextInput } from '../../lib/varo-react-host'
import { mergeStyle } from '../../lib/varo-style'
import { VButton } from './button'

export type { VaroRobotChatController, VaroRobotChatOptions, VaroRobotChatPlugin } from './robot-chat.types'

export interface VRobotChatProps {
  ariaLabel?: string
  className?: ClassValue
  errorText?: string
  id?: string
  loadingText?: string
  onBackHome?: HostEventHandler
  onError?: (error: unknown) => void
  onQueryCallback?: HostEventHandler
  onReady?: () => void
  options: VaroRobotChatOptions
  retryText?: string
  style?: MiniProgramHostProps['style']
}

export interface VRobotOperateCardProps {
  className?: ClassValue
  focus?: boolean
  height?: number
  id?: string
  inputText?: string
  inputing?: boolean
  style?: MiniProgramHostProps['style']
}

function robotPlugin(): VaroRobotChatPlugin {
  if (typeof requirePlugin !== 'function') {
    throw new TypeError('Robot chat requires the WeChat requirePlugin runtime')
  }
  return requirePlugin('varoRobot')
}

const hasOwn = Object.prototype.hasOwnProperty

// Inline configuration, including guide cards, is data. Non-data extensions keep identity semantics.
function sameOption(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) { return true }
  if (Array.isArray(a)) {
    return Array.isArray(b) && a.length === b.length && a.every((item, index) => sameOption(item, b[index]))
  }
  if (!a || typeof a !== 'object' || !b || typeof b !== 'object') { return false }
  if (Object.getPrototypeOf(a) !== Object.prototype || Object.getPrototypeOf(b) !== Object.prototype) { return false }
  const keys = Object.keys(a)
  return keys.length === Object.keys(b).length && keys.every(key =>
    hasOwn.call(b, key) && sameOption(Reflect.get(a, key), Reflect.get(b, key)),
  )
}

// getChatComponent() addresses one global controller, not a particular host node.
let owner: symbol | undefined

export function VRobotChat({
  ariaLabel = '机器人对话',
  className,
  errorText = '机器人连接失败',
  id,
  loadingText = '正在连接机器人',
  onBackHome,
  onError,
  onQueryCallback,
  onReady,
  options,
  retryText = '重新连接',
  style,
}: VRobotChatProps) {
  if (typeof options?.appid !== 'string' || !options.appid.trim()) {
    throw new TypeError('VRobotChat requires a non-empty options.appid')
  }
  const [request, setRequest] = useState(() => ({ options }))
  const [status, setStatus] = useState<'loading' | 'error' | symbol>('loading')
  const ready = useEffectEvent(() => onReady?.())
  const failed = useEffectEvent((error: unknown) => onError?.(error))

  function restart() {
    setRequest({ options })
    setStatus('loading')
  }
  if (!sameOption(request.options, options)) { restart() }

  useLayoutEffect(() => {
    // React Activity preserves state while releasing effects. Never show or
    // dispatch to a retired controller when this tree becomes visible again.
    setStatus('loading')
    const session = Symbol('VRobotChat session')
    let retired = false
    function release() {
      if (owner === session) { owner = undefined }
    }
    async function connect() {
      // Let a discarded mount (including Strict Mode replay) retire before touching the plugin.
      await Promise.resolve()
      if (retired) { return }
      try {
        if (owner) { throw new Error('VRobotChat already has an active session') }
        owner = session
        const plugin = robotPlugin()
        if (typeof plugin?.init !== 'function') { throw new TypeError('VRobotChat requires the varoRobot WeChat plugin') }
        const config = request.options
        await new Promise<void>((success, fail) => {
          plugin.init({ ...config, appid: config.appid.trim(), operateCardHeight: config.operateCardHeight ?? 72, success, fail })
        })
      }
      catch (error) {
        if (retired) { return }
        release()
        setStatus('error')
        failed(error)
        return
      }
      if (retired) { return }
      setStatus(session)
      ready()
    }
    void connect()
    return () => {
      retired = true
      release()
    }
  }, [request])

  if (typeof status === 'symbol') {
    return (
      <NativeRobotChat
        id={id}
        className={cn('varo-robot-chat varo-robot-chat__chat', className)}
        style={style}
        value={{ ariaLabel }}
        onQueryCallback={(event) => { if (owner === status) { onQueryCallback?.(event) } }}
        onBackHome={(event) => { if (owner === status) { onBackHome?.(event) } }}
      />
    )
  }
  return (
    <View id={id} className={cn('varo-robot-chat varo-robot-chat__state', className)} style={style}>
      <Text className={`varo-robot-chat__${status}`}>{status === 'error' ? errorText : loadingText}</Text>
      {status === 'error' && <VButton className="varo-robot-chat__retry" onClick={restart}>{retryText}</VButton>}
    </View>
  )
}

function chatController() {
  const plugin = robotPlugin()
  if (typeof plugin?.getChatComponent !== 'function') { throw new TypeError('VRobotOperateCard requires the varoRobot WeChat plugin') }
  return plugin.getChatComponent()
}

export function VRobotOperateCard({
  className,
  focus = false,
  height = 72,
  id,
  inputText = '',
  inputing = false,
  style,
}: VRobotOperateCardProps) {
  const [source, setSource] = useState(inputText)
  const [draft, setDraft] = useState(inputText)
  if (source !== inputText) {
    setSource(inputText)
    setDraft(inputText)
  }
  function send(text: string) {
    const query = text.trim()
    if (!query) { return }
    chatController().send(query)
    setDraft('')
  }
  const minHeight = Number.isFinite(height) && height ? Math.max(56, height) : 72
  return (
    <View
      id={id}
      className={cn('varo-robot-operate-card', `varo-inputing-${inputing}`, className)}
      style={mergeStyle({ 'min-height': `${minHeight}px` }, style)}
    >
      <NativeTextInput
        className="varo-robot-operate-card__input"
        value={{
          text: draft,
          type: 'text',
          focus,
          autoFocus: false,
          disabled: false,
          password: false,
          maxLength: 140,
          ...keyboardFields(),
          confirmType: 'send',
          ariaLabel: '对话内容',
          placeholder: '请输入问题',
        }}
        onInput={({ detail }) => { if (typeof detail.value === 'string') { setDraft(detail.value) } }}
        onConfirm={({ detail }) => { if (typeof detail.value === 'string') { send(detail.value) } }}
      />
      <VButton className="varo-robot-operate-card__back" size="sm" tone="default" variant="ghost" onClick={() => chatController().backHome()}>
        返回
      </VButton>
      <VButton className="varo-robot-operate-card__send" size="sm" disabled={!draft.trim()} onClick={() => send(draft)}>
        发送
      </VButton>
    </View>
  )
}

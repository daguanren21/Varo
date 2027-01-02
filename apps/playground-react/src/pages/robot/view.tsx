import type { VaroRobotChatOptions } from '@varo-ui/react'
import { VButton, VInput, VNavbar, VRobotChat } from '@varo-ui/react'
import { Text, View } from '@weapp-vite/react'
import { useState } from 'react'

export function TripAssistant() {
  const [id, setId] = useState('')
  const [options, setOptions] = useState<VaroRobotChatOptions>()
  const [status, setStatus] = useState('')

  function leave() {
    setOptions(undefined)
    setStatus('已退出对话')
  }

  function connect() {
    if (!id.trim()) { return }
    setStatus('')
    setOptions({ appid: id.trim(), welcome: '你好，想了解哪些出行信息？' })
    setId('')
  }

  return (
    <>
      <VNavbar
        title="行程助手"
        leftArrow
        leftText={options ? '退出' : '清单'}
        onClickLeft={options ? leave : () => wx.reLaunch({ url: '/pages/index/index' })}
      />
      {options
        ? (
            <VRobotChat
              options={options}
              onReady={() => setStatus('已连接')}
              onError={() => setStatus('请检查插件授权和机器人 AppID，或退出后更换机器人。')}
              onQueryCallback={() => setStatus('已收到查询回调')}
              onBackHome={leave}
            />
          )
        : (
            <View className="trip-assistant">
              <Text className="trip-title">连接微信机器人</Text>
              <Text className="trip-assistant__hint">填写微信对话开放平台分配的机器人 AppID。此页面不保存标识，也不会发送清单内容。</Text>
              <VInput value={id} onChange={setId} placeholder="机器人 AppID" />
              <VButton className="trip-connect" block disabled={!id.trim()} onClick={connect}>开始对话</VButton>
            </View>
          )}
      {status && <Text className="trip-note trip-assistant-status">{status}</Text>}
    </>
  )
}

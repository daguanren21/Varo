import { VButton, VCard, VCell, VCellGroup, VInput, VNavbar, VNetworkBar, VSwitch } from '@varo-ui/react'
import { useKeyboardHeight, useNetworkStatus, usePageWindow } from '@varo-ui/react/page'
import { Text, View } from '@weapp-vite/react'
import { useState } from 'react'
import { AdvancedExamples } from './advanced'

function NetworkReading() {
  const status = useNetworkStatus()
  let label = '未上报'
  if (status?.isConnected === false) { label = '未连接' }
  else if (status?.networkType === 'unknown') { label = status.isConnected ? '已连接' : '类型未知' }
  else if (status) { label = status.networkType === 'wifi' ? 'Wi-Fi' : status.networkType.toUpperCase() }
  return (
    <VCell
      title="网络连接"
      subTitle="设备状态，不代表服务可用"
      desc={<Text className="device-network">{label}</Text>}
      center
    />
  )
}

function keyboardLabel(height: number | null) {
  if (height == null) { return '未上报' }
  return height === 0 ? '已收起' : `${height} px`
}

function KeyboardReading({ lastInputHeight }: { lastInputHeight: number | null }) {
  const height = useKeyboardHeight()
  return (
    <VCell
      title="页面键盘高度"
      subTitle={`输入框最近上报：${keyboardLabel(lastInputHeight)}`}
      desc={<Text className="device-keyboard-height">{keyboardLabel(height)}</Text>}
      center
    />
  )
}

export function DeviceCheck({ onBack, initialExamples = false }: { onBack: () => void, initialExamples?: boolean }) {
  const [examples, setExamples] = useState(initialExamples)
  const metrics = usePageWindow()
  const [details, setDetails] = useState(false)
  const [adjust, setAdjust] = useState(true)
  const [lastInputHeight, setLastInputHeight] = useState<number | null>(null)
  const [text, setText] = useState('')
  const [confirmed, setConfirmed] = useState('')
  const area = metrics?.safeArea
  const wide = metrics && metrics.windowWidth >= 600

  function confirm(value: string) {
    const result = value.trim()
    if (result) { setConfirmed(result) }
  }

  if (examples) { return <AdvancedExamples onBack={() => setExamples(false)} /> }
  return (
    <>
      <VNavbar title="窗口与交互" leftArrow leftText="清单" onClickLeft={onBack} rightText="组件体验" onClickRight={() => setExamples(true)} />
      <VNetworkBar className="device-network-bar" />
      <View className={wide ? 'device-check device-check--wide' : 'device-check'}>
        <VCellGroup title="可用窗口" desc={metrics && (wide ? '双列' : '单列')}>
          {metrics
            ? (
                <>
                  <VCell
                    className="device-window"
                    title={`${metrics.windowWidth} × ${metrics.windowHeight} px`}
                    subTitle={`屏幕 ${metrics.screenWidth} × ${metrics.screenHeight} px`}
                    desc={`${metrics.pixelRatio} 倍像素比`}
                    center
                  />
                  <VCell
                    title="安全区坐标"
                    subTitle={area ? '相对竖屏左上角，单位 px' : '当前设备未返回安全区'}
                    desc={<VSwitch className="device-area" checked={details} disabled={!area} onChange={setDetails} />}
                    center
                  />
                  {area && details && (
                    <>
                      <VCell title="左上角" desc={`${area.left}, ${area.top}`} />
                      <VCell title="右下角" desc={`${area.right}, ${area.bottom}`} />
                    </>
                  )}
                </>
              )
            : <VCell title="暂未获取窗口信息" subTitle="请返回清单，重新打开此页" />}
          <NetworkReading />
          <KeyboardReading lastInputHeight={lastInputHeight} />
          <VCell
            title="键盘弹出时上推页面"
            desc={<VSwitch className="device-adjust" checked={adjust} onChange={setAdjust} />}
            center
          />
        </VCellGroup>
        <VCard title="键盘输入" description="用键盘完成键或下方按钮确认。内容仅在本页显示。">
          <View className="device-editor">
            <VInput
              ariaLabel="测试文字"
              placeholder="输入一段文字"
              value={text}
              maxLength={24}
              clearable
              adjustPosition={adjust}
              confirmType="done"
              onChange={setText}
              onKeyboardHeightChange={({ detail: { height } }) => {
                if (typeof height === 'number' && Number.isFinite(height) && height >= 0) { setLastInputHeight(height) }
              }}
              onConfirm={({ detail }) => {
                const value = typeof detail.value === 'string' ? detail.value : text
                setText(value)
                confirm(value)
              }}
            />
            <VButton className="device-confirm" block disabled={!text.trim()} onClick={() => confirm(text)}>确认输入</VButton>
            <Text className="device-result">{confirmed ? `上次确认：${confirmed}` : '尚未确认'}</Text>
          </View>
        </VCard>
      </View>
    </>
  )
}

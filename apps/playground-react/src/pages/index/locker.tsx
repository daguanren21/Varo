import type { TimeSelectValue } from '@varo-ui/react'
import { VButton, VInputOtp, VNavbar, VNoticeBar, VRate, VShortPassword, VSteps } from '@varo-ui/react'
import { Text, View } from '@weapp-vite/react'
import { useState } from 'react'
import { PickupBooking, pickupLabel } from './pickup-booking'
import { LockerQuote } from './quote'

const steps = ['取件号', '开箱码', '体验评分']

export function LockerPractice({ onBack }: { onBack: () => void }) {
  const [step, setStep] = useState(0)
  const [invalid, setInvalid] = useState(false)
  const [rating, setRating] = useState(0)
  const [panel, setPanel] = useState<'quote' | 'booking'>()
  const [pickup, setPickup] = useState<TimeSelectValue>()
  const editing = panel === 'booking'

  if (panel === 'quote') { return <LockerQuote onBack={() => setPanel(undefined)} /> }

  function complete(value: string) {
    if (value !== (step === 0 ? '0123' : '0246')) {
      setInvalid(true)
      return
    }
    setInvalid(false)
    setStep(step + 1)
  }

  function restart() {
    setStep(0)
    setInvalid(false)
    setRating(0)
    setPickup(undefined)
  }

  return (
    <>
      <VNavbar
        key={editing ? 'booking' : 'practice'}
        title="行李寄存演练"
        leftArrow
        leftText="返回"
        onClickLeft={editing ? undefined : onBack}
        rightText={step === 0 ? '费用试算' : undefined}
        onClickRight={editing ? undefined : () => { setInvalid(false); setPanel('quote') }}
      />
      <VNoticeBar className="locker-notice" tone="info" wrapable text="仅在本页演示。请使用示例数字，不要输入真实验证码或密码。" />
      <VSteps items={steps} current={step} className="locker-steps" />
      <View className="locker-panel">
        {step === 0 && (
          <>
            <Text className="trip-title">输入示例取件号 0123</Text>
            <VInputOtp length={4} disabled={editing} invalid={invalid} onChange={() => setInvalid(false)} onComplete={complete} />
          </>
        )}
        {step === 1 && (
          <>
            <Text className="trip-title">依次点按 0、2、4、6</Text>
            <VShortPassword
              length={4}
              defaultVisible
              closeText="收起"
              deleteText="删除"
              onChange={() => setInvalid(false)}
              onComplete={complete}
            />
          </>
        )}
        {step === 2 && (
          <>
            <Text className="trip-title">演练完成，体验如何？</Text>
            <VRate value={rating} onChange={setRating} />
            <Text>{rating ? `本次评分：${rating} 分` : '点按星星评分'}</Text>
          </>
        )}
        {invalid && <Text className="locker-error">与示例不符，请修改后重试</Text>}
      </View>
      {step === 0
        ? (
            <View className="locker-pickup">
              <Text className="locker-pickup__summary">{pickup ? `模拟预约：${pickupLabel(pickup)}` : '可选：演练预约取件，不影响取件号输入。'}</Text>
              <VButton
                key={editing ? 'locked' : 'open'}
                className="locker-pickup__open"
                variant="outline"
                disabled={editing}
                onClick={() => setPanel('booking')}
              >
                {pickup ? '改约' : '预约取件'}
              </VButton>
            </View>
          )
        : <VButton className="locker-reset" block variant="outline" onClick={restart}>重新演练</VButton>}
      {editing && (
        <PickupBooking
          current={pickup}
          onClose={() => setPanel(undefined)}
          onApply={(next) => {
            setPickup(next)
            setPanel(undefined)
          }}
        />
      )}
    </>
  )
}

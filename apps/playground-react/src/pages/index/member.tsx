import type { ProfileDraft } from '../../components/blocks/profile-edit'
import type { RetailProfileAction } from '../../components/blocks/retail-profile'
import type { RetailOrderSummary } from '../../lib/retail'
import type { SupplyDestination } from './supply-data'
import { VButton, VCoupon, VResult, VSpace } from '@varo-ui/react'
import { Text, View } from '@weapp-vite/react'
import { useState } from 'react'
import { LoginForm } from '../../components/blocks/login-form'
import { ProfileCard } from '../../components/blocks/profile-card'
import { ProfileEdit } from '../../components/blocks/profile-edit'
import { RetailProfile } from '../../components/blocks/retail-profile'
import { AddressBook } from './address-book'
import { SupplyOrders } from './orders'
import { offers } from './supply-data'

const ownedCoupons = offers.filter(offer => offer.owned)
const credits = [
  { label: '入会礼', points: 2000 },
  { label: '出行奖励', points: 680 },
]
const points = credits.reduce((total, credit) => total + credit.points, 0)

const cities = [
  { label: '杭州', value: 0 },
  { label: '苏州', value: 1 },
  { label: '上海', value: 2 },
  { label: '南京', value: 3 },
]

export interface SupplyPreferences {
  profile: ProfileDraft
  addresses: readonly SupplyDestination[]
}

interface SupplyMemberProps {
  preferences: SupplyPreferences
  onChange: (preferences: SupplyPreferences) => void
  orders: readonly RetailOrderSummary[]
  onOrdersChange: (orders: RetailOrderSummary[]) => void
  onRebuy: (productId: string) => void
  onCart: () => void
}

function MemberSettings({ preferences, onChange, onOpen }: Pick<SupplyMemberProps, 'preferences' | 'onChange'> & {
  onOpen: (action: RetailProfileAction) => void
}) {
  const [editing, setEditing] = useState(false)
  const { profile, addresses } = preferences
  const city = cities.find(item => item.value === profile.city)
  if (editing) {
    return (
      <ProfileEdit
        title="编辑资料 · 请用虚构号码"
        cities={cities}
        initialProfile={profile}
        onCancel={() => setEditing(false)}
        onSubmit={(next) => {
          onChange({ ...preferences, profile: next })
          setEditing(false)
        }}
      />
    )
  }

  const stats = [
    { label: '积分', value: points, action: 'points' },
    { label: '收货地址', value: addresses.length, action: 'addresses' },
    { label: '优惠券', value: ownedCoupons.length, action: 'coupons' },
  ] as const
  return (
    <ProfileCard
      user={{ name: profile.name, status: 'PLUS', subtitle: city?.label ?? '未选择城市' }}
      stats={stats}
      onEdit={() => setEditing(true)}
      onSelectStat={({ index }) => onOpen(stats[index].action)}
    >
      <Text className="supply-profile-bio">{profile.bio || '还没有填写个人简介'}</Text>
      <Text className="supply-profile-scope">仅本次示例可见，离开出行补给后重置。</Text>
    </ProfileCard>
  )
}

const demoPhone = '00000000000'

function LoginPractice() {
  const [remembered, setRemembered] = useState<boolean>()
  const [feedback, setFeedback] = useState<'phone' | 'help'>()

  if (remembered !== undefined) {
    return (
      <VResult
        className="supply-login-result"
        status="info"
        title="已收到表单事件"
        description={`记住我：${remembered ? '开启' : '关闭'}。未登录真实账户，也未保存任何登录信息。`}
        primary={{ text: '重新演练', onClick: () => setRemembered(undefined) }}
      />
    )
  }
  return (
    <LoginForm
      title="登录演练"
      submitText="提交演练"
      initialPhone={demoPhone}
      initialRemember={false}
      description={feedback === 'help'
        ? '这里不会发起密码找回。请用示例号码 00000000000 和演练文字 demo 重试。'
        : '仅在本页演练。请保留示例号码，密码填 demo，不要输入真实账号或密码。'}
      error={feedback === 'phone' ? '请使用示例号码 00000000000，并重新输入演练密码。' : undefined}
      onForgotPassword={() => setFeedback('help')}
      onSubmit={({ phone, remember }) => {
        if (phone !== demoPhone) { setFeedback('phone'); return }
        setFeedback(undefined)
        setRemembered(remember)
      }}
    />
  )
}

export function SupplyMember({ preferences, onChange, orders, onOrdersChange, onRebuy, onCart }: SupplyMemberProps) {
  const [section, setSection] = useState<RetailProfileAction | 'login'>()
  function back() { setSection(undefined) }

  if (!section) {
    const orderCounts: Partial<Record<RetailOrderSummary['status'], number>> = {}
    for (const { status } of orders) { orderCounts[status] = (orderCounts[status] ?? 0) + 1 }
    return (
      <>
        <RetailProfile
          memberId="travel-demo"
          name={preferences.profile.name}
          level="PLUS"
          description="本地示例 · 离开出行补给后重置"
          points={points}
          addressCount={preferences.addresses.length}
          couponCount={ownedCoupons.length}
          orderCounts={orderCounts}
          onAction={setSection}
        />
        <VButton block className="supply-login-open" variant="outline" onClick={() => setSection('login')}>登录演练</VButton>
      </>
    )
  }

  if (section === 'addresses') {
    return <AddressBook items={preferences.addresses} onChange={addresses => onChange({ ...preferences, addresses })} onBack={back} />
  }

  function content(action: Exclude<RetailProfileAction, 'addresses'>) {
    switch (action) {
      case 'settings':
        return <MemberSettings preferences={preferences} onChange={onChange} onOpen={setSection} />
      case 'points':
        return (
          <VSpace direction="vertical" align="stretch" gap={12}>
            <Text className="trip-title">{`会员积分 ${points}`}</Text>
            {credits.map(credit => (
              <VSpace key={credit.label} justify="space-between">
                <Text>{credit.label}</Text>
                <Text>{`+${credit.points}`}</Text>
              </VSpace>
            ))}
            <Text>仅为示例积分，不能兑换或抵扣。</Text>
          </VSpace>
        )
      case 'coupons':
        return (
          <VSpace direction="vertical" align="stretch" gap={12}>
            <Text className="trip-title">我的优惠券</Text>
            {ownedCoupons.map(item => (
              <VCoupon
                key={item.id}
                couponId={item.id}
                title={item.title}
                cents={item.amount}
                description={`满 ${item.minimum / 100} 元可用`}
                validity="仅限本地试算"
                status="owned"
                labels={{ owned: '去购物车' }}
                onSelect={onCart}
              />
            ))}
            <Text>在购物车勾选商品后选择优惠券。试算中临时领取的券不会存入会员账户。</Text>
          </VSpace>
        )
      default:
        return (
          <>
            {action === 'service' && (
              <View className="supply-order-note">在历史凭证中登记模拟售后，再到会员中心的「售后中」查看进度。此操作不会发起真实退款。</View>
            )}
            <SupplyOrders
              orders={orders}
              initialReceipt={action === 'service'}
              initialStatus={action === 'orders' || action === 'service' ? 'all' : action}
              onChange={onOrdersChange}
              onRebuy={onRebuy}
            />
          </>
        )
    }
  }

  return (
    <>
      <VButton className="supply-member-back" variant="text" onClick={back}>返回会员中心</VButton>
      {section === 'login' ? <LoginPractice /> : content(section)}
    </>
  )
}

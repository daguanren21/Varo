import { VButton, VConfigProvider, VEmpty, VPagination, VSegmented, VSwitch } from '@varo-ui/react'
import { usePagination } from '@varo-ui/react/hooks/use-pagination'
import { Text, View } from '@weapp-vite/react'
import { useState } from 'react'

const languages = [{ label: '简体中文', value: 'zh-CN' }, { label: 'English', value: 'en-US' }] as const

export function ConfigDemo() {
  const [locale, setLocale] = useState<'zh-CN' | 'en-US'>('zh-CN')
  const [large, setLarge] = useState(false)
  const { page, pageCount, goTo } = usePagination({ pageCount: 3 })
  const english = locale === 'en-US'
  return (
    <>
      <VSegmented options={languages} value={locale} onChange={setLocale} block />
      <View className="adv-setting">
        <Text>{english ? 'Large controls' : '大号控件'}</Text>
        <VSwitch className="adv-size" checked={large} onChange={setLarge} />
      </View>
      <VConfigProvider className="adv-config" locale={locale} size={large ? 'lg' : 'md'} defaults={{ button: { shape: 'round' }, pagination: { mode: 'simple' } }}>
        <VEmpty />
        <VPagination pageCount={pageCount} value={page} onChange={goTo} />
        <VButton block disabled={page === 1} onClick={() => goTo(1)}>{english ? 'First page' : '回到首页'}</VButton>
      </VConfigProvider>
    </>
  )
}

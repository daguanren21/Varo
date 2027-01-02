import type { ColorSchemePreference } from '@varo-ui/react/page'
import { createTheme, VButton, VConfigProvider, VEmpty, VPagination, VSegmented, VSwitch } from '@varo-ui/react'
import { usePagination } from '@varo-ui/react/hooks/use-pagination'
import { useColorScheme } from '@varo-ui/react/page'
import { Text, View } from '@weapp-vite/react'
import { useState } from 'react'

const languages = [{ label: '简体中文', value: 'zh-CN' }, { label: 'English', value: 'en-US' }] as const
const schemes = {
  'zh-CN': [{ label: '跟随系统', value: 'system' }, { label: '浅色', value: 'light' }, { label: '深色', value: 'dark' }],
  'en-US': [{ label: 'System', value: 'system' }, { label: 'Light', value: 'light' }, { label: 'Dark', value: 'dark' }],
} as const
const light = createTheme({ primary: '#075985', success: '#13b248', warning: '#fa9200', error: '#eb3437', neutral: '#303133' })
const dark = createTheme({ ...light.seed, primary: '#7dd3fc', mode: 'dark' })

export function ConfigDemo() {
  const [locale, setLocale] = useState<'zh-CN' | 'en-US'>('zh-CN')
  const [large, setLarge] = useState(false)
  const [preference, setPreference] = useState<ColorSchemePreference>('system')
  const scheme = useColorScheme(preference)
  const { page, pageCount, goTo } = usePagination({ pageCount: 3 })
  const english = locale === 'en-US'
  return (
    <>
      <VSegmented className="adv-locale" options={languages} value={locale} onChange={setLocale} block />
      <VSegmented className="adv-scheme" options={schemes[locale]} value={preference} onChange={setPreference} block />
      <View className="adv-setting">
        <Text>{english ? 'Large controls' : '大号控件'}</Text>
        <VSwitch className="adv-size" checked={large} onChange={setLarge} />
      </View>
      <VConfigProvider
        className="adv-config"
        theme={scheme === 'dark' ? dark : light}
        locale={locale}
        size={large ? 'lg' : 'md'}
        defaults={{ button: { shape: 'round' }, pagination: { mode: 'simple' } }}
      >
        <VEmpty />
        <VPagination pageCount={pageCount} value={page} onChange={goTo} />
        <VButton block disabled={page === 1} onClick={() => goTo(1)}>{english ? 'First page' : '回到首页'}</VButton>
      </VConfigProvider>
    </>
  )
}

import { View } from '@weapp-vite/react'
import { useState } from 'react'
import { BrandButton } from '../../components/ui/brand-button'

const saveClasses = { label: 'kit-label' }
const modes = ['system', 'light', 'dark'] as const
const labels = ['跟随系统', '浅色', '深色']

export function KitPage() {
  const [saved, setSaved] = useState(false)
  const [mode, setMode] = useState(0)
  return (
    <View className="flex flex-wrap items-center gap-3 p-4">
      <BrandButton
        scheme={modes[mode]}
        tone={saved ? 'quiet' : 'primary'}
        size="lg"
        className="px-6"
        classNames={saveClasses}
        onClick={() => setSaved(!saved)}
      >
        {saved ? '已收藏' : '收藏路线'}
      </BrandButton>
      <BrandButton tone="quiet" onClick={() => setMode((mode + 1) % modes.length)}>
        {`外观：${labels[mode]}`}
      </BrandButton>
    </View>
  )
}

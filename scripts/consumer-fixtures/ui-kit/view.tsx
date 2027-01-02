import { useState } from 'react'
import { BrandButton } from '../../components/ui/brand-button'

export function KitPage() {
  const [saved, setSaved] = useState(false)
  return (
    <BrandButton tone={saved ? 'quiet' : 'primary'} className="px-6" onClick={() => setSaved(!saved)}>
      {saved ? '已收藏' : '收藏路线'}
    </BrandButton>
  )
}

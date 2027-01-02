// Generated from registry/components/image/react.tsx; edit the Registry source.
import type { HostEventHandler, MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import { useImageRoot as createImageRoot, ref } from '@varo-ui/headless'
import { View } from '@weapp-vite/react'
import { useReducer, useState } from 'react'
import { cn } from '../../lib/cn'
import { NativeImage } from '../../lib/varo-react-host'
import { cssSize, mergeStyle } from '../../lib/varo-style'

const modeByFit = {
  'contain': 'aspectFit',
  'cover': 'aspectFill',
  'fill': 'scaleToFill',
  'none': 'center',
  'scale-down': 'aspectFit',
} as const

export interface VImageProps {
  alt?: string
  className?: ClassValue
  errorText?: string
  fit?: keyof typeof modeByFit
  height?: number | string
  id?: string
  lazyLoad?: boolean
  loadingText?: string
  onClick?: HostEventHandler
  onError?: HostEventHandler
  onLoad?: HostEventHandler
  radius?: number | string
  round?: boolean
  showError?: boolean
  showLoading?: boolean
  src?: string
  style?: MiniProgramHostProps['style']
  width?: number | string
}

export function VImage(props: VImageProps) {
  // Give each request its own headless state and host event target, even for A → B → A.
  return <ImageRequest key={props.src ?? ''} {...props} />
}

function ImageRequest(props: VImageProps) {
  const { alt = '', fit = 'fill', height, radius, round, src = '', width } = props
  const [{ state, events }] = useState(() => createImageRoot({ src: ref(src) }))
  const [, refresh] = useReducer(version => version + 1, 0)
  const failed = !state.hasSource.value || state.failed.value
  const loading = !failed && state.loading.value && props.showLoading !== false
  const error = failed && props.showError !== false
  const dimensions: Record<string, string> = {}
  if (width != null) { dimensions.width = cssSize(width, 0) }
  if (height != null) { dimensions.height = cssSize(height, 0) }
  if (round) { dimensions['border-radius'] = '999px' }
  else if (radius != null) { dimensions['border-radius'] = cssSize(radius, 0) }

  return (
    <View
      id={props.id}
      className={cn(
        'varo-image',
        `varo-error-${failed}`,
        `varo-loaded-${!state.loading.value}`,
        (loading || error) && 'varo-image__placeholder',
        loading && 'varo-image__loading',
        error && 'varo-image__error',
        props.className,
      )}
      style={mergeStyle(dimensions, props.style)}
      onTap={props.onClick}
    >
      {!failed && (
        <NativeImage
          className="varo-image__img"
          value={{ src, mode: modeByFit[fit], lazyLoad: props.lazyLoad ?? false, alt }}
          onLoad={(event) => {
            if (!state.loading.value) { return }
            events.load()
            refresh()
            props.onLoad?.(event)
          }}
          onError={(event) => {
            if (!state.loading.value) { return }
            events.error()
            refresh()
            props.onError?.(event)
          }}
        />
      )}
      {loading && props.loadingText}
      {error && (props.errorText ?? alt)}
    </View>
  )
}

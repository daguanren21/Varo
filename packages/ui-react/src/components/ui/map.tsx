// Generated from registry/components/map/react.tsx; edit the Registry source.
import type { HostEventHandler, MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import type { VaroMapCircle, VaroMapMarker, VaroMapPoint, VaroMapPolyline } from './map.types'
import { cn } from '../../lib/cn'
import { NativeMap } from '../../lib/varo-react-host'
import { cssSize, mergeStyle } from '../../lib/varo-style'

export type { VaroMapCallout, VaroMapCircle, VaroMapMarker, VaroMapPoint, VaroMapPolyline } from './map.types'

export interface VMapProps extends VaroMapPoint {
  ariaLabel?: string
  children?: ReactNode
  circles?: readonly VaroMapCircle[]
  className?: ClassValue
  enableRotate?: boolean
  enableSatellite?: boolean
  enableScroll?: boolean
  enableTraffic?: boolean
  enableZoom?: boolean
  height?: number | string
  includePoints?: readonly VaroMapPoint[]
  mapId: string
  markers?: readonly VaroMapMarker[]
  maxScale?: number
  minScale?: number
  onAnchorPointTap?: HostEventHandler
  onCalloutTap?: HostEventHandler
  onControlTap?: HostEventHandler
  onError?: HostEventHandler
  onLabelTap?: HostEventHandler
  onMarkerTap?: HostEventHandler
  onPointTap?: HostEventHandler
  onRegionChange?: HostEventHandler
  onUpdated?: HostEventHandler
  polygons?: readonly Record<string, unknown>[]
  polylines?: readonly VaroMapPolyline[]
  rotate?: number
  scale?: number
  showCompass?: boolean
  showLocation?: boolean
  showScale?: boolean
  skew?: number
  style?: MiniProgramHostProps['style']
  subkey?: string
  width?: number | string
}

export function VMap({
  ariaLabel = '地图',
  children,
  circles = [],
  className,
  enableRotate = false,
  enableSatellite = false,
  enableScroll = true,
  enableTraffic = false,
  enableZoom = true,
  height = 240,
  includePoints = [],
  latitude,
  longitude,
  mapId,
  markers = [],
  maxScale = 20,
  minScale = 3,
  onAnchorPointTap,
  onCalloutTap,
  onControlTap,
  onError,
  onLabelTap,
  onMarkerTap,
  onPointTap,
  onRegionChange,
  onUpdated,
  polygons = [],
  polylines = [],
  rotate = 0,
  scale = 14,
  showCompass = false,
  showLocation = false,
  showScale = false,
  skew = 0,
  style,
  subkey = '',
  width = '100%',
}: VMapProps) {
  if (!mapId.trim()) { throw new TypeError('VMap requires a non-empty mapId') }
  if (!Number.isFinite(latitude) || Math.abs(latitude) > 90 || !Number.isFinite(longitude) || Math.abs(longitude) > 180) {
    throw new RangeError('VMap requires valid latitude and longitude')
  }
  if (!Number.isFinite(scale) || !Number.isFinite(minScale) || !Number.isFinite(maxScale) || minScale > maxScale) {
    throw new RangeError('VMap requires finite scale values with minScale <= maxScale')
  }
  return (
    <NativeMap
      key={mapId}
      id={mapId}
      className={cn('varo-map', className)}
      style={mergeStyle({ 'width': cssSize(width, 320), 'height': cssSize(height, 240), 'max-width': 'min(100%, 100vw)', 'max-height': '720px' }, style)}
      value={{
        ariaLabel,
        circles,
        enableRotate,
        enableSatellite,
        enableScroll,
        enableTraffic,
        enableZoom,
        includePoints,
        latitude,
        longitude,
        markers,
        maxScale,
        minScale,
        polygons,
        polylines,
        rotate,
        scale: Math.min(maxScale, Math.max(minScale, scale)),
        showCompass,
        showLocation,
        showScale,
        skew,
        subkey,
      }}
      onAnchorPointTap={onAnchorPointTap}
      onCalloutTap={onCalloutTap}
      onControlTap={onControlTap}
      onError={onError}
      onLabelTap={onLabelTap}
      onMarkerTap={onMarkerTap}
      onPoiTap={onPointTap}
      onRegionChange={onRegionChange}
      onBegin={onRegionChange}
      onEnd={onRegionChange}
      onUpdated={onUpdated}
    >
      {children}
    </NativeMap>
  )
}

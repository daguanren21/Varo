// Generated from registry/components/network-bar/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { useLayoutEffect, useState } from 'react'
import { useVaroConfig } from '../../lib/varo-config'
import { useNetworkStatus, useReactPage } from '../../lib/varo-react-page'
import { VNoticeBar } from './notice-bar'

export interface VNetworkBarProps {
  action?: ReactNode
  className?: ClassValue
  id?: string
  offlineText?: string
  recoveryDuration?: number
  recoveryText?: string
  style?: MiniProgramHostProps['style']
}

function NetworkMessage({
  action,
  className,
  id,
  offlineText,
  recoveryDuration = 2000,
  recoveryText,
  style,
}: VNetworkBarProps) {
  const { messages } = useVaroConfig()
  const status = useNetworkStatus()
  const connected = status?.isConnected
  const recovery = status?.lastRecovery
  const [dismissed, setDismissed] = useState(recovery)
  const recovering = connected && recovery != null && recovery !== dismissed
  if (!Number.isInteger(recoveryDuration) || recoveryDuration < 0 || recoveryDuration > 2147483647) {
    throw new RangeError('VNetworkBar recoveryDuration must be an integer from 0 to 2147483647 ms')
  }

  useLayoutEffect(() => {
    if (!recovering) { return }
    if (!recoveryDuration) { setDismissed(recovery); return }
    const timer = setTimeout(setDismissed, recoveryDuration, recovery)
    return () => clearTimeout(timer)
  }, [recovering, recovery, recoveryDuration])

  if (connected !== false && !(recovering && recoveryDuration)) { return null }
  return (
    <VNoticeBar
      id={id}
      className={['varo-network-bar', className]}
      style={style}
      tone={connected ? 'success' : 'warning'}
      text={connected ? recoveryText ?? messages.recovered : offlineText ?? messages.offline}
      action={connected ? undefined : action}
      wrapable
    />
  )
}

export function VNetworkBar(props: VNetworkBarProps) {
  // Don't carry a recovery timer or a previous outage across page visits.
  return useReactPage().visible ? <NetworkMessage {...props} /> : null
}

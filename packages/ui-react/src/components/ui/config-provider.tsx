// Generated from registry/components/config-provider/react.tsx; edit the Registry source.
import type { VaroConfigOptions } from '../../lib/varo-config'
import type { VThemeProviderProps } from './theme-provider'
import { View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { ConfigScope } from '../../lib/varo-config'
import { useThemeStyle } from './theme-provider-style'

export { enUS, useVaroConfig, zhCN } from '../../lib/varo-config'
export type { VaroConfig, VaroConfigOptions, VaroDefaults, VaroLocale, VaroMessages, VaroSize } from '../../lib/varo-config'

export type VConfigProviderProps = VaroConfigOptions & Omit<VThemeProviderProps, 'config' | 'theme' | 'variables'> & (
  | Pick<VThemeProviderProps, 'theme' | 'variables'>
  | { theme?: undefined, variables?: never }
)

export function VConfigProvider({ children, id, className, style, theme, variables, ...options }: VConfigProviderProps) {
  const classes = cn(theme && 'varo-theme-provider', 'varo-config-provider', className)
  const resolvedStyle = useThemeStyle(theme, variables, style)
  return (
    <View id={id} className={classes} style={resolvedStyle}>
      <ConfigScope {...options}>{children}</ConfigScope>
    </View>
  )
}

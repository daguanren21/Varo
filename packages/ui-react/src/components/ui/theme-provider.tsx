// Generated from registry/components/theme-provider/react.tsx; edit the Registry source.
import type { ThemeCssVariableOverrides, ThemeDefinition } from '@varo-ui/theme/weapp'
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import type { VaroConfigOptions } from '../../lib/varo-config'
import { View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { ConfigScope } from '../../lib/varo-config'
import { useThemeStyle } from './theme-provider-style'

export { createTheme, mergeThemeOverrides } from '@varo-ui/theme/weapp'
export type { ThemeCssVariableOverrides, ThemeCssVariables, ThemeDefinition } from '@varo-ui/theme/weapp'

export interface VThemeProviderProps {
  config?: VaroConfigOptions
  children?: ReactNode
  className?: ClassValue
  id?: string
  style?: MiniProgramHostProps['style']
  theme: ThemeDefinition
  variables?: ThemeCssVariableOverrides
}

export function VThemeProvider({ children, className, config, id, style, theme, variables }: VThemeProviderProps) {
  if (theme === undefined) { throw new TypeError('VThemeProvider requires a theme') }
  const resolvedStyle = useThemeStyle(theme, variables, style)
  return (
    <View id={id} className={cn('varo-theme-provider', className)} style={resolvedStyle}>
      <ConfigScope {...config}>{children}</ConfigScope>
    </View>
  )
}

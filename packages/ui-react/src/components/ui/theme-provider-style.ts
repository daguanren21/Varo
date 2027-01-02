// Generated from registry/components/theme-provider/react-style.ts; edit the Registry source.
import type { ThemeCssVariableOverrides, ThemeDefinition } from '@varo-ui/theme/weapp'
import type { MiniProgramHostProps } from '@weapp-vite/react'
import { createWeappThemeStyle } from '@varo-ui/theme/weapp'
import { useMemo } from 'react'
import { cssValue } from '../../lib/varo-style'

const hasOwn = Object.prototype.hasOwnProperty

function isSingleValue(value: string) {
  if (typeof value !== 'string' || !cssValue(value).trim() || /[!:@[\]\r\n]/.test(value)) { return false }
  // An unfinished function would consume the declarations following this token.
  let depth = 0
  for (const char of value) {
    if (char === '(') { depth++ }
    if (char === ')' && --depth < 0) { return false }
  }
  return depth === 0
}

function isVariableName(name: string): name is `--${string}` {
  return /^--[\w\u0080-\uFFFF-]+$/.test(name)
}

function themeDeclarations(theme: ThemeDefinition, variables: ThemeCssVariableOverrides = {}) {
  let overrides = variables
  for (const name in variables) {
    if (!hasOwn.call(variables, name)) { continue }
    if (!isVariableName(name)) { throw new TypeError(`Invalid theme CSS variable: ${name}`) }
    if (variables[name] === undefined) {
      if (overrides === variables) { overrides = { ...variables } }
      delete overrides[name]
    }
  }
  const tokens = createWeappThemeStyle(theme, { variables: overrides })
  let css = ''
  for (const [name, value] of Object.entries(tokens)) {
    if (!isSingleValue(value)) { throw new TypeError(`Invalid theme CSS variable: ${name}`) }
    css += `${name}:${value};`
  }
  return css
}

// The native object serializer kebab-cases even case-sensitive custom properties.
// Keep its numeric style semantics while emitting the entire style as a string.
const unitless: Record<string, true> = {
  flex: true,
  flexGrow: true,
  flexShrink: true,
  fontWeight: true,
  lineHeight: true,
  opacity: true,
  order: true,
  zIndex: true,
}

function explicitStyle(style: MiniProgramHostProps['style']) {
  if (typeof style === 'string') { return style }
  if (!style) { return '' }
  let css = ''
  for (const [key, value] of Object.entries(style)) {
    if (value == null) { continue }
    const name = key.startsWith('--') ? key : key.replace(/[A-Z]/g, char => `-${char.toLowerCase()}`)
    const unit = typeof value === 'number' && !hasOwn.call(unitless, key) ? 'px' : ''
    css += `${name}:${value}${unit};`
  }
  return css
}

export function useThemeStyle(theme: ThemeDefinition | undefined, variables: ThemeCssVariableOverrides | undefined, style: MiniProgramHostProps['style']) {
  const css = useMemo(() => theme === undefined ? '' : themeDeclarations(theme, variables), [theme, variables])
  return css ? css + explicitStyle(style) : style
}

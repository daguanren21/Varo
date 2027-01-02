// @vitest-environment node
import type { ThemeCssVariableOverrides, ThemeDefinition, VThemeProviderProps } from '../src'
import { Text } from '@weapp-vite/react'
import { act } from 'react'
import { expect, it } from 'vitest'
import { createTheme, mergeThemeOverrides, VThemeProvider } from '../src'
import { mount } from './host'

const light: ThemeDefinition = createTheme({
  primary: '#07c160',
  success: '#13b248',
  warning: '#fa9200',
  error: '#eb3437',
  neutral: '#303133',
})
const dark = mergeThemeOverrides(createTheme({ ...light.seed, mode: 'dark', primary: '#283855' }), {
  components: { button: { borderRadius: '23rpx' } },
})

it('replaces page tokens, removes old overrides and preserves explicit native styles', () => {
  const props: VThemeProviderProps = {
    theme: light,
    id: 'shop',
    className: ['shop-shell', { compact: true }],
    variables: { '--BrandTone': '#2c5684', '--brandtone': '#ddd', '--varo-ui-text': 'var(--BrandTone)' },
    style: { 'paddingTop': 8, 'opacity': 0.5, 'minWidth': null, '--TitleGap': '4rpx' },
  }
  const page = mount(<VThemeProvider {...props}><Text>Shop</Text></VThemeProvider>)
  const provider = page.nodes()[0]
  expect(provider).toMatchObject({ nn: 'view', p: { id: 'shop' } })
  expect(provider.cl).toContain('varo-theme-provider')
  expect(provider.cl).toContain('shop-shell compact')
  expect(provider.cn![0].cn![0].v).toBe('Shop')
  expect(provider.st).toContain('--BrandTone:#2c5684;')
  expect(provider.st).toContain('--brandtone:#ddd;')
  expect(provider.st).toContain('--varo-ui-text:var(--BrandTone);')
  expect(provider.st).toContain('padding-top:8px;')
  expect(provider.st).toContain('opacity:0.5;')
  expect(provider.st).toContain('--TitleGap:4rpx;')
  expect(provider.st).not.toContain('min-width:')

  page.root.render(<VThemeProvider theme={light} variables={{ '--varo-ui-text': undefined }} />)
  const reset = page.nodes()[0].st
  expect(reset).toContain(`--varo-ui-text:${light.semantic.textBase};`)
  expect(reset).not.toMatch(/BrandTone|brandtone|TitleGap|undefined/)

  const style = 'padding:2rpx;--varo-ui-text:var(--PageInk)'
  page.root.render(<VThemeProvider theme={dark} style={style} />)
  const updated = page.nodes()[0].st
  expect(updated).toContain('--varo-ui-primary:#283855;')
  expect(updated).toContain(`--varo-ui-bg:${dark.semantic.surfaceElevated};`)
  expect(updated).toContain('--varo-ui-button-radius:23rpx;')
  expect(updated?.endsWith(style)).toBe(true)
})

it('scopes nested providers independently of siblings and other page roots', () => {
  const page = mount(
    <>
      <VThemeProvider theme={light} variables={{ '--varo-ui-primary': '#fed' }}>
        <VThemeProvider theme={dark} variables={{ '--LocalGap': 'calc(2px + var(--Gutter, 4rpx))' }}>
          <Text>Nested</Text>
        </VThemeProvider>
      </VThemeProvider>
      <VThemeProvider theme={light} />
    </>,
  )
  const other = mount(<VThemeProvider theme={light} />)
  const [outer, sibling] = page.nodes()
  const inner = outer.cn![0]
  expect(inner.cn![0].cn![0].v).toBe('Nested')
  expect(inner.st).toContain('--varo-ui-primary:#283855;')
  expect(inner.st).toContain('--LocalGap:calc(2px + var(--Gutter, 4rpx));')
  expect(outer.st).toContain('--varo-ui-primary:#fed;')
  expect(outer.st).not.toContain('--LocalGap')
  expect(sibling.st).toContain('--varo-ui-primary:#07c160;')
  expect(sibling.st).not.toContain('--LocalGap')
  expect(other.nodes()[0].st).toBe(sibling.st)
})

it('updates contrasting foregrounds and focus with fills while honoring explicit pairs', () => {
  const variables: ThemeCssVariableOverrides = {
    '--varo-ui-primary': '#000',
    '--varo-ui-primary-hover': '#fff',
    '--varo-ui-surface': '#101010',
    '--varo-ui-success': 'var(--BrandSuccess)',
    '--varo-ui-success-foreground': 'var(--BrandSuccessInk)',
  }
  const page = mount(<VThemeProvider theme={light} variables={variables} />)
  const css = page.nodes()[0].st
  expect(css).toContain('--varo-ui-primary-foreground:#ffffff;')
  expect(css).toContain('--varo-ui-primary-hover-foreground:#000000;')
  expect(css).toContain('--varo-ui-focus:#ffffff;')
  expect(css).toContain('--varo-ui-success-foreground:var(--BrandSuccessInk);')
  page.root.render(<VThemeProvider theme={light} />)
  const reset = page.nodes()[0].st
  expect(reset).toContain('--varo-ui-primary-foreground:#000000;')
  expect(reset).toContain('--varo-ui-focus:#000000;')
  expect(reset).not.toContain('BrandSuccess')
})

it.each([
  ['color', 'red'],
  ['--', 'red'],
  ['--bad name', 'red'],
  ['--x:red;display', 'none'],
  ['--x', 'red;display:none'],
  ['--x', 'URL(https://example.org/file)'],
  ['--x', 'url(/file)'],
  ['--x', 'u/**/rl(/file)'],
  ['--x', 'var(--incomplete'],
  ['--x', '   '],
])('rejects invalid theme declaration %s: %s', (name, value) => {
  expect(() => act(() => {
    mount(<VThemeProvider theme={light} variables={{ [name]: value }} />)
  })).toThrow('Invalid theme CSS variable')
})

it('also rejects declaration injection via semantic token overrides', () => {
  const theme = mergeThemeOverrides(light, { semantic: { textBase: 'blue;opacity:0' } })
  expect(() => act(() => { mount(<VThemeProvider theme={theme} />) })).toThrow('Invalid theme CSS variable')
})

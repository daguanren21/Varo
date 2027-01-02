// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import { expect, it, vi } from 'vitest'
import { createTheme, VButton, VConfigProvider, VEmpty, VInput, VList, VPagination, VSearchbar, VThemeProvider } from '../src'
import { mount } from './host'

function text(node: SerializedHostNode): string { return node.v ?? node.cn?.map(text).join('') ?? '' }

it('inherits component defaults without overriding locally supplied false, empty text or sizes', () => {
  const page = mount(
    <VConfigProvider locale="en-US" size="sm" messages={{ next: 'Continue' }} defaults={{ button: { variant: 'outline' }, input: { clearable: true }, pagination: { mode: 'simple' } }}>
      <VConfigProvider defaults={{ button: { shape: 'round' } }}>
        <VButton size="lg">Buy</VButton>
        <VInput defaultValue="gift" clearable={false} />
        <VEmpty description="" />
        <VPagination prevText="Back" pageCount={5} />
      </VConfigProvider>
      <VList finished />
      <VSearchbar value="gift" onClear={vi.fn()} />
    </VConfigProvider>,
  )
  const [scope, list, search] = page.nodes()[0].cn!
  const [button, input, empty, pager] = scope.cn!
  for (const part of ['varo-size-lg', 'varo-variant-outline', 'varo-shape-round']) { expect(button.cl).toContain(part) }
  expect(input.cl).toContain('varo-size-sm')
  expect(text(input)).not.toContain('Clear')
  expect(text(empty)).toBe('')
  expect(text(pager)).toBe('Back1/5Continue')
  expect(text(list)).toBe('No more items')
  expect(text(search)).toBe('Clear')
})

it('changes languages without losing input state or leaking overrides into another locale or root', () => {
  const screen = (english: boolean) => (
    <VConfigProvider locale={english ? 'en-US' : 'zh-CN'} messages={{ empty: 'Local' }}>
      <VInput defaultValue="a" clearable />
      <VEmpty />
      <VConfigProvider locale={english ? 'zh-CN' : 'en-US'}><VEmpty /></VConfigProvider>
    </VConfigProvider>
  )
  const page = mount(screen(true))
  const input = () => page.nodes()[0].cn![0].cn![0].cn![0]
  const first = input()
  page.dispatch(first, 'input', 'kept')
  expect(text(page.nodes()[0])).toBe('ClearLocal暂无数据')
  page.root.render(screen(false))
  expect(input().p?.value).toBe('kept')
  expect(input().sid).toBe(first.sid)
  expect(text(page.nodes()[0])).toBe('清除LocalNo data')
  expect(text(mount(<VEmpty />).nodes()[0])).toBe('暂无数据')
})

it('adds and removes theme tokens without remounting an edited input', () => {
  const theme = createTheme({ primary: '#057043', success: '#13b248', warning: '#fa9200', error: '#eb3437', neutral: '#303133' })
  const view = (enabled: boolean) => (
    <VConfigProvider {...(enabled ? { theme } : {})} style={{ padding: 8 }}>
      <VInput defaultValue="a" />
    </VConfigProvider>
  )
  const page = mount(view(false))
  const input = () => page.nodes()[0].cn![0].cn![0].cn![0]
  const field = input()
  page.dispatch(field, 'input', 'edited')
  for (const enabled of [true, false]) {
    page.root.render(view(enabled))
    expect(input().sid).toBe(field.sid)
    expect(input().p?.value).toBe('edited')
    expect(page.nodes()[0].st).toContain('padding:8px')
    expect(page.nodes()[0].st?.includes('--varo-ui-primary:#057043;')).toBe(enabled)
  }
})

it('uses the same language and size contract through an existing theme boundary', () => {
  const theme = createTheme({ primary: '#057043', success: '#13b248', warning: '#fa9200', error: '#eb3437', neutral: '#303133' })
  const page = mount(<VThemeProvider theme={theme} config={{ locale: 'en-US', size: 'lg' }}><VEmpty /></VThemeProvider>)
  expect(text(page.nodes()[0])).toBe('No data')
  expect(page.nodes()[0].cn![0].cl).toContain('varo-size-lg')
  page.root.render(<VConfigProvider theme={theme} locale="en-US"><VEmpty /></VConfigProvider>)
  expect(page.nodes()[0].st).toContain('--varo-ui-primary:#057043;')
  expect(text(page.nodes()[0])).toBe('No data')
})

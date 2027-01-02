// @vitest-environment node
import type { MiniProgramPageAdapter } from '@weapp-vite/react'
import type { ColorScheme, ColorSchemePreference } from '../src/lib/varo-react-page'
import { Text } from '@weapp-vite/react'
import { act, useState } from 'react'
import { expect, it, onTestFinished, vi } from 'vitest'
import { createReactPage, useColorScheme } from '../src/lib/varo-react-page'
import { mount } from './host'

type Listener = (event: { theme: string }) => void

async function screen(api: object, initial: ColorSchemePreference = 'system') {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('wx', api)
  const writes: unknown[] = []
  const host: MiniProgramPageAdapter = { setData(payload, done) { writes.push(payload); done?.() } }
  const values: (ColorScheme | null)[] = []
  let setPreference!: (value: ColorSchemePreference) => void
  const page = createReactPage(() => {
    const [preference, set] = useState(initial)
    setPreference = set
    const scheme = useColorScheme(preference)
    values.push(scheme)
    const other = useColorScheme(preference)
    return <Text>{`${scheme}:${other}`}</Text>
  })
  const unload = () => act(async () => page.onUnload.call(host))
  onTestFinished(async () => {
    await unload()
    vi.unstubAllGlobals()
  })
  await act(async () => page.onLoad.call(host))
  return {
    writes,
    values,
    show: () => act(async () => page.onShow.call(host)),
    hide: () => act(async () => page.onHide.call(host)),
    select: (next: ColorSchemePreference) => act(async () => setPreference(next)),
    unload,
  }
}

it('shares one visible-page subscription and retires queued changes on hide and unload', async () => {
  const getAppBaseInfo = vi.fn(() => ({ theme: 'light' }))
  const onThemeChange = vi.fn<(listener: Listener) => void>()
  const offThemeChange = vi.fn<(listener: Listener) => void>()
  const page = await screen({ getAppBaseInfo, onThemeChange, offThemeChange })
  expect(page.values.at(-1)).toBeNull()
  expect(getAppBaseInfo).not.toHaveBeenCalled()
  await page.show()
  expect(JSON.stringify(page.writes.at(-1))).toContain('light:light')
  expect(onThemeChange).toHaveBeenCalledOnce()
  expect(getAppBaseInfo).toHaveBeenCalledOnce()
  const first = onThemeChange.mock.calls[0][0]
  const renders = page.values.length
  await act(async () => { first({ theme: 'light' }); first({ theme: 'unknown' }) })
  expect(page.values).toHaveLength(renders)
  await act(async () => first({ theme: 'dark' }))
  expect(JSON.stringify(page.writes.at(-1))).toContain('dark:dark')
  await page.hide()
  expect(offThemeChange).toHaveBeenCalledExactlyOnceWith(first)
  expect(page.values.at(-1)).toBeNull()
  await page.show()
  await act(async () => first({ theme: 'dark' }))
  expect(page.values.at(-1)).toBe('light')
  const second = onThemeChange.mock.calls[1][0]
  await page.unload()
  expect(offThemeChange).toHaveBeenLastCalledWith(second)
  const count = page.writes.length
  await act(async () => second({ theme: 'dark' }))
  expect(page.writes).toHaveLength(count)
})

it('bypasses the device for fixed choices and takes a fresh reading on re-entry', async () => {
  const getAppBaseInfo = vi.fn(() => ({ theme: 'dark' }))
  const onThemeChange = vi.fn<(listener: Listener) => void>()
  const offThemeChange = vi.fn()
  const page = await screen({ getAppBaseInfo, onThemeChange, offThemeChange }, 'light')
  await page.show()
  expect(page.values.at(-1)).toBe('light')
  expect(getAppBaseInfo).not.toHaveBeenCalled()
  expect(onThemeChange).not.toHaveBeenCalled()
  await page.select('system')
  expect(page.values.at(-1)).toBe('dark')
  const first = onThemeChange.mock.calls[0][0]
  await page.select('dark')
  expect(offThemeChange).toHaveBeenCalledExactlyOnceWith(first)
  await act(async () => first({ theme: 'light' }))
  expect(page.values.at(-1)).toBe('dark')
  getAppBaseInfo.mockReturnValue({ theme: 'light' })
  await page.select('system')
  expect(page.values.at(-1)).toBe('light')
  expect(getAppBaseInfo).toHaveBeenCalledTimes(2)
})

it('distinguishes missing theme information from light mode and never attaches an unremovable listener', async () => {
  const onThemeChange = vi.fn()
  const page = await screen({ getAppBaseInfo: () => ({}), onThemeChange })
  await page.show()
  expect(page.values.at(-1)).toBeNull()
  expect(onThemeChange).not.toHaveBeenCalled()
  await page.select('light')
  expect(page.values.at(-1)).toBe('light')
})

it('can recover from a failed initial query through a later host event', async () => {
  const onThemeChange = vi.fn<(listener: Listener) => void>()
  const page = await screen({ getAppBaseInfo() { throw new Error('unavailable') }, onThemeChange, offThemeChange: vi.fn() })
  await page.show()
  expect(page.values.at(-1)).toBeNull()
  await act(async () => onThemeChange.mock.calls[0][0]({ theme: 'dark' }))
  expect(page.values.at(-1)).toBe('dark')
})

it('requires a page owner', () => {
  function Screen() { useColorScheme(); return null }
  expect(() => act(() => { mount(<Screen />) })).toThrow(/useColorScheme.*createReactPage/)
})

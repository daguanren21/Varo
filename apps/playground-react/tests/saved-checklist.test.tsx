// @vitest-environment node
import type { MiniProgramPageAdapter, SerializedHostNode } from '@weapp-vite/react'
import { createReactPage } from '@varo-ui/react/page'
import { act } from 'react'
import { afterEach, expect, it, onTestFinished, vi } from 'vitest'
import { SavedChecklist } from '../src/pages/saved/view'

afterEach(() => vi.unstubAllGlobals())

async function openSaved() {
  const getStorageSync = vi.fn().mockImplementationOnce(() => { throw new Error('storage unavailable') })
  const redirectTo = vi.fn()
  vi.stubGlobal('wx', { getStorageSync, redirectTo })
  vi.stubGlobal('getCurrentPages', () => [{}])
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const page = createReactPage(SavedChecklist, { reachBottom: true, pullDownRefresh: true })
  let nodes: SerializedHostNode[] = []
  const host: MiniProgramPageAdapter = {
    setData(payload, done) {
      const { root } = payload
      const children = root && typeof root === 'object' && 'cn' in root ? root.cn : payload['root.cn']
      if (Array.isArray(children)) { nodes = children }
      done?.()
    },
  }
  onTestFinished(async () => { await act(async () => page.onUnload.call(host)) })
  await act(async () => page.onLoad.call(host, {}))
  function find(name: string) {
    const all = [...nodes]
    for (const node of all) { if (node.cn) { all.push(...node.cn) } }
    return all.find(node => node.cl?.split(' ').includes(name))
  }
  function tap(slot: string) {
    const { sid } = find(`varo-result__${slot}`)!
    return act(async () => page.__weapp_vite_react_event.call(host, { type: 'tap', currentTarget: { dataset: { sid } } }))
  }
  return { find, tap, redirectTo, getStorageSync }
}

it('reads the last saved trip in place when storage recovers, without navigating or saving', async () => {
  const { find, tap, redirectTo, getStorageSync } = await openSaved()
  expect(find('varo-status-error')).toBeDefined()
  expect(find('saved-item')).toBeUndefined()
  getStorageSync.mockReturnValue({ destination: '苏州', items: ['证件'], packed: ['证件'] })
  await tap('primary')
  expect(getStorageSync.mock.calls).toEqual([['varo-trip'], ['varo-trip']])
  expect(find('varo-result')).toBeUndefined()
  expect(find('saved-item')).toBeDefined()
  expect(find('saved-count')?.cn?.[0].v).toBe('已备齐 1/1 件')
  expect(redirectTo).not.toHaveBeenCalled()
})

it('returns to the checklist from a direct launch without retrying a failed read', async () => {
  const { tap, redirectTo, getStorageSync } = await openSaved()
  await tap('secondary')
  expect(redirectTo.mock.calls).toEqual([[{ url: '/pages/index/index' }]])
  expect(getStorageSync).toHaveBeenCalledTimes(1)
})

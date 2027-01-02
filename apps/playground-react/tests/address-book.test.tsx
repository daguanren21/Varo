// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import { createReactMiniProgramRoot } from '@weapp-vite/react'
import { expect, it, onTestFinished, vi } from 'vitest'
import { AddressBook } from '../src/pages/index/address-book'
import { initialDestinations } from '../src/pages/index/supply-data'

it('does not apply an earlier reset to a newly preferred address, even after switching back', () => {
  const root = createReactMiniProgramRoot({ setData: vi.fn() })
  onTestFinished(() => root.unmount())
  const change = vi.fn()
  function prefer(index: number) {
    const items = initialDestinations.map((item, i) => ({ ...item, isDefault: i === index }))
    root.render(<AddressBook items={items} onChange={change} onBack={vi.fn()} />)
    const matches = (node: SerializedHostNode): SerializedHostNode[] => node.cl?.split(' ').includes('supply-member-reset')
      ? [node]
      : node.cn?.flatMap(matches) ?? []
    const [button] = root.getSnapshot().cn.flatMap(matches)
    return () => root.dispatchEvent({ type: 'tap', currentTarget: { dataset: { sid: button.sid } }, detail: {} })
  }
  const first = prefer(0)
  const second = prefer(1)
  first()
  const current = prefer(0)
  second()
  first()
  expect(change).not.toHaveBeenCalled()
  current()
  expect(change).toHaveBeenCalledExactlyOnceWith(initialDestinations.map(item => ({ ...item, isDefault: false })))
})

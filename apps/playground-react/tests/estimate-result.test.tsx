// @vitest-environment node
import { createReactMiniProgramRoot } from '@weapp-vite/react'
import { act } from 'react'
import { expect, it, onTestFinished, vi } from 'vitest'
import { EstimateResult } from '../src/pages/index/estimate-result'

it('does not replay the item list back button as a second return from the calculation', async () => {
  const root = createReactMiniProgramRoot({ setData: vi.fn() })
  onTestFinished(() => root.unmount())
  const estimate = {
    quantity: 1,
    subtotal: 650,
    shipping: 0,
    discount: 0,
    total: 650,
    destination: '自提',
    invoice: '暂不开具',
    lines: [{ id: 'water', label: '水 × 1', amount: 650 }],
  }
  const onBack = vi.fn()
  root.render(<EstimateResult estimate={estimate} onBack={onBack} />)
  function button(name: string) {
    const nodes = [...root.getSnapshot().cn]
    for (const node of nodes) { if (node.cn) { nodes.push(...node.cn) } }
    return nodes.find(node => node.cl?.split(' ').includes(name))
  }
  function capture(name: string) {
    const { sid } = button(name)!
    return () => act(async () => { root.dispatchEvent({ type: 'tap', currentTarget: { dataset: { sid } }, detail: {} }) })
  }
  await capture('varo-result__secondary')()
  const backToResult = capture('supply-result-back')
  await capture('varo-status-timeline__detail')()
  await backToResult()
  const backToProcess = capture('supply-process-back')
  await backToProcess()
  await backToProcess()
  await backToResult()
  expect(button('varo-status-timeline__detail')).toBeDefined()
  expect(button('varo-result__primary')).toBeUndefined()
  await capture('supply-result-back')()
  await capture('varo-result__primary')()
  expect(onBack).toHaveBeenCalledTimes(1)
})

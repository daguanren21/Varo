import type { SerializedHostNode } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import { createReactMiniProgramRoot } from '@weapp-vite/react'
import { onTestFinished, vi } from 'vitest'

export function mount(element: ReactNode) {
  const setData = vi.fn()
  const root = createReactMiniProgramRoot({ setData })
  onTestFinished(() => root.unmount())
  root.render(element)
  const nodes = () => root.getSnapshot().cn
  function dispatch(node: SerializedHostNode, type = 'tap', value?: string) {
    root.dispatchEvent({ type, currentTarget: { dataset: { sid: node.sid } }, detail: { value } })
  }
  return { nodes, dispatch, root, setData }
}

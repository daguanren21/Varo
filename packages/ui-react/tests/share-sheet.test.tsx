// @vitest-environment node
import { expect, it, vi } from 'vitest'
import { VShareSheet } from '../src'
import { mount } from './host'

const native = { id: 'friend', openType: 'share', label: 'Send to a friend' } as const
const preview = { id: 'preview', label: 'Preview' }

it('uses the native host only for enabled explicit share options and retires revoked targets', () => {
  const select = vi.fn()
  const close = vi.fn()
  const change = vi.fn()
  const render = (disabled = false) => (
    <VShareSheet visible options={[{ ...native, disabled }, preview]} onSelect={select} onClose={close} onVisibleChange={change} />
  )
  const page = mount(render())
  const buttons = () => page.nodes()[0].cn![1].cn![1].cn!
  const [first, ordinary] = buttons()
  expect(first.nn).toBe('varo-share-button')
  expect(ordinary.nn).toBe('button')
  page.root.render(render(true))
  const denied = buttons()[0]
  expect(denied.nn).toBe('button')
  expect(denied.p?.disabled).toBe(true)
  page.root.render(render())
  page.dispatch(first)
  page.dispatch(denied)
  expect(select).not.toHaveBeenCalled()
  page.dispatch(buttons()[0])
  expect(select).toHaveBeenCalledExactlyOnceWith('friend')
  expect(change).toHaveBeenCalledExactlyOnceWith(false)
  expect(close).toHaveBeenCalledExactlyOnceWith('select')
  expect(buttons()[0].nn).toBe('varo-share-button')
})

it('leaves disabled sheets dismissible and routes overlay and cancel separately', () => {
  const close = vi.fn()
  const select = vi.fn()
  const page = mount(<VShareSheet disabled defaultVisible options={[native]} onClose={close} onSelect={select} />)
  const content = page.nodes()[0].cn![1].cn!
  page.dispatch(content[1].cn![0])
  expect(select).not.toHaveBeenCalled()
  page.dispatch(content[2])
  expect(page.nodes()).toHaveLength(0)
  page.root.render(<VShareSheet key="retry" defaultVisible closeOnSelect={false} options={[preview]} onSelect={select} onClose={close} />)
  page.dispatch(page.nodes()[0].cn![1].cn![1].cn![0])
  expect(select).toHaveBeenCalledExactlyOnceWith('preview')
  page.dispatch(page.nodes()[0].cn![0])
  expect(page.nodes()).toHaveLength(0)
  expect(close.mock.calls).toEqual([['cancel'], ['overlay']])
})

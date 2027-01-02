// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { ComponentProps } from 'react'
import { View } from '@weapp-vite/react'
import { describe, expect, it, vi } from 'vitest'
import { VFavorite } from '../src'
import { mount } from './host'

function favorite(initial: ComponentProps<typeof VFavorite>) {
  const onChange = vi.fn()
  const outside = vi.fn()
  const render = (props: ComponentProps<typeof VFavorite>) => (
    <View onTap={outside}>
      <VFavorite text="Save" checkedText="Saved" loadingText="Saving" onChange={onChange} {...props} />
    </View>
  )
  const page = mount(render(initial))
  const button = () => page.nodes()[0].cn![0]
  const icon = () => button().cn!.find(node => node.nn === 'view')!
  const label = () => button().cn!.find(node => node.nn === 'text')!
  const caption = () => label().cn![0].v
  function tapAll(target: SerializedHostNode) {
    page.dispatch(target)
    for (const child of target.cn!) { page.dispatch(child) }
  }
  return { ...page, onChange, outside, button, icon, label, caption, tapAll, update: (props: ComponentProps<typeof VFavorite>) => page.root.render(render(props)) }
}

describe('WeChat React favorite', () => {
  it('honors controlled false over the default and waits for the owner to accept each change', () => {
    const page = favorite({ checked: false, defaultChecked: true })
    expect(page.caption()).toBe('Save')
    page.dispatch(page.icon())
    expect(page.onChange).toHaveBeenCalledExactlyOnceWith(true)
    expect(page.caption()).toBe('Save')
    page.dispatch(page.label())
    expect(page.onChange.mock.calls).toEqual([[true], [true]])

    const previous = page.button()
    page.update({ checked: true, defaultChecked: true })
    expect(page.caption()).toBe('Saved')
    page.tapAll(previous)
    expect(page.onChange).toHaveBeenCalledTimes(2)
    page.dispatch(page.label())
    expect(page.onChange.mock.calls).toEqual([[true], [true], [false]])
    expect(page.caption()).toBe('Saved')
    page.update({ checked: false, defaultChecked: true })
    expect(page.caption()).toBe('Save')
    expect(page.outside).not.toHaveBeenCalled()
  })

  it('toggles locally once per nested tap without opening the parent or replaying retired actions', () => {
    const page = favorite({ defaultChecked: true })
    const saved = page.button()
    expect(page.caption()).toBe('Saved')
    page.dispatch(page.icon())
    expect(page.onChange).toHaveBeenCalledExactlyOnceWith(false)
    expect(page.caption()).toBe('Save')
    page.tapAll(saved)
    expect(page.onChange).toHaveBeenCalledOnce()
    page.update({ defaultChecked: true })
    expect(page.caption()).toBe('Save')
    page.dispatch(page.label())
    expect(page.onChange.mock.calls).toEqual([[false], [true]])
    expect(page.caption()).toBe('Saved')
    expect(page.outside).not.toHaveBeenCalled()
    page.dispatch(page.nodes()[0])
    expect(page.outside).toHaveBeenCalledOnce()
  })

  it.each([
    { state: 'disabled', lock: { disabled: true }, defaultChecked: false, caption: 'Save' },
    { state: 'read-only', lock: { readOnly: true }, defaultChecked: true, caption: 'Saved' },
    { state: 'loading', lock: { loading: true }, defaultChecked: true, caption: 'Saving' },
  ])('blocks $state taps and rejects both old targets after unlocking', ({ lock, defaultChecked, caption }) => {
    const page = favorite({ defaultChecked })
    const enabled = page.button()
    page.update({ defaultChecked, ...lock })
    const blocked = page.button()
    expect(page.caption()).toBe(caption)
    page.tapAll(blocked)
    expect(page.caption()).toBe(caption)
    page.update({ defaultChecked })
    page.tapAll(enabled)
    page.tapAll(blocked)
    expect(page.onChange).not.toHaveBeenCalled()
    expect(page.caption()).toBe(defaultChecked ? 'Saved' : 'Save')
    page.dispatch(page.label())
    expect(page.onChange).toHaveBeenCalledExactlyOnceWith(!defaultChecked)
    expect(page.caption()).toBe(defaultChecked ? 'Save' : 'Saved')
    expect(page.outside).not.toHaveBeenCalled()
  })
})

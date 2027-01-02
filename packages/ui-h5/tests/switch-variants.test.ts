import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick, ref } from 'vue'
import { VSwitch } from '../src/switch'

enableAutoUnmount(afterEach)

describe('H5 switch variants', () => {
  it('merges the current caller class last and forwards attributes and clicks once', async () => {
    const callerClass = ref('p-4')
    const onClick = vi.fn()
    const wrapper = mount({
      render: () => h(VSwitch, {
        'aria-label': 'Notifications',
        'class': callerClass.value,
        'classNames': { root: 'settings-switch p-1' },
        onClick,
      }),
    })
    const button = wrapper.get('button[role="switch"]')
    expect(button.attributes('aria-label')).toBe('Notifications')
    expect(button.classes()).toEqual(expect.arrayContaining(['varo-switch', 'settings-switch', 'p-4']))
    expect(button.classes()).not.toContain('p-1')
    callerClass.value = 'p-2'
    await nextTick()
    expect(button.classes()).toContain('p-2')
    expect(button.classes()).not.toContain('p-4')
    await button.trigger('click')
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('colors only the accepted value and retains part classes through tone and loading changes', async () => {
    const wrapper = mount(VSwitch, {
      props: {
        tone: 'success',
        size: 'sm',
        classNames: { track: ['rail', { inset: true }], thumb: 'knob', spinner: 'busy' },
      },
    })
    const track = wrapper.get('.varo-switch__track')
    expect(track.classes()).toEqual(expect.arrayContaining(['rail', 'inset']))
    expect(wrapper.get('.varo-switch__thumb').classes()).toContain('knob')
    await track.trigger('click')
    expect(wrapper.emitted('update:modelValue')).toEqual([[true]])
    expect(wrapper.attributes('aria-checked')).toBe('false')
    expect(track.classes()).not.toContain('varo-switch__track--success')

    await wrapper.setProps({ modelValue: true })
    expect(track.classes()).toContain('varo-switch__track--success')
    await wrapper.setProps({ loading: true, tone: 'danger', size: 'lg' })
    expect(wrapper.attributes()).toMatchObject({ 'aria-busy': 'true', 'data-size': 'lg', 'data-tone': 'danger' })
    expect(track.classes()).toEqual(expect.arrayContaining(['rail', 'varo-switch__track--danger']))
    expect(track.classes()).not.toContain('varo-switch__track--success')
    expect(wrapper.get('.knob .varo-switch__spinner').classes()).toContain('busy')
    await wrapper.setProps({ loading: false, modelValue: false })
    expect(wrapper.find('.busy').exists()).toBe(false)
    expect(track.classes()).not.toContain('varo-switch__track--danger')
  })
})

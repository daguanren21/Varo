import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import VSwitch from '../native/src/components/ui/v-switch.vue'

enableAutoUnmount(afterEach)

describe('native switch variants', () => {
  it('keeps slot classes and native state in sync with the controlled value', async () => {
    const wrapper = mount(VSwitch, {
      props: {
        ariaLabel: 'Notifications',
        className: 'p-4',
        classNames: { root: 'settings-switch p-1', track: 'rail', thumb: ['knob', { raised: true }], spinner: 'busy' },
        size: 'lg',
        tone: 'danger',
      },
    })
    const track = wrapper.get('.varo-switch__track')
    const thumb = wrapper.get('.varo-switch__thumb')
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['varo-switch', 'settings-switch', 'p-4']))
    expect(wrapper.classes()).not.toContain('p-1')
    expect(wrapper.attributes()).toMatchObject({
      'role': 'switch',
      'aria-label': 'Notifications',
      'data-size': 'lg',
      'data-interactive': 'true',
    })
    expect(track.classes()).toContain('rail')
    expect(thumb.classes()).toEqual(expect.arrayContaining(['knob', 'raised']))
    await thumb.trigger('click')
    expect(wrapper.emitted('update:modelValue')).toEqual([[true]])
    expect(wrapper.attributes('aria-checked')).toBe('false')
    expect(track.classes()).not.toContain('varo-switch__track--danger')

    await wrapper.setProps({ modelValue: true, readonly: true })
    expect(wrapper.attributes('disabled')).toBeUndefined()
    expect(wrapper.attributes('data-interactive')).toBe('false')
    expect(thumb.attributes('data-state')).toBe('checked')
    expect(track.classes()).toContain('varo-switch__track--danger')
    await wrapper.trigger('click')
    await wrapper.setProps({ readonly: false, loading: true, tone: 'success' })
    expect(wrapper.attributes('aria-busy')).toBe('true')
    expect(wrapper.attributes('disabled')).toBe('')
    expect(track.classes()).toEqual(expect.arrayContaining(['rail', 'varo-switch__track--success']))
    expect(track.classes()).not.toContain('varo-switch__track--danger')
    expect(thumb.get('.varo-switch__spinner').classes()).toContain('busy')
    await wrapper.trigger('click')
    await wrapper.setProps({ loading: false, disabled: true, modelValue: false })
    expect(wrapper.find('.busy').exists()).toBe(false)
    expect(track.classes()).not.toContain('varo-switch__track--success')
    expect(wrapper.attributes('disabled')).toBe('')
    await wrapper.trigger('click')
    expect(wrapper.emitted('change')).toEqual([[true]])
  })
})

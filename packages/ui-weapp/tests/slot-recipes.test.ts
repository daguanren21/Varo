import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import VBadge from '../native/src/components/ui/badge.vue'
import VButton from '../native/src/components/ui/v-button.vue'
import VCard from '../native/src/components/ui/v-card.vue'
import VInput from '../native/src/components/ui/v-input.vue'

enableAutoUnmount(afterEach)

describe('native slot recipes', () => {
  it('projects loading content separately and merges root utilities last', async () => {
    const button = mount(VButton, {
      props: { classNames: { root: 'px-1', label: 'caption', loadingIcon: 'busy' }, className: 'px-6', loading: true, loadingText: 'Wait' },
      slots: { default: 'Continue' },
    })
    expect(button.classes()).toContain('px-6')
    expect(button.classes()).not.toContain('px-1')
    expect(button.get('.busy').classes()).toContain('varo-button__loading-icon')
    expect(button.get('.caption').text()).toBe('Wait')
    await button.setProps({ loading: false })
    expect(button.get('.caption').text()).toBe('Continue')
    expect(button.find('.busy').exists()).toBe(false)
  })

  it('updates input slot classes without replacing or unlocking the control', async () => {
    const field = mount(VInput, { props: { variant: 'filled', disabled: true, classNames: { body: 'frame', control: 'entry' } } })
    const input = field.get('.frame .entry')
    await field.setProps({ variant: 'underline', classNames: { control: 'updated' } })
    expect(field.get('.updated').element).toBe(input.element)
    expect(field.find('.frame').exists()).toBe(false)
    await input.trigger('input', { detail: { value: 'Rejected' } })
    expect(field.emitted('update:value')).toBeUndefined()
    await field.setProps({ disabled: false })
    await input.trigger('input', { detail: { value: 'Accepted' } })
    expect(field.emitted('update:value')).toEqual([['Accepted']])
  })

  it('separates header, content and footer and keeps badge slots inside the count', async () => {
    const card = mount(VCard, {
      props: { size: 'lg', classNames: { title: 'heading', content: 'details', footer: 'actions' } },
      slots: { title: 'Trip', default: 'Tickets', footer: 'Pay' },
    })
    expect(card.get('.heading').text()).toBe('Trip')
    expect(card.get('.details').text()).toBe('Tickets')
    expect(card.get('.actions').text()).toBe('Pay')
    const badge = mount(VBadge, { props: { content: 120, max: 99, size: 'sm', classNames: { content: 'count' } } })
    expect(badge.get('.count').text()).toBe('99+')
    await badge.setProps({ dot: true })
    expect(badge.find('.count').exists()).toBe(false)
  })
})

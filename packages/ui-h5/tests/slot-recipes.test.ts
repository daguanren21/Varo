import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'
import { VBadge } from '../src/badge'
import { VButton } from '../src/button'
import { VCard, VCardContent, VCardTitle } from '../src/card'
import { VInput } from '../src/input'

describe('Vue slot recipes', () => {
  it('preserves slotted elements when label and content classes are added or removed', async () => {
    const button = mount(VButton, { slots: { default: () => h('em', 'Save') } })
    const badge = mount(VBadge, { slots: { default: () => h('em', 'New') } })
    const text = button.get('em').element
    const tag = badge.get('em').element
    for (const enabled of [true, false]) {
      await button.setProps({ classNames: enabled ? { label: 'caption' } : undefined })
      await badge.setProps({ classNames: enabled ? { content: 'message' } : undefined })
      expect(button.get('em').element).toBe(text)
      expect(badge.get('em').element).toBe(tag)
    }
  })

  it('provides the nearest card recipe to its parts and keeps part-level overrides last', async () => {
    const card = mount(VCard, {
      props: { classNames: { title: 'heading', content: 'outer px-2' }, size: 'lg' },
      slots: { default: () => [
        h(VCardTitle, () => 'Order'),
        h(VCardContent, { class: 'px-6' }, () => h(VCard, {}, () => h(VCardTitle, () => 'Product'))),
      ] },
    })
    expect(card.get('.heading').text()).toBe('Order')
    expect(card.get('.outer').classes()).toContain('px-6')
    expect(card.get('.outer').classes()).not.toContain('px-2')
    expect(card.find('.outer .heading').exists()).toBe(false)
    await card.setProps({ classNames: { title: 'updated' } })
    expect(card.find('.outer').exists()).toBe(false)
    expect(card.get('.updated').text()).toBe('Order')
  })

  it('merges root attributes without leaking a class map into the DOM or a sibling slot', async () => {
    const button = mount(VButton, {
      props: { classNames: { root: 'px-1', label: 'caption', icon: 'glyph' }, icon: 'Save' },
      attrs: { class: 'px-5' },
      slots: { default: () => 'Continue' },
    })
    expect(button.classes()).toContain('px-5')
    expect(button.classes()).not.toContain('px-1')
    expect(button.attributes('classnames')).toBeUndefined()
    expect(button.get('.caption').text()).toBe('Continue')
    expect(button.get('.glyph').text()).toBe('Save')
    await button.setProps({ loading: true, loadingText: 'Working' })
    expect(button.get('.caption').text()).toBe('Working')
    expect(button.find('.glyph').exists()).toBe(false)
  })

  it('keeps control identity and accessible validation when input appearance changes', async () => {
    const field = mount(VInput, { props: {
      variant: 'filled',
      label: 'Note',
      classNames: { body: 'frame', control: 'entry', error: 'reason' },
    } })
    const input = field.get('input.entry')
    await input.setValue('Retained')
    await field.setProps({ variant: 'underline', invalid: true, errorMessage: 'Too long' })
    expect(field.get('.frame input').element).toBe(input.element)
    expect((input.element as HTMLInputElement).value).toBe('Retained')
    expect(field.get('.reason').text()).toBe('Too long')
    expect(input.attributes('aria-describedby')?.split(' ')).toContain(field.get('.reason').attributes('id'))
  })

  it('applies count styling to visible badge content, not the dot', async () => {
    const badge = mount(VBadge, { props: { content: 120, max: 99, size: 'sm', classNames: { content: 'count' } } })
    expect(badge.get('.count').text()).toBe('99+')
    await badge.setProps({ dot: true })
    expect(badge.find('.count').exists()).toBe(false)
  })
})

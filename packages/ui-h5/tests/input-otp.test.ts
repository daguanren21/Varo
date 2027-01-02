import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { VInputOtp } from '../src/input-otp'

describe('ui-h5 input otp', () => {
  it('keeps digits outside the BMP intact across host input and cell rendering', async () => {
    const onComplete = vi.fn()
    const wrapper = mount(VInputOtp, { props: { length: 2, pattern: /\p{Nd}/u, onComplete } })
    const input = wrapper.get('input')
    await input.setValue('𝟙')
    expect(onComplete).not.toHaveBeenCalled()
    const paste = '𝟙---𝟚'
    expect(input.element.maxLength < 0 || input.element.maxLength >= paste.length).toBe(true)
    await input.setValue(paste)
    expect(input.element.value).toBe('𝟙𝟚')
    expect(wrapper.findAll('.varo-input-otp__cell').map(cell => cell.text())).toEqual(['𝟙', '𝟚'])
    expect(onComplete).toHaveBeenCalledExactlyOnceWith('𝟙𝟚')
    wrapper.unmount()
  })

  it('renders visual cells and supports masked uncontrolled input', async () => {
    const onComplete = vi.fn()
    const wrapper = mount(VInputOtp, {
      props: {
        length: 4,
        mask: true,
        onComplete,
      },
    })

    expect(wrapper.findAll('.varo-input-otp__cell')).toHaveLength(4)
    await wrapper.get('input').setValue('1234')

    expect(wrapper.findAll('.varo-input-otp__cell').map(cell => cell.text())).toEqual(['•', '•', '•', '•'])
    expect(onComplete).toHaveBeenCalledWith('1234')
  })
})

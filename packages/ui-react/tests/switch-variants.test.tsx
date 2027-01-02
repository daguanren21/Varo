// @vitest-environment node
import type { VSwitchProps } from '../src'
import { describe, expect, it, vi } from 'vitest'
import { VSwitch } from '../src'
import { mount } from './host'

describe('WeChat React switch variants', () => {
  it('retains local selection and part classes across label taps, tone changes and locks', () => {
    const change = vi.fn()
    const props: VSwitchProps = {
      className: 'p-4',
      classNames: {
        root: 'settings-switch p-1',
        track: 'rail',
        thumb: 'knob',
        spinner: 'busy',
        label: ['caption', { muted: true }],
      },
      label: 'Notifications',
      onChange: change,
      size: 'sm',
      tone: 'success',
    }
    const page = mount(<VSwitch {...props} />)
    const root = () => page.nodes()[0]
    const label = () => root().cn![0]
    const track = () => root().cn![1]
    const thumb = () => track().cn![0]
    expect(root().cl?.split(' ')).toEqual(expect.arrayContaining(['varo-switch', 'varo-switch--labeled', 'varo-size-sm', 'settings-switch', 'p-4']))
    expect(root().cl).not.toContain('p-1')
    expect(label().cl?.split(' ')).toEqual(expect.arrayContaining(['varo-switch__label', 'caption', 'muted']))
    expect(thumb().cl?.split(' ')).toEqual(expect.arrayContaining(['varo-switch__thumb', 'knob']))
    expect(track().cl).not.toContain('varo-switch__track--success')
    page.dispatch(label())
    expect(root().cl).toContain('varo-state-checked')
    expect(track().cl?.split(' ')).toEqual(expect.arrayContaining(['varo-switch__track', 'rail', 'varo-switch__track--success']))

    page.root.render(<VSwitch {...props} loading tone="danger" />)
    expect(root().p?.disabled).toBe(true)
    expect(track().cl).not.toContain('varo-switch__track--success')
    expect(track().cl).toContain('varo-switch__track--danger')
    const spinner = thumb().cn![0]
    expect(spinner.cl?.split(' ')).toEqual(expect.arrayContaining(['varo-switch__spinner', 'busy']))
    page.dispatch(spinner)
    page.root.render(<VSwitch {...props} readOnly />)
    page.dispatch(label())
    expect(change.mock.calls).toEqual([[true]])
    page.root.render(<VSwitch {...props} />)
    page.dispatch(thumb())
    expect(change.mock.calls).toEqual([[true], [false]])
    expect(track().cl).not.toContain('varo-switch__track--success')
  })

  it('applies the selected tone only after the controlled owner accepts a change', () => {
    const change = vi.fn()
    const page = mount(<VSwitch tone="danger" defaultChecked checked={false} onChange={change} />)
    const track = () => page.nodes()[0].cn![0]
    page.dispatch(track())
    expect(change).toHaveBeenCalledExactlyOnceWith(true)
    expect(track().cl).not.toContain('varo-switch__track--danger')
    page.root.render(<VSwitch tone="danger" checked onChange={change} />)
    expect(track().cl).toContain('varo-switch__track--danger')
  })
})

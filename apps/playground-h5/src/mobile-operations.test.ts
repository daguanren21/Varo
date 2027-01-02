// @vitest-environment jsdom
import type { OperationRecord } from './components/blocks/mobile-operations-actions'
import { mount } from '@vue/test-utils'
import { expect, it, onTestFinished } from 'vitest'
import MobileOperations from './components/blocks/mobile-operations.vue'
import { VButton } from './components/ui/button'

it('keeps details private without an explicit view grant and never rebinds old actions', async () => {
  const item: OperationRecord = {
    id: 'a',
    title: 'Shipment',
    revision: 1,
    status: 'ready',
    statusLabel: 'Ready',
    category: 'single',
    canView: true,
    fields: [],
    detail: 'Private delivery note',
    summary: 'One parcel',
    actions: [{ id: 'check', kind: 'approve', label: 'Approve shipment', allowed: true }],
  }
  const wrapper = mount(MobileOperations, { props: {
    items: [item],
    selectedId: 'a',
    total: 1,
    page: 1,
    statuses: [],
    categories: [],
    filters: { search: '', status: '', category: '' },
  } })
  onTestFinished(() => wrapper.unmount())
  const button = (label: string) => wrapper.findAllComponents(VButton).find(control => control.text() === label)!
  const old = button('Approve shipment').vm.$.vnode.props!.onClick as () => void
  // @ts-expect-error A string from a wire payload is not a view grant.
  await wrapper.setProps({ items: [{ ...item, revision: 2, canView: 'false' }] })
  expect(wrapper.text()).not.toContain(item.detail)
  expect(wrapper.text()).not.toContain('Approve shipment')
  await button('Close details').trigger('click')
  // @ts-expect-error A string is not permission to perform an action either.
  await wrapper.setProps({ items: [{ ...item, revision: 3, actions: [{ ...item.actions[0], allowed: 'true' }] }] })
  expect(button('Approve shipment').attributes('disabled')).toBeDefined()
  await wrapper.setProps({ items: [{ ...item, revision: 4 }] })
  old()
  await button('Approve shipment').trigger('click')
  expect(wrapper.emitted('intent')).toEqual([
    [{ type: 'close' }],
    [{ type: 'action', id: 'a', actionId: 'check', kind: 'approve', revision: 4 }],
  ])
})

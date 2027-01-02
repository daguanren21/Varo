// @vitest-environment node
import { resolve } from 'node:path'
import { expect, it, onTestFinished } from 'vitest'
import { artifactFromProject, createTestProject } from 'weapp-vite/test'

it('retires native selections and approvals when the workspace changes records or grants', async () => {
  const project = createTestProject({ artifact: artifactFromProject(resolve(__dirname, '../devtools/build')) })
  onTestFinished(() => project.close())
  const approve = { id: 'check', kind: 'approve', label: 'Approve shipment', allowed: true }
  const item = {
    id: 'a',
    revision: 1,
    title: 'Box',
    summary: 'One parcel',
    status: 'new',
    statusLabel: 'New',
    category: 'single',
    detail: 'Private detail',
    fields: [],
    actions: [approve],
    canView: true,
  }
  const block = await project.renderComponent('/blocks-lab/components/blocks/mobile-operations', {
    properties: {
      items: [item],
      statuses: [],
      categories: [],
      filters: { search: '', status: '', category: '' },
      selectedId: '',
      page: 1,
      pageSize: 2,
      total: 1,
    },
    events: ['intent'],
  })
  const select = () => block.screen.getByText('View Box')
  const action = () => block.screen.getByText(approve.label)
  const previous = select()
  await block.setProps({ items: [{ ...item, revision: 2 }] })
  expect(previous.isConnected).toBe(false)
  await block.user.tap(select())
  await block.setProps({ selectedId: item.id })
  const old = action()
  await block.setProps({ items: [{ ...item, revision: 3 }] })
  expect(old.isConnected).toBe(false)
  const active = action()
  await block.setProps({ busy: true })
  expect(active.isConnected).toBe(false)
  await block.setProps({ busy: false, items: [{ ...item, revision: 4, actions: [{ ...approve, allowed: 'false' }] }] })
  await block.user.tap(action())
  await block.setProps({ items: [{ ...item, revision: 5, canView: 'false' }] })
  expect(await block.getByText(item.detail).count()).toBe(0)
  await block.user.tap(block.screen.getByText('Close details'))
  await block.setProps({ items: [{ ...item, revision: 6 }] })
  await block.user.tap(action())
  const close = block.screen.getByRole('button', { name: 'Close details', exact: true })
  await block.setProps({ items: [{ ...item, id: 'b' }], selectedId: 'b' })
  expect(close.isConnected).toBe(false)
  await block.user.tap(block.screen.getByRole('button', { name: 'Close details', exact: true }))
  expect(block.emitted('intent')).toEqual([
    { type: 'select', id: 'a', revision: 2 },
    { type: 'close' },
    { type: 'action', id: 'a', revision: 6, actionId: 'check', kind: 'approve' },
    { type: 'close' },
  ])
})

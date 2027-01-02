// @vitest-environment node
import { resolve } from 'node:path'
import { expect, it, onTestFinished } from 'vitest'
import { artifactFromProject, createTestProject } from 'weapp-vite/test'

it('requires explicit row and column grants, retaining a cancellable draft on revocation', async () => {
  const project = createTestProject({ artifact: artifactFromProject(resolve(__dirname, '../devtools/build')) })
  onTestFinished(() => project.close())
  const record = { id: 'a', primary: 'Map', detail: '', cells: { name: 'Map' }, canEdit: true }
  const column = { id: 'name', label: 'Name', editable: true }
  const draft = { rowId: record.id, values: { name: 'City map' } }
  const grid = await project.renderComponent('/blocks-lab/components/blocks/data-grid', {
    properties: {
      columns: [column],
      columnIds: ['name'],
      records: [{ ...record, canEdit: 'false' }],
      page: 1,
      pageSize: 2,
      total: 1,
      query: '',
      grouped: false,
      expandedIds: [],
    },
    events: ['intent'],
  })
  const button = (name: string) => grid.screen.getByRole('button', { name, exact: true })
  const click = (name: string) => grid.user.tap(button(name))
  await click('Edit Map')
  expect(grid.emitted('intent')).toEqual([])
  await grid.setProps({ records: [record], draft, columns: [{ ...column, editable: 'true' }] })
  expect(await grid.getByPlaceholder('Edit Name').count()).toBe(0)
  await click('Save record')
  expect(grid.emitted('intent')).toEqual([])
  await grid.setProps({ columns: [column] })
  const staleSave = button('Save record')
  const cancel = button('Cancel edit')
  await grid.setProps({ draft: { rowId: 'a', values: { name: 'Map revision' } } })
  expect(staleSave.isConnected).toBe(false)
  expect(cancel.isConnected).toBe(true)
  const editedSave = button('Save record')
  const next = { ...record, id: 'b', primary: 'Bottle' }
  await grid.setProps({ total: 2, records: [record, next], draft: { rowId: 'b', values: { name: 'Water bottle' } } })
  expect(editedSave.isConnected).toBe(false)
  expect(cancel.isConnected).toBe(false)
  await grid.setProps({ draft })
  expect(staleSave.isConnected).toBe(false)
  await click('Save record')
  await grid.setProps({ busy: true })
  await click('Save record')
  await click('Cancel edit')
  expect(grid.emitted('intent')).toEqual([
    { action: 'save', id: 'a', values: draft.values },
    { action: 'cancel', id: 'a' },
  ])
})

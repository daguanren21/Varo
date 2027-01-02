// @vitest-environment node
import { resolve } from 'node:path'
import { expect, it, onTestFinished } from 'vitest'
import { artifactFromProject, createTestProject } from 'weapp-vite/test'

it('retires native board actions on replacement and restoration, and rejects malformed permissions', async () => {
  const project = createTestProject({ artifact: artifactFromProject(resolve(__dirname, '../devtools/build')) })
  onTestFinished(() => project.close())
  const columns = [{ id: 'todo', label: 'To do' }, { id: 'done', label: 'Done' }]
  const card = { id: 'a', title: 'Map', columnId: 'todo', allowedDestinationIds: ['done'], canApprove: true }
  const board = await project.renderComponent('/blocks-lab/components/blocks/task-board', {
    properties: { columns, cards: [card] },
    events: ['intent'],
  })
  const button = (name: string) => board.screen.getByRole('button', { name, exact: true })
  for (const change of [
    { cards: [{ ...card, title: 'Replacement' }] },
    { cards: [{ ...card, allowedDestinationIds: [] }] },
    { columns: [columns[0], { ...columns[1], disabled: true }] },
    { busy: true },
  ]) {
    const old = button('Move Map to Done')
    await board.setProps(change)
    expect(old.isConnected).toBe(false)
    await board.setProps({ columns, cards: [card], busy: false })
    expect(old.isConnected).toBe(false)
  }
  await board.setProps({ cards: [{ ...card, canApprove: 'false' }] })
  await board.user.tap(button('Approve Map'))
  expect(board.emitted('intent')).toEqual([])
  await board.setProps({ cards: [{ ...card, allowedDestinationIds: 'done' }] })
  expect(await board.getByText(/Board configuration rejected/).count()).toBe(1)
  await board.setProps({ cards: [card] })
  await board.user.tap(button('Inspect Map'))
  await board.user.tap(button('Approve Map'))
  await board.user.tap(button('Move Map to Done'))
  expect(board.emitted('intent')).toEqual([
    { action: 'select', id: card.id },
    { action: 'approve', id: card.id, columnId: 'todo' },
    { action: 'move', id: card.id, fromColumnId: 'todo', toColumnId: 'done' },
  ])
})

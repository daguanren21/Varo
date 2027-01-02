// @vitest-environment jsdom

import type { AgentRunNode } from './components/agent-ui/agent-run-tree.types'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import AgentRunRow from './components/agent-ui/agent-run-row.vue'
import AgentRunTree from './components/agent-ui/AgentRunTree.vue'
import VButton from './components/ui/v-button.vue'

enableAutoUnmount(afterEach)

const root: AgentRunNode = { id: 'plan', title: '规划行程', kind: 'agent', status: 'running' }
const branch: AgentRunNode = { id: 'route', parentId: 'plan', title: '查路线', kind: 'agent', status: 'waiting' }
const tool: AgentRunNode = { id: 'map', parentId: 'route', title: '地图', kind: 'tool', status: 'completed', durationMs: 0, summary: '全程三公里' }
const sibling: AgentRunNode = { id: 'fare', parentId: 'plan', title: '查票价', kind: 'tool', status: 'queued' }
const nodes = Object.freeze([tool, branch, sibling, root])

function mountTree(initial: readonly AgentRunNode[] = nodes) {
  const wrapper = mount(AgentRunTree, { props: { nodes: initial } })
  return {
    wrapper,
    button: (label: string) => wrapper.get<HTMLButtonElement>(`button[aria-label="${label}"]`),
    order: () => wrapper.findAll('button[aria-label^="查看 "]').map(item => item.attributes('aria-label')),
  }
}

describe('native AgentRunTree', () => {
  it('hydrates an empty tree and keyed row, renders the hierarchy and emits only a detail ID', async () => {
    const { wrapper, button, order } = mountTree([])
    expect(wrapper.get('[role="status"]').text()).toBe('暂无运行记录')
    await wrapper.setProps({ nodes })
    expect(order()).toEqual(['查看 规划行程', '查看 查路线', '查看 查票价'])
    expect(button('收起 规划行程').attributes('aria-pressed')).toBe('true')
    expect(button('展开 查路线').attributes('aria-pressed')).toBe('false')
    await button('展开 查路线').trigger('click')
    expect(order()).toEqual(['查看 规划行程', '查看 查路线', '查看 地图', '查看 查票价'])
    const child = wrapper.get('[role="listitem"][aria-level="3"]')
    expect(child.attributes('aria-label')).toContain('工具 地图，上级 查路线')
    expect(child.get('[role="status"]').attributes('aria-label')).toBe('地图：已完成')
    expect(child.text()).toContain('0 ms')
    expect(child.text()).toContain('全程三公里')
    expect(child.findAll('button')).toHaveLength(1)
    expect(wrapper.emitted('select')).toBeUndefined()
    await button('查看 地图').trigger('click')
    expect(wrapper.emitted('select')).toEqual([['map']])
    expect(button('查看 地图').attributes('aria-pressed')).toBe('false')
    await wrapper.setProps({ selectedId: 'map' })
    expect(button('查看 地图').attributes('aria-pressed')).toBe('true')
    expect(child.text()).toContain('已选中')

    const row = mount(AgentRunRow, { props: { row: null, disabled: false } })
    expect(row.find('button').exists()).toBe(false)
    const items = wrapper.findAllComponents(AgentRunRow)
    await row.setProps({ row: items[1].props('row') })
    await row.get('button[aria-label="查看 查路线"]').trigger('click')
    expect(row.emitted('select')).toEqual([['route']])
    const delayed = row.findAllComponents(VButton).find(item => item.props('ariaLabel') === '查看 查路线')!.vm.$.vnode.props!.onClick as () => void
    await row.setProps({ row: items[2].props('row') })
    delayed()
    expect(row.emitted('select')).toEqual([['route']])
  })

  it('preserves collapsed and expanded branches through reordered updates, clearing removed IDs', async () => {
    const { wrapper, button, order } = mountTree()
    await button('展开 查路线').trigger('click')
    await button('收起 规划行程').trigger('click')
    await wrapper.setProps({ nodes: [sibling, root, { ...tool, status: 'cancelled' }, branch] })
    expect(order()).toEqual(['查看 规划行程'])
    await button('展开 规划行程').trigger('click')
    expect(order()).toEqual(['查看 规划行程', '查看 查票价', '查看 查路线', '查看 地图'])
    expect(wrapper.get('[role="status"][aria-label="地图：已取消"]').text()).toBe('已取消')
    await button('查看 查票价').trigger('click')
    expect(wrapper.emitted('select')).toEqual([['fare']])
    await wrapper.setProps({ nodes: [root, sibling] })
    await wrapper.setProps({ nodes })
    expect(button('展开 查路线').attributes('aria-pressed')).toBe('false')
    await button('收起 规划行程').trigger('click')
    await wrapper.setProps({ nodes: [] })
    await wrapper.setProps({ nodes })
    expect(order()).toEqual(['查看 规划行程', '查看 查路线', '查看 查票价'])
  })

  it('rejects queued native actions on disabled, hidden, removed or no longer expandable rows', async () => {
    const { wrapper, button } = mountTree()
    const row = wrapper.findAllComponents(AgentRunRow)[1]
    const select = row.vm.$.vnode.props!.onSelect as (id: string) => void
    const toggle = row.vm.$.vnode.props!.onToggle as (request: { id: string, expanded: boolean }) => void
    const expand = () => toggle({ id: 'route', expanded: true })
    await wrapper.setProps({ disabled: true })
    expect(button('展开 查路线').element.disabled).toBe(true)
    expect(button('查看 查路线').element.disabled).toBe(true)
    select('route')
    expand()
    await wrapper.setProps({ disabled: false })
    expect(wrapper.text()).not.toContain('地图')
    await button('收起 规划行程').trigger('click')
    select('route')
    expand()
    await button('展开 规划行程').trigger('click')
    expect(wrapper.text()).not.toContain('地图')
    await wrapper.setProps({ nodes: [root, branch] })
    expand()
    await wrapper.setProps({ nodes })
    expect(wrapper.text()).not.toContain('地图')
    await wrapper.setProps({ nodes: [root, sibling] })
    select('route')
    expect(wrapper.emitted('select')).toBeUndefined()
  })

  it('reports malformed topology without rendering misleading partial results', async () => {
    const { wrapper } = mountTree([root, root])
    expect(wrapper.get('[role="alert"]').text()).toContain('ID 重复')
    expect(wrapper.find('button').exists()).toBe(false)
    await wrapper.setProps({ nodes: [root, tool] })
    expect(wrapper.get('[role="alert"]').text()).toContain('缺少父节点')
    await wrapper.setProps({ nodes: [root, { ...branch, parentId: 'route' }] })
    expect(wrapper.get('[role="alert"]').text()).toContain('循环引用')
    await wrapper.setProps({ nodes: [{ ...branch, parentId: 'map' }, tool] })
    expect(wrapper.get('[role="alert"]').text()).toContain('循环引用')
    expect(wrapper.find('[role="list"]').exists()).toBe(false)
  })
})

// @vitest-environment jsdom

import type { AgentRunNode } from './components/agent-ui/agent-run-tree.types'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import AgentRunTree from './components/agent-ui/AgentRunTree.vue'
import { VButton } from './components/ui/button'

enableAutoUnmount(afterEach)

const root: AgentRunNode = { id: 'run', kind: 'agent', title: '制作简报', status: 'running' }
const branch: AgentRunNode = { id: 'research', parentId: 'run', kind: 'agent', title: '查证', status: 'waiting' }
const tool: AgentRunNode = { id: 'search', parentId: 'research', kind: 'tool', title: '搜索', status: 'completed', summary: '找到三份报告', durationMs: 0 }
const sibling: AgentRunNode = { id: 'edit', parentId: 'run', kind: 'agent', title: '编辑', status: 'queued' }
const nodes = Object.freeze([tool, branch, root, sibling])

function mountTree() {
  const wrapper = mount(AgentRunTree, { props: { nodes } })
  return {
    wrapper,
    button: (label: string) => wrapper.get<HTMLButtonElement>(`button[aria-label="${label}"]`),
    order: () => wrapper.findAll('button[aria-label^="查看 "]').map(item => item.attributes('aria-label')),
    queued: (label: string) => wrapper.findAllComponents(VButton).find(item => item.attributes('aria-label') === label)!.vm.$.vnode.props!.onClick as () => void,
  }
}

describe('H5 AgentRunTree', () => {
  it('projects out-of-order input into labeled levels and requests details without selecting locally', async () => {
    const { wrapper, button, order } = mountTree()
    expect(order()).toEqual(['查看 制作简报', '查看 查证', '查看 编辑'])
    expect(button('收起 制作简报').attributes('aria-expanded')).toBe('true')
    expect(button('展开 查证').attributes('aria-expanded')).toBe('false')
    expect(wrapper.get('[role="status"][aria-label="查证：等待中"]').text()).toBe('等待中')
    await button('展开 查证').trigger('click')
    expect(order()).toEqual(['查看 制作简报', '查看 查证', '查看 搜索', '查看 编辑'])
    const child = wrapper.get('li[aria-level="3"]')
    expect(child.attributes('aria-label')).toContain('工具 搜索，上级 查证')
    expect(child.text()).toContain('找到三份报告')
    expect(child.text()).toContain('0 ms')
    expect(child.findAll('button')).toHaveLength(1)
    expect(wrapper.emitted('select')).toBeUndefined()
    await button('查看 搜索').trigger('click')
    expect(wrapper.emitted('select')).toEqual([['search']])
    expect(button('查看 搜索').attributes('aria-pressed')).toBe('false')
    await wrapper.setProps({ selectedId: 'search' })
    expect(button('查看 搜索').attributes('aria-pressed')).toBe('true')
    expect(child.text()).toContain('已选中')
    await wrapper.setProps({ selectedId: 'edit' })
    expect(button('查看 搜索').attributes('aria-pressed')).toBe('false')
    expect(button('查看 编辑').attributes('aria-pressed')).toBe('true')
  })

  it('keeps expansion by ID while streaming, reordering or hiding, but forgets removed branches', async () => {
    const { wrapper, button, order } = mountTree()
    await button('展开 查证').trigger('click')
    await button('收起 制作简报').trigger('click')
    await wrapper.setProps({ nodes: [sibling, root, branch, { ...tool, status: 'failed', summary: '搜索超时' }] })
    expect(order()).toEqual(['查看 制作简报'])
    await button('展开 制作简报').trigger('click')
    expect(order()).toEqual(['查看 制作简报', '查看 编辑', '查看 查证', '查看 搜索'])
    expect(wrapper.get('[role="status"][aria-label="搜索：失败"]').text()).toBe('失败')
    expect(wrapper.text()).toContain('搜索超时')
    await wrapper.setProps({ nodes: [root, branch] })
    expect(wrapper.find('button[aria-label="收起 查证"]').exists()).toBe(false)
    await wrapper.setProps({ nodes })
    expect(button('展开 查证').attributes('aria-expanded')).toBe('false')
    await button('收起 制作简报').trigger('click')
    await wrapper.setProps({ nodes: [] })
    expect(wrapper.get('[role="status"]').text()).toBe('暂无运行记录')
    await wrapper.setProps({ nodes })
    expect(order()).toEqual(['查看 制作简报', '查看 查证', '查看 编辑'])
  })

  it('retains an explicit disclosure choice when a branch becomes a separate root', async () => {
    const { wrapper, button, order } = mountTree()
    await button('展开 查证').trigger('click')
    await button('收起 查证').trigger('click')
    await wrapper.setProps({ nodes: [tool, { ...branch, parentId: undefined }, root, sibling] })
    expect(order()).toEqual(['查看 查证', '查看 制作简报', '查看 编辑'])
    expect(button('展开 查证').attributes('aria-expanded')).toBe('false')
    await button('展开 查证').trigger('click')
    expect(order()).toEqual(['查看 查证', '查看 搜索', '查看 制作简报', '查看 编辑'])
  })

  it('rechecks visibility and enabled state for delayed clicks and ignores an already applied expansion', async () => {
    const { wrapper, button, queued } = mountTree()
    const select = queued('查看 查证')
    const expand = queued('展开 查证')
    await wrapper.setProps({ disabled: true })
    expect(button('展开 查证').element.disabled).toBe(true)
    expect(button('查看 查证').element.disabled).toBe(true)
    select()
    expand()
    await wrapper.setProps({ disabled: false })
    expect(wrapper.text()).not.toContain('搜索')
    await button('收起 制作简报').trigger('click')
    select()
    expand()
    await button('展开 制作简报').trigger('click')
    expect(wrapper.text()).not.toContain('搜索')
    await button('展开 查证').trigger('click')
    expand()
    await nextTick()
    expect(wrapper.text()).toContain('搜索')
    await wrapper.setProps({ nodes: [root, sibling] })
    select()
    expect(wrapper.emitted('select')).toBeUndefined()
  })

  it('rejects duplicate IDs, missing parents and disconnected cycles without exposing a partial tree', async () => {
    const { wrapper, button } = mountTree()
    await button('展开 查证').trigger('click')
    await wrapper.setProps({ nodes: [...nodes, { ...root, title: '另一条记录' }] })
    expect(wrapper.get('[role="alert"]').text()).toContain('ID 重复')
    expect(wrapper.find('button').exists()).toBe(false)
    await wrapper.setProps({ nodes: [root, tool] })
    expect(wrapper.get('[role="alert"]').text()).toContain('缺少父节点')
    await wrapper.setProps({ nodes: [root, { ...branch, parentId: 'search' }, tool] })
    expect(wrapper.get('[role="alert"]').text()).toContain('循环引用')
    expect(wrapper.find('li').exists()).toBe(false)
    await wrapper.setProps({ nodes })
    expect(button('展开 查证').attributes('aria-expanded')).toBe('false')
  })
})

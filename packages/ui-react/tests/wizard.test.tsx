// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { VWizardProps, WizardStep } from '../src'
import { Text, View } from '@weapp-vite/react'
import { act, useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { VInput, VSelector, VSwitch, VWizard } from '../src'
import { mount } from './host'

const steps = [
  { id: 'private:trip', title: '行程', description: '填写目的地和天数' },
  { id: 'private:mode', title: '出行方式' },
  { id: 'private:review', title: '核对' },
] as const satisfies readonly WizardStep[]

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

function depth(node: SerializedHostNode): number {
  return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0
}

function wizard(element: ReactNode) {
  const page = mount(element)
  function find(name: string) {
    const nodes = [...page.nodes()]
    for (const node of nodes) {
      if (node.cl?.split(' ').includes(`varo-${name}`)) { return node }
      if (node.cn) { nodes.push(...node.cn) }
    }
  }
  const part = (name: string) => find(`wizard__${name}`)!
  function queued() {
    const buttons = ['previous', 'next', 'finish', 'close'].map(part).filter(Boolean)
    return () => {
      for (const button of buttons) {
        page.dispatch(button)
        page.dispatch(button.cn![0])
      }
    }
  }
  return { ...page, find, part, queued }
}

describe('WeChat React wizard', () => {
  it('moves locally one step at a time, retires past taps and never advances on finish or close', () => {
    const onChange = vi.fn()
    const onClose = vi.fn()
    const onFinish = vi.fn()
    const page = wizard(
      <VWizard steps={steps} onChange={onChange} onClose={onClose} onFinish={onFinish}>
        {index => <Text>{`内容 ${index}`}</Text>}
      </VWizard>,
    )
    expect(text(page.part('progress'))).toBe('1/3')
    expect(text(page.part('title'))).toBe('行程')
    expect(text(page.part('description'))).toBe('填写目的地和天数')
    expect(text(page.nodes()[0])).toContain('内容 0')
    expect(text(page.part('previous'))).toBe('上一步')
    expect(page.part('previous').p?.disabled).toBe(true)
    expect(text(page.part('next'))).toBe('下一步')
    expect(text(page.part('close'))).toBe('关闭')
    expect(page.part('finish')).toBeUndefined()
    const first = page.queued()
    page.dispatch(page.part('previous'))
    page.dispatch(page.part('next').cn![0])
    first()
    expect(text(page.part('progress'))).toBe('2/3')
    expect(page.part('description')).toBeUndefined()
    page.dispatch(page.part('previous'))
    first()
    page.dispatch(page.part('next'))
    page.dispatch(page.part('next'))
    expect(text(page.part('progress'))).toBe('3/3')
    expect(page.part('progress').st).toContain('100%')
    expect(page.part('next')).toBeUndefined()
    expect(text(page.part('finish'))).toBe('完成')
    page.dispatch(page.part('finish').cn![0])
    page.dispatch(page.part('close').cn![0])
    expect(onChange.mock.calls).toEqual([[1], [0], [1], [2]])
    expect(onFinish.mock.calls).toEqual([[]])
    expect(onClose.mock.calls).toEqual([[]])
    expect(text(page.nodes()[0])).toContain('内容 2')
  })

  it('honors a controlled refusal and exposes only explicit terminal actions', () => {
    const onChange = vi.fn()
    const onFinish = vi.fn()
    const options = { steps, current: 1, defaultCurrent: 0, previousText: '返回', nextText: '继续', error: '请重试' }
    const page = wizard(<VWizard {...options} onChange={onChange}>本页内容</VWizard>)
    expect(text(page.part('previous'))).toBe('返回')
    expect(text(page.part('next'))).toBe('继续')
    expect(text(page.part('error'))).toBe('请重试')
    expect(text(page.nodes()[0])).toContain('本页内容')
    page.dispatch(page.part('previous'))
    page.dispatch(page.part('next'))
    expect(onChange.mock.calls).toEqual([[0], [2]])
    expect(text(page.part('title'))).toBe('出行方式')
    page.root.render(<VWizard {...options} />)
    for (const name of ['previous', 'next']) {
      expect(page.part(name).p?.disabled).toBe(true)
      page.dispatch(page.part(name))
    }
    expect(text(page.part('progress'))).toBe('2/3')
    page.root.render(<VWizard steps={steps} current={2} />)
    for (const name of ['next', 'finish', 'close']) { expect(page.part(name)).toBeUndefined() }
    page.root.render(<VWizard steps={steps} current={2} finishText="应用到清单" onFinish={onFinish} />)
    expect(text(page.part('finish'))).toBe('应用到清单')
    page.dispatch(page.part('finish'))
    expect(onFinish.mock.calls).toEqual([[]])
  })

  it('shows only empty guidance and optional close for missing or invalid positions, without clamping local state', () => {
    const renderStep = vi.fn(() => <Text>hidden</Text>)
    const onClose = vi.fn()
    const onChange = vi.fn()
    const onFinish = vi.fn()
    const page = wizard(<VWizard steps={steps} defaultCurrent={2} />)
    expect(text(page.part('title'))).toBe('核对')
    const invalid: VWizardProps[] = [
      { steps: [] },
      { steps: steps.slice(0, 2) },
      ...[-1, 3, 0.5, Number.NaN, Infinity].map(current => ({ steps, current })),
    ]
    for (const props of invalid) {
      page.root.render(
        <VWizard {...props} title="hidden" busy error="hidden" onChange={onChange} onFinish={onFinish} onClose={onClose} closeText="退出">
          {renderStep}
        </VWizard>,
      )
      expect(text(page.part('empty'))).toContain('暂无')
      expect(text(page.nodes()[0])).toBe(`${text(page.part('empty'))}退出`)
      for (const name of ['previous', 'next', 'finish', 'progress', 'title']) { expect(page.part(name)).toBeUndefined() }
      page.dispatch(page.part('close'))
    }
    expect(onClose).toHaveBeenCalledTimes(invalid.length)
    expect(renderStep).not.toHaveBeenCalled()
    expect(onChange).not.toHaveBeenCalled()
    expect(onFinish).not.toHaveBeenCalled()
    page.root.render(<VWizard steps={steps} />)
    expect(text(page.part('title'))).toBe('核对')
    page.root.render(<VWizard key="new" steps={steps} defaultCurrent={-1} />)
    expect(text(page.nodes()[0])).toBe(text(page.part('empty')))
  })

  it.each(['busy', 'disabled', 'nextDisabled'] as const)('applies %s to the correct actions, keeping close available', (lock) => {
    const onChange = vi.fn()
    const onFinish = vi.fn()
    const onClose = vi.fn()
    const base = { steps, onChange, onClose, onFinish }
    const page = wizard(<VWizard {...base} current={1} />)
    for (const current of [1, 2]) {
      page.root.render(<VWizard {...base} current={current} />)
      const before = page.queued()
      page.root.render(<VWizard {...base} current={current} {...{ [lock]: true }} />)
      const during = page.queued()
      before()
      const forward = page.part(current === 1 ? 'next' : 'finish')
      expect(forward.p?.disabled).toBe(true)
      page.dispatch(forward.cn![0])
      if (lock !== 'nextDisabled') { expect(page.part('previous').p?.disabled).toBe(true) }
      page.dispatch(page.part('previous'))
      page.dispatch(page.part('close'))
      page.root.render(<VWizard {...base} current={current} />)
      before()
      during()
    }
    expect(onClose.mock.calls).toEqual([[], []])
    expect(onChange.mock.calls).toEqual(lock === 'nextDisabled' ? [[0], [1]] : [])
    expect(onFinish).not.toHaveBeenCalled()
    page.dispatch(page.part('finish'))
    expect(onFinish.mock.calls).toEqual([[]])
  })

  it('retires nested native taps across revisions, restoration and teardown without serializing owner records', () => {
    const toJSON = vi.fn(() => 'unchanged')
    const records = Object.assign(steps.map(step => ({ ...step, toJSON, note: 'private:metadata' })), { toJSON })
    const outside = vi.fn()
    const onChange = vi.fn()
    const onClose = vi.fn()
    const onFinish = vi.fn()
    const base = { steps: records, current: 1, actionKey: 0, onChange, onClose, onFinish }
    const render = (props: Partial<VWizardProps> = {}) => <View onTap={outside}><VWizard {...base} {...props} /></View>
    const page = wizard(render())
    const changes: Partial<VWizardProps>[] = [
      { steps: [records[2], records[1], records[0]] },
      { steps: records.slice(0, 2) },
      { current: 2 },
      { steps: [records[0], { ...records[1], id: 'private:new' }, records[2]] },
      { steps: [records[0], { ...records[1], title: '修改出行方式' }, records[2]] },
      { steps: [{ ...records[0], description: '其他内容' }, records[1], records[2]] },
      { onChange: undefined },
      { onClose: undefined },
      { onFinish: undefined },
      { actionKey: '0' },
      { actionKey: 'private:new' },
      { error: '请重试' },
      { nextText: '确认' },
      { children: '内容' },
    ]
    for (const change of changes) {
      const before = page.queued()
      page.root.render(render(change))
      const during = page.queued()
      before()
      page.root.render(render())
      before()
      during()
    }
    expect(onChange).not.toHaveBeenCalled()
    expect(onFinish).not.toHaveBeenCalled()
    expect(onClose).not.toHaveBeenCalled()
    expect(toJSON).not.toHaveBeenCalled()
    expect(JSON.stringify([page.nodes(), page.setData.mock.calls])).not.toContain('private:')
    const beforeUnmount = page.queued()
    page.dispatch(page.part('next').cn![0])
    page.root.render(null)
    page.root.render(render())
    beforeUnmount()
    expect(onChange.mock.calls).toEqual([[2]])
    expect(onClose).not.toHaveBeenCalled()
    expect(outside).not.toHaveBeenCalled()
  })

  it('retains focused fields during edits, but retires draft actions and the prior step’s input host', () => {
    const edits = vi.fn()
    const finish = vi.fn()
    function Owner() {
      const [current, setCurrent] = useState(2)
      const [value, setValue] = useState('')
      return (
        <VWizard
          steps={steps}
          current={current}
          onChange={setCurrent}
          onFinish={() => finish(value)}
          actionKey={value}
          id="trip"
          title="快速设置"
          className={['local', { compact: true }]}
          style={{ marginTop: 4 }}
        >
          <VInput label="目的地" value={value} onChange={(next) => { edits(next); setValue(next) }} />
          <VSelector options={[{ label: '高铁', value: 'rail', description: '二等座' }]} />
          <VSwitch label="只看未备齐" />
        </VWizard>
      )
    }
    const page = wizard(<Owner />)
    const root = page.nodes()[0]
    expect(root).toMatchObject({ p: { id: 'trip' }, st: 'margin-top:4px' })
    expect(root.cl?.split(' ')).toEqual(expect.arrayContaining(['varo-wizard', 'local', 'compact']))
    expect(text(page.part('heading'))).toBe('快速设置')
    expect(depth(root)).toBeLessThanOrEqual(4)
    for (const name of ['input', 'selector', 'switch']) {
      expect(root.cn!.some(node => node.sid === page.find(name)!.sid)).toBe(true)
    }
    const input = page.find('input__control')!
    expect(input.nn).toBe('input')
    page.dispatch(input, 'focus')
    for (const value of ['杭', '杭州']) {
      const stale = page.queued()
      page.dispatch(input, 'input', value)
      stale()
      expect(page.find('input__control')).toMatchObject({ sid: input.sid, p: { value } })
      expect(page.find('input')?.cl).toContain('varo-focused-true')
    }
    expect(finish).not.toHaveBeenCalled()
    page.dispatch(page.part('finish'))
    expect(finish).toHaveBeenCalledExactlyOnceWith('杭州')
    page.dispatch(page.part('previous'))
    expect(text(page.part('title'))).toBe('出行方式')
    page.dispatch(input, 'input', '迟到的编辑')
    expect(edits.mock.calls).toEqual([['杭'], ['杭州']])
    expect(page.find('input__control')!.sid).not.toBe(input.sid)
  })

  it.each([
    { id: ' \t　', title: '标题' },
    { id: 'x', title: '\n ' },
    { id: steps[0].id, title: '重复' },
  ])('rejects malformed steps even outside the active position: %o', (step) => {
    expect(() => act(() => { mount(<VWizard steps={[steps[0], step]} disabled />) })).toThrow(/step (IDs|title)/)
  })
})

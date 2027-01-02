// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { VStatisticProps } from '../src'
import { act } from 'react'
import { describe, expect, it } from 'vitest'
import { VStatistic } from '../src'
import { mount } from './host'

function parts(root: SerializedHostNode) {
  return root.cn!.map((node) => {
    expect(node.nn).toBe('text')
    expect(node.cn).toMatchObject([{ nn: '#text' }])
    return [node.cl, node.cn![0].v]
  })
}

describe('WeChat React statistic', () => {
  it('keeps long preformatted values and Unicode units as separate plain text within two host levels', () => {
    const value = `  +00,${'123,456,'.repeat(30)}789.000\u202F％\n<b>𐐀 &amp; 订单</b>  `
    const props: VStatisticProps = {
      title: '环比变化',
      value,
      prefix: '约',
      suffix: '个百分点',
      description: '本月\n与上月相比',
      id: 'change',
      tone: 'success',
      className: ['metric', { featured: true }],
      style: { padding: '8px' },
    }
    const [root] = mount(<VStatistic {...props} />).nodes()
    expect(root.p?.id).toBe('change')
    expect(root.cl?.split(' ')).toEqual(expect.arrayContaining(['varo-statistic', 'varo-tone-success', 'metric', 'featured']))
    expect(root.st).toContain('padding:8px')
    expect(parts(root)).toEqual([
      ['varo-statistic__title', props.title],
      ['varo-statistic__prefix', props.prefix],
      ['varo-statistic__value', value],
      ['varo-statistic__suffix', props.suffix],
      ['varo-statistic__description', props.description],
    ])
  })

  it('displays zero and signed finite numbers without rounding, grouping or inferring currency', () => {
    const page = mount(<VStatistic value={0} />)
    expect(parts(page.nodes()[0])).toEqual([['varo-statistic__value', '0']])
    for (const value of [-12345.6789, 1e-8, Number.MAX_VALUE]) {
      page.root.render(<VStatistic value={value} />)
      expect(parts(page.nodes()[0])).toEqual([['varo-statistic__value', String(value)]])
    }
  })

  it('replaces the entire measurement while loading and reveals only the new value and units', () => {
    const props = { title: '订单总额', prefix: '¥', value: '1,000.00', suffix: '元', description: '示例订单' }
    const page = mount(<VStatistic {...props} tone="primary" />)
    page.root.render(<VStatistic {...props} loading tone="warning" />)
    expect(parts(page.nodes()[0])).toEqual([
      ['varo-statistic__title', props.title],
      ['varo-statistic__loading', expect.stringContaining('加载中')],
      ['varo-statistic__description', props.description],
    ])
    page.root.render(<VStatistic value={0} suffix="件" tone="danger" />)
    expect(parts(page.nodes()[0])).toEqual([['varo-statistic__value', '0'], ['varo-statistic__suffix', '件']])
    expect(page.nodes()[0].cl).toContain('varo-tone-danger')
    expect(page.nodes()[0].cl).not.toContain('varo-tone-warning')
  })

  it.each([NaN, Infinity, -Infinity, '', ' \t\n', '\u00A0\u3000'])('rejects invalid value %j even while loading', (value) => {
    expect(() => act(() => { mount(<VStatistic value={value} loading />) })).toThrow(/value/)
  })
})

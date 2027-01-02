// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import { act } from 'react'
import { describe, expect, it } from 'vitest'
import { VPrice } from '../src'
import { mount } from './host'

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

describe('WeChat React price', () => {
  it('rounds decimal ties away from zero and groups after carrying across the decimal point', () => {
    const page = mount(<VPrice price={1.005} />)
    expect(text(page.nodes()[0])).toBe('¥1.01')
    page.root.render(<VPrice price="-999.995" thousands />)
    expect(text(page.nodes()[0])).toBe('-¥1,000.00')
    page.root.render(<VPrice price="-0001234.5049" thousands />)
    expect(text(page.nodes()[0])).toBe('-¥1,234.50')
    page.root.render(<VPrice price={-2.5} digits={0} />)
    expect(text(page.nodes()[0])).toBe('-¥3')
  })

  it('treats cents as hundredths regardless of the displayed precision', () => {
    const page = mount(<VPrice cents={1299} />)
    expect(text(page.nodes()[0])).toBe('¥12.99')
    page.root.render(<VPrice cents="-50" digits={0} />)
    expect(text(page.nodes()[0])).toBe('-¥1')
    page.root.render(<VPrice cents={5} digits={1} />)
    expect(text(page.nodes()[0])).toBe('¥0.1')
    page.root.render(<VPrice cents="123456789012345678901" digits={4} thousands />)
    expect(text(page.nodes()[0])).toBe('¥1,234,567,890,123,456,789.0100')
    page.root.render(<VPrice price={1299} />)
    expect(text(page.nodes()[0])).toBe('¥1299.00')
  })

  it('keeps long strings exact and expands small numeric exponents before rounding', () => {
    const page = mount(<VPrice price="9007199254740993123456789.994999999999999999" />)
    expect(text(page.nodes()[0])).toBe('¥9007199254740993123456789.99')
    page.root.render(<VPrice price="0.000000000000000000005" digits={20} />)
    expect(text(page.nodes()[0])).toBe('¥0.00000000000000000001')
    page.root.render(<VPrice price={-1.25e-7} digits={8} />)
    expect(text(page.nodes()[0])).toBe('-¥0.00000013')
    page.root.render(<VPrice price={5e-21} digits={20} />)
    expect(text(page.nodes()[0])).toBe('¥0.00000000000000000001')
  })

  it('normalizes negative zero even when the entire coefficient is discarded', () => {
    const page = mount(<VPrice cents={0} />)
    expect(text(page.nodes()[0])).toBe('¥0.00')
    page.root.render(<VPrice price={-0} />)
    expect(text(page.nodes()[0])).toBe('¥0.00')
    page.root.render(<VPrice price="-0.0049" />)
    expect(text(page.nodes()[0])).toBe('¥0.00')
    page.root.render(<VPrice price={-1e-30} digits={0} />)
    expect(text(page.nodes()[0])).toBe('¥0')
    page.root.render(<VPrice cents={-1} digits={0} />)
    expect(text(page.nodes()[0])).toBe('¥0')
  })

  it('updates the sign, currency position, original-price line and size without leaving empty parts', () => {
    const page = mount(
      <VPrice price={-12} line position="after" symbol="元" size="sm" id="original" className="retail" style="color:red" />,
    )
    const [original] = page.nodes()
    expect(text(original)).toBe('-12.00元')
    expect(original.p?.id).toBe('original')
    expect(original.st).toBe('color:red')
    expect(original.cl).toContain('retail')
    expect(original.cl).toContain('varo-line-true')
    expect(original.cl).toContain('varo-size-sm')
    page.root.render(<VPrice price={12} size="lg" symbol="" digits={0} />)
    const [current] = page.nodes()
    expect(text(current)).toBe('12')
    expect(current.cl).not.toContain('varo-line-true')
    expect(current.cl).toContain('varo-size-lg')
    expect(current.cn?.map(part => part.cl)).toEqual(['varo-price__integer'])
  })

  it('requires exactly one amount in both the public type and the rendered component', () => {
    // @ts-expect-error The caller must choose a unit.
    expect(() => act(() => { mount(<VPrice />) })).toThrow(/exactly one/)
    // @ts-expect-error Zero is a supplied amount, not a missing prop.
    expect(() => act(() => { mount(<VPrice price={0} cents={0} />) })).toThrow(/exactly one/)
  })

  it.each(['', ' 1', '1.2.3', '1e-7', '1E3', '0x12', '1,000', '-'])('rejects malformed price %j', (price) => {
    expect(() => act(() => { mount(<VPrice price={price} />) })).toThrow(TypeError)
  })

  it.each([NaN, Infinity, -Infinity, Number.MAX_SAFE_INTEGER + 1])('rejects invalid numeric price %s', (price) => {
    expect(() => act(() => { mount(<VPrice price={price} />) })).toThrow(RangeError)
  })

  it.each(['1.00', '1e2', 1.5, Number.MIN_SAFE_INTEGER - 1])('rejects invalid cents %j', (cents) => {
    expect(() => act(() => { mount(<VPrice cents={cents} />) })).toThrow(/cents/)
  })

  it.each([-1, 1.5, 21, NaN, Infinity])('rejects invalid precision %s', (digits) => {
    expect(() => act(() => { mount(<VPrice price="1.23" digits={digits} />) })).toThrow(/digits/)
  })
})

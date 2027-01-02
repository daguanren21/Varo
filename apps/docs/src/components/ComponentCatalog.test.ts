import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { componentCatalogItems } from '../component-catalog'
import ComponentCatalog from './ComponentCatalog.vue'

describe('ComponentCatalog', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('filters by React admission independently of H5 and Wevu source availability', async () => {
    const wrapper = mount(ComponentCatalog, { props: { locale: 'en' } })
    const filters = wrapper.get('[role="group"][aria-label="Filter by renderer source"]')
    const cases = [
      ['weapp-react', 'WeChat React', componentCatalogItems.filter(item => item.platforms.includes('weapp-react'))],
      ['weapp', 'Native Wevu', componentCatalogItems.filter(item => item.targets.includes('weapp'))],
      ['h5', 'H5', componentCatalogItems.filter(item => item.targets.includes('h5'))],
      ['dual', 'H5 + Wevu', componentCatalogItems.filter(item => item.targets.includes('h5') && item.targets.includes('weapp'))],
    ] as const

    for (const [id, label, items] of cases) {
      const button = filters.get(`button[data-filter="${id}"]`)
      expect(button.text()).toContain(label)
      expect(button.get('span').text()).toBe(String(items.length))
      await button.trigger('click')
      expect(filters.get('[aria-pressed="true"]').attributes('data-filter')).toBe(id)
      expect(wrapper.get('output strong').text()).toBe(String(items.length))
      expect(wrapper.findAll('.component-catalog__links a').map(link => link.attributes('href')))
        .toEqual(items.map(item => `/en/components/${item.id}`))
    }
  })

  it('links directly to localized React setup and names only the available sources', async () => {
    vi.stubEnv('BASE_URL', '/varo/')
    const wrapper = mount(ComponentCatalog)
    expect(wrapper.get('a[href="/varo/guide/installation#weapp-react"]').text()).toContain('微信小程序 React')
    const react = wrapper.get('button[data-filter="weapp-react"]')
    expect(react.text()).toContain('微信 React')
    await react.trigger('click')
    const swiper = wrapper.get('a[href="/varo/components/swiper"]')
    expect(swiper.get('.component-catalog__targets').text()).toBe('微信 React')
    expect(swiper.attributes('aria-label')).toContain('渲染器源码: 微信 React')
    expect(swiper.attributes('aria-label')).not.toMatch(/H5|Wevu/)

    await wrapper.setProps({ locale: 'en' })
    expect(wrapper.get('a[href="/varo/en/guide/installation#weapp-react"]').text()).toContain('React for WeChat')
    expect(wrapper.get('a[href="/varo/en/components/swiper"]').attributes('aria-label')).toContain('Renderer source: WeChat React')
    const button = wrapper.get('a[href="/varo/en/components/button"]')
    expect(button.findAll('.component-catalog__targets small').map(badge => badge.text()))
      .toEqual(['H5', 'Native Wevu', 'WeChat React'])
    expect(button.attributes('aria-label')).toContain('H5 + Native Wevu + WeChat React')
  })

  it('combines search and source selection, clears the query on Escape and resets from no matches', async () => {
    const wrapper = mount(ComponentCatalog, { attachTo: document.body })
    try {
      const search = wrapper.get<HTMLInputElement>('input[type="search"]')
      const react = wrapper.get('button[data-filter="weapp-react"]')
      await react.trigger('click')
      await search.setValue('  SWIPER ')
      expect(wrapper.get('output strong').text()).toBe('1')
      expect(wrapper.get('.component-catalog__links a').attributes('href')).toBe('/components/swiper')
      await search.trigger('keydown', { key: 'Escape' })
      expect(search.element.value).toBe('')
      expect(react.attributes('aria-pressed')).toBe('true')
      expect(wrapper.get('output strong').text()).toBe(react.get('span').text())

      await search.setValue('swiper')
      await wrapper.get('button[data-filter="weapp"]').trigger('click')
      expect(wrapper.get('output strong').text()).toBe('0')
      const empty = wrapper.get('[role="status"]')
      expect(empty.text()).toContain('没有匹配的组件')
      await empty.get('button').trigger('click')
      expect(document.activeElement).toBe(search.element)
      expect(search.element.value).toBe('')
      expect(wrapper.get('button[data-filter="all"]').attributes('aria-pressed')).toBe('true')
      expect(wrapper.findAll('.component-catalog__links a')).toHaveLength(componentCatalogItems.length)
    }
    finally {
      wrapper.unmount()
    }
  })
})

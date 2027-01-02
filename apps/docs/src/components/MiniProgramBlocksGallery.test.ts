import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import MiniProgramBlocksGallery from './MiniProgramBlocksGallery.vue'

beforeEach(() => {
  window.history.replaceState(null, '', '/examples/')
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  window.history.replaceState(null, '', '/')
})

describe('MiniProgramBlocksGallery', () => {
  it('filters screenshot cards by category and search text', async () => {
    const wrapper = mount(MiniProgramBlocksGallery, { props: { locale: 'zh' } })
    const retailFilter = wrapper.findAll('.varo-block-gallery__filters button')
      .find(button => button.text() === '零售')

    await retailFilter?.trigger('click')
    expect(wrapper.findAll('.varo-block-card')).toHaveLength(7)

    await wrapper.get('input[type="search"]').setValue('retail-cart')
    expect(wrapper.findAll('.varo-block-card')).toHaveLength(1)
    expect(wrapper.get('.varo-block-card').attributes('data-block')).toBe('retail-cart')
    const params = new URL(window.location.href).searchParams
    expect(params.get('category')).toBe('retail')
    expect(params.get('q')).toBe('retail-cart')
  })

  it('restores shareable gallery filters and the selected Block target from the URL', async () => {
    window.history.replaceState(
      null,
      '',
      '/examples/?q=login-form&category=business&block=login-form&target=h5',
    )
    const wrapper = mount(MiniProgramBlocksGallery, { props: { locale: 'en' } })
    await flushPromises()
    const filters = wrapper.get('.varo-block-gallery__filters')
    const business = filters.findAll('button').find(button => button.text() === 'Business')
    const card = wrapper.get('[data-block="login-form"]')

    expect(filters.attributes('role')).toBe('group')
    expect(business?.attributes('aria-pressed')).toBe('true')
    expect((wrapper.get('input[type="search"]').element as HTMLInputElement).value).toBe('login-form')
    expect(wrapper.findAll('.varo-block-card')).toHaveLength(1)
    expect(card.attributes('data-target')).toBe('h5')
    expect(card.get('.varo-block-card__command code').text()).toContain(
      'add --target h5 blocks/login-form',
    )
  })

  it('restores WeChat React for Product List without claiming a React screenshot', async () => {
    vi.stubEnv('BASE_URL', '/varo/')
    window.history.replaceState(null, '', '/varo/en/examples/?block=product-list&target=weapp-react')
    const wrapper = mount(MiniProgramBlocksGallery, { props: { locale: 'en' } })
    await flushPromises()
    const card = wrapper.get('[data-block="product-list"]')
    const tabs = card.findAll('.varo-block-card__target-tabs button')
    const react = tabs.find(button => button.text() === 'WeChat React')!
    const command = 'pnpm dlx @varo-ui/cli add --target weapp-react blocks/product-list'

    expect(react.attributes('aria-pressed')).toBe('true')
    expect(card.get('.varo-block-card__command code').text()).toBe(command)
    expect(card.get('.varo-block-card__source-head code').text()).toBe('src/components/blocks/product-list.tsx')
    expect(card.get('pre code').text()).toContain('import { ProductList } from \'./components/blocks/product-list\'')
    expect(card.get('pre code').text()).toContain('items={products}')
    expect(card.get('.varo-block-card__install-note a').attributes('href')).toBe('/varo/en/components/product-card#product-list')
    expect(card.get('.varo-block-card__install-note a').text()).toContain('varoReactHosts({ maxDepth: 8 })')
    expect(card.get('.varo-block-card__preview img').attributes('src')).toBe('/varo/blocks/product-list.png')
    expect(card.get('.varo-block-card__preview-note').text()).toContain('Wevu')
    expect(card.get('.varo-block-card__evidence').text()).not.toContain('Verified')

    await tabs.find(button => button.text() === 'H5')!.trigger('click')
    expect(new URL(window.location.href).searchParams.get('target')).toBe('h5')
    expect(card.get('.varo-block-card__source-head code').text()).toBe('src/components/blocks/product-list.vue')
    expect(card.get('pre code').text()).toContain('import ProductList from \'@/components/blocks/product-list.vue\'')
    expect(card.get('.varo-block-card__preview img').attributes('src')).toBe('/varo/blocks/product-list-h5.png')
    expect(card.find('.varo-block-card__preview-note').exists()).toBe(false)
    expect(card.find('.varo-block-card__install-note a').exists()).toBe(false)

    await react.trigger('click')
    expect(new URL(window.location.href).searchParams.get('target')).toBe('weapp-react')
    await wrapper.setProps({ locale: 'zh' })
    expect(react.text()).toBe('微信 React')
    expect(card.get('.varo-block-card__install-note a').attributes('href')).toBe('/varo/components/product-card#product-list')

    await tabs.find(button => button.text() === 'Weapp')!.trigger('click')
    expect(card.get('.varo-block-card__command code').text()).toContain('--target weapp blocks/product-list')
    expect(card.get('pre code').text()).toContain('<ProductList :items="products"')
    expect(card.find('.varo-block-card__preview-note').exists()).toBe(false)
  })

  it('restores Product Detail from a React link and switches code without relabelling the Wevu capture', async () => {
    vi.stubEnv('BASE_URL', '/varo/')
    window.history.replaceState(null, '', '/varo/examples/?category=retail&block=retail-product-detail&target=weapp-react')
    const wrapper = mount(MiniProgramBlocksGallery, { props: { locale: 'zh' } })
    await flushPromises()
    const card = wrapper.get('[data-block="retail-product-detail"]')
    const tabs = card.findAll('.varo-block-card__target-tabs button')
    const react = tabs.find(button => button.text() === '微信 React')!
    const docs = '/components/product-gallery#retail-product-detail'

    expect(react.attributes('aria-pressed')).toBe('true')
    expect(card.get('.varo-block-card__command code').text()).toBe('pnpm dlx @varo-ui/cli add --target weapp-react blocks/retail-product-detail')
    expect(card.get('.varo-block-card__source-head code').text()).toBe('src/components/blocks/retail-product-detail.tsx')
    expect(card.get('pre code').text()).toContain('import { RetailProductDetail } from \'./components/blocks/retail-product-detail\'')
    expect(card.get('pre code').text()).toContain('onQuantityChange={setQuantity}')
    expect(card.get('.varo-block-card__install-note a').attributes('href')).toBe(`/varo${docs}`)
    expect(card.get('.varo-block-card__preview img').attributes('src')).toBe('/varo/blocks/retail-product-detail.png')
    expect(card.get('.varo-block-card__preview-note').text()).toContain('Wevu')
    expect(card.get('.varo-block-card__evidence').text()).toContain('Wevu 开发者工具截图')

    await tabs.find(button => button.text() === 'Weapp')!.trigger('click')
    expect(new URL(window.location.href).searchParams.get('target')).toBe('weapp')
    expect(card.get('.varo-block-card__command code').text()).toContain('--target weapp blocks/retail-product-detail')
    expect(card.get('pre code').text()).toContain('<RetailProductDetail v-model:quantity="quantity"')
    expect(card.find('.varo-block-card__install-note a').exists()).toBe(false)
    expect(card.find('.varo-block-card__preview-note').exists()).toBe(false)

    await wrapper.setProps({ locale: 'en' })
    await react.trigger('click')
    const params = new URL(window.location.href).searchParams
    expect(params.get('block')).toBe('retail-product-detail')
    expect(params.get('target')).toBe('weapp-react')
    expect(params.get('category')).toBe('retail')
    expect(card.get('.varo-block-card__install-note a').attributes('href')).toBe(`/varo/en${docs}`)
    expect(card.get('.varo-block-card__evidence').text()).toContain('Wevu DevTools screenshot')
  })

  it.each([
    {
      id: 'retail-home',
      component: 'RetailHome',
      docs: '/components/product-card#retail-home',
      wevu: '<RetailHome :categories="categories"',
    },
    {
      id: 'retail-category',
      component: 'RetailCategory',
      docs: '/components/product-card#retail-category',
      wevu: '<RetailCategory v-model:active-id="activeId"',
    },
    {
      id: 'retail-cart',
      component: 'RetailCart',
      docs: '/components/cart-item#retail-cart',
      wevu: '<RetailCart :items="cartItems"',
    },
    {
      id: 'retail-checkout',
      component: 'RetailCheckout',
      docs: '/components/address-card#retail-checkout',
      wevu: '<RetailCheckout :address="address"',
    },
    {
      id: 'retail-order-list',
      component: 'RetailOrderList',
      docs: '/components/order-card#retail-order-list',
      wevu: '<RetailOrderList :orders="orders"',
    },
    {
      id: 'retail-profile',
      component: 'RetailProfile',
      docs: '/components/member-card#retail-profile',
      wevu: '<RetailProfile name="Varo User"',
      builtInHosts: true,
    },
  ])('restores the React $id URL with localized setup and a Wevu screenshot', async ({ id, component, docs, wevu, builtInHosts }) => {
    vi.stubEnv('BASE_URL', '/varo/')
    window.history.replaceState(null, '', `/varo/en/examples/?category=retail&block=${id}&target=weapp-react`)
    const wrapper = mount(MiniProgramBlocksGallery, { props: { locale: 'en' } })
    await flushPromises()
    const card = wrapper.get(`[data-block="${id}"]`)
    const tabs = card.findAll('.varo-block-card__target-tabs button')
    const react = tabs.find(button => button.text() === 'WeChat React')!

    expect(react.attributes('aria-pressed')).toBe('true')
    expect(card.get('.varo-block-card__command code').text()).toBe(`pnpm dlx @varo-ui/cli add --target weapp-react blocks/${id}`)
    expect(card.get('.varo-block-card__source-head code').text()).toBe(`src/components/blocks/${id}.tsx`)
    expect(card.get('pre code').text()).toContain(`import { ${component} } from './components/blocks/${id}'`)
    const setup = card.get('.varo-block-card__install-note a')
    expect(setup.attributes('href')).toBe(`/varo/en${docs}`)
    if (builtInHosts) {
      expect(setup.text()).toContain('default depth of 4 without a host plugin')
      expect(setup.text()).not.toContain('varoReactHosts')
    }
    else {
      expect(setup.text()).toContain('varoReactHosts({ maxDepth: 8 })')
    }
    expect(card.get('.varo-block-card__preview img').attributes('src')).toBe(`/varo/blocks/${id}.png`)
    expect(card.get('.varo-block-card__preview-note').text()).toContain('Wevu')
    expect(card.get('.varo-block-card__evidence').text()).toContain('Wevu DevTools screenshot')

    await tabs.find(button => button.text() === 'Weapp')!.trigger('click')
    expect(new URL(window.location.href).searchParams.get('target')).toBe('weapp')
    expect(card.get('pre code').text()).toContain(wevu)
    expect(card.find('.varo-block-card__preview-note').exists()).toBe(false)

    await wrapper.setProps({ locale: 'zh' })
    await react.trigger('click')
    const params = new URL(window.location.href).searchParams
    expect(params.get('block')).toBe(id)
    expect(params.get('target')).toBe('weapp-react')
    const localizedSetup = card.get('.varo-block-card__install-note a')
    expect(localizedSetup.attributes('href')).toBe(`/varo${docs}`)
    expect(localizedSetup.text()).toContain(builtInHosts ? '默认深度 4 即可，无需宿主插件' : 'varoReactHosts({ maxDepth: 8 })')
    expect(card.get('.varo-block-card__evidence').text()).toContain('Wevu 开发者工具截图')
  })

  it.each([
    ['login-form', 'LoginForm', 'varoReactHosts({ maxDepth: 4 })', 'build-your-own'],
    ['profile-card', 'ProfileCard', 'default depth of 4 without a host plugin', 'profile-edit'],
    ['profile-edit', 'ProfileEdit', 'varoReactHosts({ maxDepth: 4 })', 'profile-edit'],
    ['order-filter', 'OrderFilter', 'default depth of 4 without a host plugin', 'order-filter'],
  ])('distinguishes the WeChat React setup for %s from the existing SFC', async (id, component, setup, guide) => {
    vi.stubEnv('BASE_URL', '/varo/')
    window.history.replaceState(null, '', `/varo/en/examples/?category=business&block=${id}&target=weapp-react`)
    const wrapper = mount(MiniProgramBlocksGallery, { props: { locale: 'en' } })
    await flushPromises()
    const card = wrapper.get(`[data-block="${id}"]`)
    expect(card.get('.varo-block-card__command code').text()).toContain(`--target weapp-react blocks/${id}`)
    expect(card.get('pre code').text()).toContain(`import { ${component} } from './components/blocks/${id}'`)
    const link = card.get('.varo-block-card__install-note a')
    expect(link.text()).toContain(setup)
    expect(link.attributes('href')).toBe(`/varo/en/blocks/${guide}#${id}-react`)
    await card.findAll('.varo-block-card__target-tabs button').find(button => button.text() === 'H5')!.trigger('click')
    expect(card.get('.varo-block-card__source-head code').text()).toBe(`src/components/blocks/${id}.vue`)
    expect(card.find('.varo-block-card__install-note a').exists()).toBe(false)
  })

  it('ignores a React URL target for a Block without a React implementation', async () => {
    window.history.replaceState(null, '', '/examples/?block=agent-chat&target=weapp-react')
    const wrapper = mount(MiniProgramBlocksGallery, { props: { locale: 'en' } })
    await flushPromises()
    const card = wrapper.get('[data-block="agent-chat"]')

    expect(card.attributes('data-target')).toBe('weapp')
    expect(card.get('.varo-block-card__command code').text()).toContain('--target weapp blocks/agent-chat')
    expect(card.findAll('.varo-block-card__target-tabs button')
      .filter(button => button.text() === 'WeChat React')).toHaveLength(0)
  })

  it('expands usage, switches target, and copies the exact install command', async () => {
    const writeText = vi.fn((text: string) => Promise.resolve(text))
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    const wrapper = mount(MiniProgramBlocksGallery, { props: { locale: 'zh' } })
    const card = wrapper.get('[data-block=\"login-form\"]')

    expect(card.get('.varo-block-card__command code').text()).toContain(
      'add --target weapp blocks/login-form',
    )

    const targetGroup = card.get('.varo-block-card__target-tabs')
    expect(targetGroup.attributes('role')).toBe('group')
    expect(targetGroup.findAll('button')[0]!.attributes('aria-pressed')).toBe('true')

    await targetGroup.findAll('button')[1]!.trigger('click')
    expect(card.get('.varo-block-card__command code').text()).toContain(
      'add --target h5 blocks/login-form',
    )
    expect(card.attributes('data-target')).toBe('h5')
    expect(card.findAll('.varo-block-card__target-tabs button')[1]!.attributes('aria-pressed')).toBe('true')
    const params = new URL(window.location.href).searchParams
    expect(params.get('block')).toBe('login-form')
    expect(params.get('target')).toBe('h5')

    await card.get('.varo-block-card__command button').trigger('click')
    expect(writeText).toHaveBeenCalledWith(
      'pnpm dlx @varo-ui/cli add --target h5 blocks/login-form',
    )
  })
})

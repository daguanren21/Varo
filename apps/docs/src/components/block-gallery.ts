export type BlockCategory = 'agent' | 'business' | 'retail'
export type BlockGalleryLocale = 'en' | 'zh'
export type BlockTarget = 'h5' | 'weapp' | 'weapp-react'

export interface BlockPreviewAsset {
  source: string
}

export interface ResolvedBlockPreviewAsset extends BlockPreviewAsset {
  target: BlockTarget
}

export interface BlockGalleryDefinition {
  category: BlockCategory
  componentName: string
  dependencies: string[]
  description: Record<BlockGalleryLocale, string>
  id: string
  previewAssets?: Partial<Record<BlockTarget, BlockPreviewAsset>>
  react?: {
    docs: string
    pluginMaxDepth: number | null
    usage: string
  }
  setup?: string
  targets: BlockTarget[]
  title: Record<BlockGalleryLocale, string>
  usage: string
}

export const blockGalleryDefinitions: BlockGalleryDefinition[] = [
  {
    category: 'business',
    componentName: 'LoginForm',
    dependencies: ['button', 'input', 'switch'],
    id: 'login-form',
    previewAssets: { h5: { source: '/blocks/login-form-h5.png' } },
    targets: ['weapp', 'h5', 'weapp-react'],
    react: {
      docs: '/blocks/build-your-own#login-form-react',
      pluginMaxDepth: 4,
      usage: `// src/login.tsx
import { Text } from '@weapp-vite/react'
import { useState } from 'react'
import { LoginForm } from './components/blocks/login-form'

export function LoginExample() {
  const [submitted, setSubmitted] = useState(false)
  return submitted
    ? <Text>Demo event received. No account was accessed.</Text>
    : (
        <LoginForm
          title="Local demo" description="Use demo text only. Do not enter real credentials."
          initialPhone="00000000000" initialRemember={false} submitText="Try form"
          onSubmit={() => setSubmitted(true)}
        />
      )
}`,
    },
    title: { zh: '登录表单', en: 'Login Form' },
    description: { zh: '手机号、密码、记住状态、错误与加载反馈。', en: 'Phone, password, remember, error, and loading states.' },
    usage: '<LoginForm :key="attempt" title="Local demo" initial-phone="00000000000" :description="notice" @submit="handleLogin" />',
    setup: `const attempt = shallowRef(0)
const notice = shallowRef('Use demo text only. Do not enter real credentials.')
function handleLogin() {
  attempt.value++
  notice.value = 'Demo event received. No account was accessed.'
}`,
  },
  {
    category: 'business',
    componentName: 'ProfileCard',
    dependencies: ['avatar', 'badge', 'button'],
    id: 'profile-card',
    previewAssets: { h5: { source: '/blocks/profile-card-h5.png' } },
    targets: ['weapp', 'h5', 'weapp-react'],
    react: {
      docs: '/blocks/profile-edit#profile-card-react',
      pluginMaxDepth: null,
      usage: `// src/profile.tsx
import { Text } from '@weapp-vite/react'
import { useState } from 'react'
import { ProfileCard } from './components/blocks/profile-card'

const stats = [{ label: 'Orders', value: 12 }, { label: 'Coupons', value: 0 }]

export function Profile() {
  const [selected, setSelected] = useState('')
  return (
    <ProfileCard
      user={{ name: 'Lin', status: 'Active' }} stats={stats}
      onSelectStat={({ stat }) => setSelected(stat.label + ': ' + stat.value)}
    >
      {selected && <Text>{selected}</Text>}
    </ProfileCard>
  )
}`,
    },
    title: { zh: '用户资料卡', en: 'Profile Card' },
    description: { zh: '头像、身份状态、统计信息与编辑动作。', en: 'Avatar, identity status, statistics, and edit action.' },
    usage: '<ProfileCard :user="user" :stats="stats" @edit="openEditor" />',
    setup: 'const user = { name: \'Varo User\', status: \'Active\' }\nconst stats = [{ label: \'Orders\', value: 12 }]\nfunction openEditor() {}',
  },
  {
    category: 'business',
    componentName: 'ProfileEdit',
    dependencies: ['button', 'input', 'select'],
    id: 'profile-edit',
    previewAssets: { h5: { source: '/blocks/profile-edit-h5.png' } },
    targets: ['weapp', 'h5', 'weapp-react'],
    react: {
      docs: '/blocks/profile-edit#profile-edit-react',
      pluginMaxDepth: 4,
      usage: `// src/editor.tsx
import type { ProfileDraft } from './components/blocks/profile-edit'
import { Text } from '@weapp-vite/react'
import { useState } from 'react'
import { ProfileEdit } from './components/blocks/profile-edit'

const cities = [{ label: 'Hangzhou', value: 0 }]

export function Editor() {
  const [saved, setSaved] = useState<ProfileDraft>()
  return saved
    ? <Text>{saved.name}</Text>
    : <ProfileEdit cities={cities} onSubmit={setSaved} />
}`,
    },
    title: { zh: '资料编辑', en: 'Profile Edit' },
    description: { zh: '姓名、手机号、城市搜索、简介与提交状态。', en: 'Name, phone, searchable city, biography, and submit state.' },
    usage: '<ProfileEdit :cities="cities" @submit="saveProfile" />',
    setup: 'const cities = [{ label: \'杭州\', value: \'hangzhou\' }]\nfunction saveProfile(profile: unknown) {\n  console.log(profile)\n}',
  },
  {
    category: 'business',
    componentName: 'ProductList',
    dependencies: ['badge', 'button', 'empty', 'image'],
    id: 'product-list',
    previewAssets: { h5: { source: '/blocks/product-list-h5.png' } },
    targets: ['weapp', 'h5', 'weapp-react'],
    react: {
      docs: '/components/product-card#product-list',
      pluginMaxDepth: 8,
      usage: `// src/shop.tsx
import { useState } from 'react'
import { ProductList } from './components/blocks/product-list'

const products = [
  { id: 'tea', name: 'Tea', price: 1290 },
]

export function Shop() {
  const [count, setCount] = useState(0)
  return (
    <ProductList
      items={products}
      description={'Cart: ' + count}
      onAddToCart={() => setCount(n => n + 1)}
    />
  )
}`,
    },
    title: { zh: '商品列表', en: 'Product List' },
    description: { zh: '商品、库存、价格、空状态、选择与加购动作。', en: 'Products, inventory, pricing, empty state, selection, and cart actions.' },
    usage: '<ProductList :items="products" @add-to-cart="addToCart" />',
    setup: 'const products = []\nfunction addToCart(payload: unknown) {\n  console.log(payload)\n}',
  },
  {
    category: 'business',
    componentName: 'OrderFilter',
    dependencies: ['button', 'checkbox', 'input-number', 'tag'],
    id: 'order-filter',
    previewAssets: { h5: { source: '/blocks/order-filter-h5.png' } },
    targets: ['weapp', 'h5', 'weapp-react'],
    react: {
      docs: '/blocks/order-filter#order-filter-react',
      pluginMaxDepth: null,
      usage: `// src/orders.tsx
import { Text } from '@weapp-vite/react'
import { useState } from 'react'
import { OrderFilter } from './components/blocks/order-filter'

export function Orders() {
  const [summary, setSummary] = useState('')
  return (
    <>
      <OrderFilter onApply={({ statuses, minPrice, maxPrice }) => {
        setSummary(statuses.length + ' selected · ¥' + minPrice + ' – ¥' + maxPrice)
      }} />
      {summary && <Text>{summary}</Text>}
    </>
  )
}`,
    },
    title: { zh: '订单筛选', en: 'Order Filter' },
    description: { zh: '多状态选择、金额区间校验、重置与应用事件。', en: 'Status selection, amount validation, reset, and apply events.' },
    usage: '<OrderFilter :result-count="128" @apply="loadOrders" />',
    setup: 'function loadOrders(filters: unknown) {\n  console.log(filters)\n}',
  },
  {
    category: 'agent',
    componentName: 'AgentChat',
    dependencies: ['agent-ui', '@varo-ui/ai'],
    id: 'agent-chat',
    previewAssets: { h5: { source: '/blocks/agent-chat-h5.png' } },
    targets: ['weapp', 'h5'],
    title: { zh: 'Agent 对话', en: 'Agent Chat' },
    description: { zh: '增量 Markdown、工具状态、审批与输入组合。', en: 'Incremental Markdown, tool state, approvals, and composer.' },
    usage: '<AgentChat v-if="open" v-model="prompt" :messages="messages" @submit="send" @newConversation="newConversation" @close="open = false" />\n  <button v-else @click="open = true">打开会话</button>',
    setup: `import type { AgentConversationMessage } from '@/components/agent-ui/types'

const open = shallowRef(true)
const prompt = shallowRef('')
const messages = shallowRef<AgentConversationMessage[]>([])
let sequence = 0
function send(content: string) {
  messages.value = [...messages.value, { id: String(++sequence), role: 'user', content }]
  prompt.value = ''
}
function newConversation() {
  messages.value = []
  prompt.value = ''
}`,
  },
  {
    category: 'retail',
    componentName: 'RetailHome',
    dependencies: ['button', 'card', 'image', 'input', 'tag'],
    id: 'retail-home',
    targets: ['weapp', 'weapp-react'],
    react: {
      docs: '/components/product-card#retail-home',
      pluginMaxDepth: 8,
      usage: `// src/home.tsx
import { Text } from '@weapp-vite/react'
import { useState } from 'react'
import { RetailHome } from './components/blocks/retail-home'
import { normalizeRetailProduct } from './lib/retail'

const products = [
  normalizeRetailProduct({ id: 'tea', category: 'drinks', name: 'Green tea', price: 1290, stock: 5 }),
  normalizeRetailProduct({ id: 'cup', category: 'cups', name: 'Travel cup', price: 1590, stock: 2 }),
]

export function RetailHomeDemo() {
  const [keyword, setKeyword] = useState('')
  const [query, setQuery] = useState('')
  return (
    <RetailHome
      title="Travel supplies" placeholder="Search by name"
      keyword={keyword}
      onKeywordChange={next => {
        setKeyword(next)
        if (next === '') { setQuery('') }
      }}
      onSearch={next => setQuery(next.toLowerCase())}
      products={query ? products.filter(item => item.name.toLowerCase().includes(query)) : products}
      renderToolbar={count => <Text>{'Results: ' + count}</Text>}
    />
  )
}`,
    },
    title: { zh: '零售首页', en: 'Retail Home' },
    description: { zh: '搜索商品、浏览分类并进入购物车。', en: 'Search products, browse categories and open the cart.' },
    usage: '<RetailHome :categories="categories" :products="products" />',
    setup: 'const categories = []\nconst products = []',
  },
  {
    category: 'retail',
    componentName: 'RetailCategory',
    dependencies: ['button', 'card', 'image'],
    id: 'retail-category',
    targets: ['weapp', 'weapp-react'],
    react: {
      docs: '/components/product-card#retail-category',
      pluginMaxDepth: 8,
      usage: `// src/category.tsx
import { Text } from '@weapp-vite/react'
import { useState } from 'react'
import { RetailCategory } from './components/blocks/retail-category'
import { normalizeRetailProduct } from './lib/retail'

const categories = [
  { id: 'drinks', label: 'Drinks' },
  { id: 'cups', label: 'Cups' },
  { id: 'bags', label: 'Bags' },
]
const products = [
  normalizeRetailProduct({ id: 'tea', category: 'drinks', name: 'Green tea', price: 1290, stock: 5 }),
  normalizeRetailProduct({ id: 'cup', category: 'cups', name: 'Travel cup', price: 1590, stock: 2 }),
]

export function RetailCategoryDemo() {
  const [activeIds, setActiveIds] = useState<string[]>([])
  return (
    <RetailCategory
      categories={categories} products={products}
      activeIds={activeIds} onActiveIdsChange={setActiveIds}
      renderToolbar={count => <Text>{'Results: ' + count}</Text>}
      emptyText="No products in these categories"
    />
  )
}`,
    },
    title: { zh: '零售分类', en: 'Retail Category' },
    description: { zh: '按分类浏览商品，分别处理查看和加购。', en: 'Browse products by category with separate view and cart actions.' },
    usage: '<RetailCategory v-model:active-id="activeId" :categories="categories" :products="products" />',
    setup: 'const activeId = shallowRef(\'women\')\nconst categories = []\nconst products = []',
  },
  {
    category: 'retail',
    componentName: 'RetailCart',
    dependencies: ['button', 'checkbox', 'empty', 'image', 'input-number'],
    id: 'retail-cart',
    targets: ['weapp', 'weapp-react'],
    react: {
      docs: '/components/cart-item#retail-cart',
      pluginMaxDepth: 8,
      usage: `// src/cart.tsx
import { useState } from 'react'
import { RetailCart } from './components/blocks/retail-cart'
import { normalizeRetailProduct } from './lib/retail'

const product = normalizeRetailProduct({
  id: 'tea', name: 'Tea', price: 1290, stock: 5,
})

export function Cart() {
  const [selected, setSelected] = useState(true)
  const [quantity, setQuantity] = useState(1)
  const [estimate, setEstimate] = useState('')
  return (
    <RetailCart
      items={[{ product, selected, quantity }]}
      onSelect={next => setSelected(next.selected)}
      onSelectAll={next => setSelected(next.selected)}
      onQuantityChange={next => setQuantity(next.quantity)}
      buttonText="Estimate"
      onCheckout={({ total }) => setEstimate('Last estimate: ' + total + ' cents')}
      tip={estimate}
    />
  )
}`,
    },
    title: { zh: '购物车', en: 'Retail Cart' },
    description: { zh: '商品选择、数量、合计、空状态与结算。', en: 'Selection, quantity, totals, empty state, and checkout.' },
    usage: '<RetailCart :items="cartItems" :total="total" @checkout="checkout" />',
    setup: 'const cartItems = []\nconst total = 0\nfunction checkout() {}',
  },
  {
    category: 'retail',
    componentName: 'RetailProductDetail',
    dependencies: ['badge', 'button', 'image', 'input-number'],
    id: 'retail-product-detail',
    targets: ['weapp', 'weapp-react'],
    react: {
      docs: '/components/product-gallery#retail-product-detail',
      pluginMaxDepth: 8,
      usage: `// src/detail.tsx
import { Text } from '@weapp-vite/react'
import { useState } from 'react'
import { RetailProductDetail } from './components/blocks/retail-product-detail'
import { normalizeRetailProduct } from './lib/retail'

const product = normalizeRetailProduct({
  id: 'tea', name: 'Tea', price: 1290, stock: 5,
})

export function Detail() {
  const [quantity, setQuantity] = useState(1)
  const [inCart, setInCart] = useState(0)
  return (
    <RetailProductDetail
      product={product}
      quantity={quantity}
      inCart={inCart}
      onQuantityChange={setQuantity}
      onAdd={({ quantity: added }) => {
        setInCart(inCart + added)
        setQuantity(1)
      }}
    >
      <Text>{'In cart: ' + inCart}</Text>
    </RetailProductDetail>
  )
}`,
    },
    title: { zh: '商品详情', en: 'Product Detail' },
    description: { zh: '商品主图、价格、库存、数量、加购与购买。', en: 'Product image, pricing, stock, quantity, cart, and buy actions.' },
    usage: '<RetailProductDetail v-model:quantity="quantity" :product="product" />',
    setup: 'const quantity = shallowRef(1)\nconst product = {}',
  },
  {
    category: 'retail',
    componentName: 'RetailCheckout',
    dependencies: ['button', 'card', 'image', 'tag'],
    id: 'retail-checkout',
    targets: ['weapp', 'weapp-react'],
    react: {
      docs: '/components/address-card#retail-checkout',
      pluginMaxDepth: 8,
      usage: `// src/checkout.tsx
import { useState } from 'react'
import { RetailCheckout } from './components/blocks/retail-checkout'
import { normalizeRetailProduct } from './lib/retail'

const product = normalizeRetailProduct({
  id: 'tea', name: 'Tea', price: 1290, stock: 5,
})
const items = [{ product, selected: true, quantity: 2 }]
const address = {
  name: 'Demo guest', phone: '000-000-0042', detail: 'Demo station, locker A',
}

export function Checkout() {
  const [estimate, setEstimate] = useState('')
  return (
    <RetailCheckout
      items={items} address={address}
      shipping={500} discount={300}
      buttonText="Check total" tip={estimate}
      onSubmit={({ total }) => setEstimate('Local estimate: ' + total + ' cents')}
    />
  )
}`,
    },
    title: { zh: '结算确认', en: 'Retail Checkout' },
    description: { zh: '受控结算：地址、库存校验、金额、加载、错误重试与提交中状态。', en: 'Controlled checkout with address and stock validation, totals, loading, error recovery, and pending submission.' },
    usage: '<RetailCheckout :address="address" :items="items" :total="total" @submit="submitOrder" />',
    setup: 'const address = {}\nconst items = []\nconst total = 0\nfunction submitOrder() {}',
  },
  {
    category: 'retail',
    componentName: 'RetailOrderList',
    dependencies: ['button', 'empty', 'image', 'tag'],
    id: 'retail-order-list',
    targets: ['weapp', 'weapp-react'],
    react: {
      docs: '/components/order-card#retail-order-list',
      pluginMaxDepth: 8,
      usage: `// src/orders.tsx
import type { RetailOrderFilter } from './components/blocks/retail-order-list'
import type { RetailOrderSummary } from './lib/retail'
import { useState } from 'react'
import { RetailOrderList } from './components/blocks/retail-order-list'
import { normalizeRetailProduct } from './lib/retail'

const orders: RetailOrderSummary[] = [{
  id: 'A1', createdAt: '2026-10-02', status: 'completed',
  preview: normalizeRetailProduct({ id: 'tea', name: 'Tea', price: 1290 }),
  itemCount: 2, total: 2580,
}]

export function Orders() {
  const [status, setStatus] = useState<RetailOrderFilter>('all')
  const [title, setTitle] = useState('Sample orders')
  return (
    <RetailOrderList
      orders={orders} title={title}
      status={status} onStatusChange={setStatus}
      onView={order => setTitle('Order ' + order.id)}
      canAct={(order, action) => order.id === 'A1' && action === 'rebuy'}
      onAction={({ order }) => setTitle('Product: ' + order.preview.name)}
    />
  )
}`,
    },
    title: { zh: '订单列表', en: 'Retail Order List' },
    description: { zh: '按状态筛选订单，查看商品摘要、合计与可用操作。', en: 'Filter orders by status and review product summaries, totals and available actions.' },
    usage: '<RetailOrderList :orders="orders" @action="handleOrder" />',
    setup: 'const orders = []\nfunction handleOrder(order: unknown) {\n  console.log(order)\n}',
  },
  {
    category: 'retail',
    componentName: 'RetailProfile',
    dependencies: ['avatar', 'button', 'tag'],
    id: 'retail-profile',
    targets: ['weapp', 'weapp-react'],
    react: {
      docs: '/components/member-card#retail-profile',
      pluginMaxDepth: null,
      usage: `// src/profile.tsx
import { useState } from 'react'
import { RetailProfile } from './components/blocks/retail-profile'

const orderCounts = { 'pending-receipt': 1, completed: 2 }

export function Profile() {
  const [note, setNote] = useState('Local preview')
  return (
    <RetailProfile
      memberId="demo" name="Demo member" description={note}
      points={120} addressCount={1} couponCount={0}
      orderCounts={orderCounts}
      canOpen={action => action !== 'service'}
      onAction={action => setNote('Local preview: ' + action)}
    />
  )
}`,
    },
    title: { zh: '会员中心', en: 'Retail Profile' },
    description: { zh: '会员信息、订单、地址、优惠券与售后入口。', en: 'Membership, orders, addresses, coupons, and service entry.' },
    usage: '<RetailProfile name="Varo User" :points="2680" :order-counts="orderCounts" />',
    setup: 'const orderCounts = {}',
  },
]

export const blockGalleryCaptureDate = '2026-10-05'

export function blockPreviewAsset(
  block: BlockGalleryDefinition,
  target: BlockTarget,
): ResolvedBlockPreviewAsset {
  const requestedAsset = block.previewAssets?.[target]
  if (requestedAsset) {
    return { ...requestedAsset, target }
  }

  const weappAsset = block.previewAssets?.weapp
  return weappAsset
    ? { ...weappAsset, target: 'weapp' }
    : {
        source: `/blocks/${block.id}.png`,
        target: 'weapp',
      }
}

export function blockInstallCommand(block: BlockGalleryDefinition, target: BlockTarget) {
  return `pnpm dlx @varo-ui/cli add --target ${target} blocks/${block.id}`
}

export function blockUsageSource(block: BlockGalleryDefinition, target: BlockTarget) {
  if (target === 'weapp-react') {
    if (!block.react) { throw new Error(`Missing React example for blocks/${block.id}`) }
    return block.react.usage
  }
  const importPath = `@/components/blocks/${block.id}.vue`
  const runtimeImport = block.setup?.includes('shallowRef')
    ? `import { shallowRef } from '${target === 'weapp' ? 'wevu' : 'vue'}'\n`
    : ''
  const setup = block.setup ? `\n${block.setup}\n` : '\n'

  return `<script setup lang="ts">\n${runtimeImport}import ${block.componentName} from '${importPath}'\n${setup}<\/script>\n\n<template>\n  ${block.usage}\n</template>`
}

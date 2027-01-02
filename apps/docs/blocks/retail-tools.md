# 零售工具 Blocks

优惠券、凭证、评价、收藏、移动比较和筛选均可独立安装。六个 Block 都提供稳定的微信 Wevu（`weapp`）和实验性的微信 React（`weapp-react`）可编辑源码，不支持 H5 或其他目标。它们复用既有零售模型，不替代购物车、结算或商品详情。

## 安装与目标边界

以下命令适用于 Wevu。微信 React 项目按[可编辑源码接入说明](/guide/installation#weapp-react)配置宿主和全局样式，使用各节的 `weapp-react` 命令。

```bash
pnpm dlx @varo-ui/cli add --target weapp blocks/retail-coupons
pnpm dlx @varo-ui/cli add --target weapp blocks/retail-receipt
pnpm dlx @varo-ui/cli add --target weapp blocks/retail-reviews
pnpm dlx @varo-ui/cli add --target weapp blocks/retail-wishlist
pnpm dlx @varo-ui/cli add --target weapp blocks/retail-comparison
pnpm dlx @varo-ui/cli add --target weapp blocks/retail-filters
```

组件安装在 `src/components/blocks/`：Wevu 使用 `retail-*.vue`，不导入 Vue DOM 运行时；React 从本地 `retail-*.tsx` 具名导入，不从 npm 包根入口导入。两者共用对应的 `retail-*.types.ts`。金额按整数分传入。依赖 `src/lib/retail` 的 Block 可用 `formatRetailMoney` 将分转成保留两位小数的元字符串，货币符号由界面添加。

- 应用负责数据、库存、权限、资格、业务校验、提交、持久化、导航、支付、退款、客服和文件操作。事件和回调只请求操作，不表示成功。Block 不请求网络、不写存储，也不提前改变业务数据。
- Wevu 原生事件只携带一个 detail 值；包含多项信息的操作使用一个对象，不能传入多个 Vue 回调参数。React 使用各节列出的回调。
- Wevu 首次绑定前集合默认为空数组。`selectedId`、`receipt` 缺省时保留原生 null；`open` 只有显式 `true` 才打开。应用仍需提供符合完整类型的业务数据。
- ID 必须稳定且在各集合内唯一。应用接受操作前应重新查找当前记录，检查权限和版本；处理异步任务时立即传入 `busy`，避免重复请求。

### 公共状态

六个 Block 都接受可选 `loading`、`disabled`、`busy`（默认 `false`）及 `error`（默认空字符串）。加载、禁用或忙碌时禁止操作，数据、金额、理由和错误仍可查看。`error` 不清空数据或自动重试；需阻止修改时配合 `disabled`。空数据有提示，长文字会换行，无需悬停查看。

[筛选](#retail-filters)在上述状态下仍可取消。其他五个 Block 可由应用在容器中提供取消按钮。

## 优惠券 `retail-coupons` {#retail-coupons}

微信 React 项目使用 `varo add --target weapp-react blocks/retail-coupons`，从 `src/components/blocks/retail-coupons.tsx` 导入 `RetailCoupons`。沿用下方数据契约，回调为 `onClaim(id)` 和 `onSelect(id)`，见 [React 示例](/components/coupon#retail-coupons)。

| Prop         | 类型             | 含义                             |
| ------------ | ---------------- | -------------------------------- |
| `items`      | `RetailCoupon[]` | 必传，首次绑定前默认 `[]`        |
| `selectedId` | `string \| null` | 受控选中项；缺省/null 表示未选中 |

`RetailCoupon` 字段：

| 字段                                     | 类型                                            | 含义                                              |
| ---------------------------------------- | ----------------------------------------------- | ------------------------------------------------- |
| `id`, `title`, `description`, `validity` | `string`                                        | 稳定 ID、标题、完整条件说明和应用提供的有效期文字 |
| `amount`                                 | `number`                                        | 整数分面额                                        |
| `status`                                 | `'available' \| 'owned' \| 'used' \| 'expired'` | 应用提供的券状态                                  |
| `eligible`                               | `boolean`                                       | 应用计算的适用资格；Block 不按金额或时间自行推断  |
| `canClaim`, `canSelect`                  | `boolean`                                       | 显式动作授权                                      |
| `reason`                                 | `string?`                                       | 不适用/不可操作的原因                             |
| `disabled`, `busy`                       | `boolean?`                                      | 单券禁用/在途状态                                 |

事件 `claim(id: string)`、`select(id: string)` 都重新按 ID 查找当前券。领取要求 `available + eligible + canClaim`；选择要求 `owned + eligible + canSelect`，且不是已选券。已使用、过期、不适用、禁用或忙碌的动作被阻止。领取后只有应用更新 `status`，选择后只有应用更新 `selectedId`。

```vue
<RetailCoupons
  :items="offers"
  :selected-id="selectedCouponId"
  :busy="claimPending"
  :error="couponError"
  @claim="requestClaim"
  @select="requestSelection"
/>
```

应用需要实现 `requestClaim`/`requestSelection` 处理器，并在服务接受请求后更新券状态或选中值。

## 凭证 `retail-receipt` {#retail-receipt}

微信 React 项目使用 `varo add --target weapp-react blocks/retail-receipt`，从 `src/components/blocks/retail-receipt.tsx` 导入 `RetailReceiptBlock`。沿用下方契约，使用 `onAction(intent)` 回调，见 [React 示例](/components/price-breakdown#retail-receipt)。

`receipt?: RetailReceipt | null` 控制内容；null/缺省显示空态。订单和支付状态是独立注入的事实，不由金额推断。

`RetailReceipt`：

- `id`, `orderId`, `issuedAt: string`：凭证、订单和应用格式化时间。
- `orderStatus: RetailOrderSummary['status']`：`pending-payment`、`pending-delivery`、`pending-receipt`、`completed` 或 `after-sale`，复用既有零售类型。
- `paymentStatus: 'unpaid' | 'pending' | 'paid' | 'failed' | 'refunded'`。
- `lines: { id, product: RetailProduct, quantity: number, total: number }[]`：应用核算的行金额，单位分。
- `totals: { id: string, label: string, amount: number }[]`：应用提供的金额明细；折扣可以为负数。
- `paidTotal: number`：实际支付金额，单位分；Block 不根据行金额重新计算，也不会执行付款。
- `details: { id: string, label: string, value: string }[]`：付款方式、配送、抬头、业务说明等完整凭证信息。
- `grants: Record<'refund' | 'contact' | 'download', boolean>`：三个动作逐项显式授权，只有 `true` 可用。
- `actionReason?: string`：授权限制说明。

事件 `action({ receiptId, orderId, action })` 中 `action: RetailReceiptAction` 为 `refund`、`contact` 或 `download`。应用负责确认、执行、失败反馈，以及微信支付、客服或文件 API 的接入。事件不保证这些 API 可用；退款或下载完成后才能显示成功。

## 评价 `retail-reviews` {#retail-reviews}

微信 React 项目使用 `varo add --target weapp-react blocks/retail-reviews`，从 `src/components/blocks/retail-reviews.tsx` 导入 `RetailReviews`。使用 `onDraftChange`、`onSubmit` 和 `onHelpful` 回调。原生多行输入需要 `varoReactHosts()`，见 [React 示例](/components/review-card#retail-reviews)。

| Prop            | 类型                | 含义                                                                        |
| --------------- | ------------------- | --------------------------------------------------------------------------- |
| `items`         | `RetailReview[]`    | 评价列表，首次绑定前默认 `[]`                                               |
| `draft`         | `RetailReviewDraft` | 受控 `{ rating: number, body: string }`，初始化为 `{ rating: 0, body: '' }` |
| `canSubmit`     | `boolean`           | 应用显式提交授权；初始化为 false                                            |
| `ratingSummary` | `string?`           | 应用计算的评分汇总                                                          |
| `draftError`    | `string?`           | 应用验证/提交错误；不会清除草稿                                             |

`RetailReview` 包含 `id`, `author`, `body`, `createdAt: string`，`rating`, `helpfulCount: number`，`helpfulByViewer`, `canHelpful: boolean`，以及可选 `disabled`, `busy`。

- `draftChange(draft)`：整个草稿值。评分编辑限制为整数 0–5，0 表示未选择；具体提交规则由应用校验。
- `submit(draft)`：当前草稿的快照。只有 `canSubmit` 且未加载/禁用/忙碌才发出；空文案等业务错误由应用返回 `draftError`。
- `helpful(id)`：重新查找当前评价；要求 `canHelpful`、尚未标记且未禁用/忙碌。计数和标记都由应用更新。

评价不支持图片上传或自动审核，也不编造评分。应用接受评价后更新 `items` 和草稿，拒绝时保留草稿。本地示例要求 1–5 分、至少五个字；通用 Block 不强制这些应用规则。

## 收藏 `retail-wishlist` {#retail-wishlist}

微信 React 项目使用 `varo add --target weapp-react blocks/retail-wishlist`，从 `src/components/blocks/retail-wishlist.tsx` 导入 `RetailWishlist`。回调为 `onView`、`onRemove` 和 `onAddToCart`。复用 React 商品行，需要 `varoReactHosts({ maxDepth: 8 })`，见 [React 示例](/components/favorite#retail-wishlist)。

收藏列表完全由 `items: RetailWishlistEntry[]` 决定。每项包含：

- `product: RetailProduct`，复用现有 `category/description/id/image/linePrice/name/price/sales/stock/tags` 契约。
- `canView`, `canRemove`, `canAddToCart: boolean`。
- `reason?: string`, `disabled?: boolean`, `busy?: boolean`。

事件为 `view(productId)`、`remove(productId)`、`addToCart(productId)`。每次激活都重新查找当前成员，检查对应授权；加购还要求真实 `product.stock > 0`。购物袋中已有数量、并发库存变化和购买上限仍由应用决定。Block 不维护一份本地收藏副本。

收藏列表复用 `blocks/product-list` 的 `product-list-item.vue`，无需复制商品详情。原生行的可选 `viewDisabled`、`cartDisabled` 默认为 false，会禁用对应控件并阻止事件；库存和 loading 检查仍生效，H5 API 不变。权限限制不会把库存改成 `inventory = 0`：无权加购但库存为 2 时仍显示 2。

## 移动比较 `retail-comparison` {#retail-comparison}

微信 React 项目使用 `varo add --target weapp-react blocks/retail-comparison`，从 `src/components/blocks/retail-comparison.tsx` 导入 `RetailComparison`，通过 `onView(productId)` 和 `onRemove(productId)` 接收请求。可配合 [VCompareBar](/components/compare-bar#retail-comparison) 管理已选项。

| Prop     | 类型                      | 含义                            |
| -------- | ------------------------- | ------------------------------- |
| `items`  | `RetailComparisonEntry[]` | 受控商品成员，初始化 `[]`       |
| `fields` | `RetailComparisonField[]` | 应用选择的全部字段，初始化 `[]` |

`RetailComparisonField = { id: string, label: string }`。每个 entry 包含 `product: RetailProduct`、`values: Record<string, string>`（按字段 ID 提供完整显示值）、`canView`, `canRemove: boolean`，以及可选 `reason`, `disabled`, `busy`。缺失的字段值明确显示“未提供”，不猜测值。

公开常量 `RETAIL_COMPARISON_LIMIT = 3` 限制比较商品数。移动端按字段纵向展示各商品的完整值，无需横向大表或悬停。超过三件时显示错误并停止字段比较，仍列出**所有**商品及移出、查看控件。应用接受 `remove(productId)` 后可恢复到上限内，并负责 `view(productId)` 导航。没有字段时保留商品，显示“暂无比较字段”。

## 事务式移动筛选 `retail-filters` {#retail-filters}

微信 React 项目安装整个 Block：

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/retail-filters
```

从 `src/components/blocks/retail-filters` 导入 `RetailFilters` 和类型 `RetailFiltersProps`。将抽屉放在页面根部，与触发按钮并列，使用内置宿主的[默认深度 4](/guide/installation#weapp-react-depth) 即可，无需插件。

与 `order-filter` 的一次性 `initialValue` 不同，商品筛选由应用持续控制草稿和默认值。两端都用 `VDrawer`、`VCheckbox`（分类）、`VInputNumber`（价格，步长 100 分）和 `VButton`。排序和库存条件在 Wevu 中使用按钮，在 React 中使用独立的 `VRadio`。若上限调低后草稿超限，React 保留原值并禁止提交；可输入新上限，或点减号一步调回上限。

```ts
interface RetailFilterValue {
  sort: 'recommended' | 'price-asc' | 'price-desc' | 'newest'
  categories: string[]
  minPrice: number // 整数分
  maxPrice: number // 整数分
  availability: 'all' | 'in-stock'
}
```

| Prop         | 类型                       | 含义                                                                  |
| ------------ | -------------------------- | --------------------------------------------------------------------- |
| `open`       | `boolean`                  | 受控打开状态                                                          |
| `draft`      | `RetailFilterValue`        | 应用拥有的草稿，`categories` 存分类 ID                                |
| `categories` | `RetailFilterCategory[]`   | `{ id: string, label: string, disabled?: boolean }`，默认 `[]`        |
| `sorts`      | `RetailFilterSortOption[]` | `{ value: RetailSort, label: string, disabled?: boolean }`，默认 `[]` |
| `priceLimit` | `number`                   | 应用提供的价格上限，非负安全整数分；Wevu 首次绑定前为 0               |
| `canApply`   | `boolean`                  | 有权提交且草稿与已应用条件不同时传 `true`，默认 `false`               |
| `canReset`   | `boolean`                  | 允许重置且草稿不同于默认值时传 `true`，默认 `false`                   |

Wevu 传入上表各项。React 必传 `open`、`draft`、`priceLimit` 和 `onCancel`，其余回调、选项数组和授权开关可省略；两个数组均可只读。下表对照 Wevu 事件和 React 回调。`next` 是新的 `RetailFilterValue` 快照，包含独立的分类数组。

| Wevu                | React                 | 应用处理                                                                                              |
| ------------------- | --------------------- | ----------------------------------------------------------------------------------------------------- |
| `draftChange(next)` | `onDraftChange(next)` | 替换草稿，不改结果。未变化或已禁用的选项不触发。                                                      |
| `apply(next)`       | `onApply(next)`       | 重新校验业务规则。接受后才更新已应用条件并关闭；拒绝则保留抽屉、草稿和原结果，通过 `error` 说明原因。 |
| `reset()`           | `onReset()`           | 仅将草稿恢复为应用提供的默认值。                                                                      |
| `cancel()`          | `onCancel()`          | 点击取消或遮罩时丢弃草稿并关闭；取消在途请求或忽略过期响应。                                          |

Block 不会自行关闭。应用须显式授权提交或重置。提交还要求价格为整数分且 `0 ≤ minPrice ≤ maxPrice ≤ priceLimit`，所选排序和分类仍存在且可选。React 会阻止重复的分类选择和不安全的整数价格。分类 ID 为空白、分类 ID 或排序值重复、`priceLimit` 不是非负安全整数时，React 会抛出配置错误。

以下 `src/` 下的示例在打开时复制已应用条件，`null` 表示抽屉已关闭。示例直接接受有效提交；可在「添加物品 → 出行补给 → 筛选」体验商品结果变化。

```tsx
import type { RetailFilterSortOption, RetailFilterValue } from './components/blocks/retail-filters.types'
import { useState } from 'react'
import { RetailFilters } from './components/blocks/retail-filters'
import { VButton } from './components/ui/button'

const defaults: RetailFilterValue = {
  sort: 'recommended',
  categories: [],
  minPrice: 0,
  maxPrice: 10000,
  availability: 'all',
}
const categories = [{ id: 'bags', label: '背包' }]
const sorts: RetailFilterSortOption[] = [
  { value: 'recommended', label: '推荐' },
  { value: 'price-asc', label: '价格从低到高' },
]

function differs(a: RetailFilterValue, b: RetailFilterValue) {
  return a.sort !== b.sort || a.availability !== b.availability
    || a.minPrice !== b.minPrice || a.maxPrice !== b.maxPrice
    || a.categories.length !== b.categories.length
    || a.categories.some(id => !b.categories.includes(id))
}

export function RetailFiltersDemo() {
  const [committed, setCommitted] = useState(defaults)
  const [draft, setDraft] = useState<RetailFilterValue | null>(null)

  function edit(value: RetailFilterValue) {
    setDraft({ ...value, categories: [...value.categories] })
  }
  function apply(next: RetailFilterValue) {
    setCommitted(next)
    setDraft(null)
  }

  return (
    <>
      <VButton onClick={() => edit(committed)}>筛选</VButton>
      <RetailFilters
        open={draft !== null}
        draft={draft ?? committed}
        categories={categories}
        sorts={sorts}
        priceLimit={defaults.maxPrice}
        canApply={draft !== null && differs(draft, committed)}
        canReset={draft !== null && differs(draft, defaults)}
        onDraftChange={setDraft}
        onApply={apply}
        onReset={() => edit(defaults)}
        onCancel={() => setDraft(null)}
      />
    </>
  )
}
```

## 完整本地示例与验收入口

原生路由 `/blocks-lab/retail/index`，源码在 `apps/playground-weapp/src/blocks-lab/retail/`。页面明确标为“本地数据”，切换六个示例重新初始化内存状态；不调用真实服务。

| 单元   | 正向流程                                                    | 负向与恢复                                                                         |
| ------ | ----------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| 优惠券 | 请求领取 → 应用接受 → 选择新券                              | 会员/过期/已使用禁用；待处理时撤销资格 → 拒绝；取消不改变券                        |
| 凭证   | 查看明细 → 联系说明；本地售后申请 → 接受                    | 下载默认无授权；拒绝售后保持原订单；授权下载后只呈现未接入适配器的意图，不宣称成功 |
| 评价   | 输入评分/正文 → 应用接受 → 真正加入本地列表；有帮助计数更新 | 空草稿校验失败；拒绝保留输入；待处理/无授权/重复帮助禁用                           |
| 收藏   | 查看本地商品内容、加购物袋、移出成员                        | 缺货、无权限按钮禁用；应用拒绝、库存上限错误；库存展示不造假                       |
| 比较   | 阅读全部字段、查看/移出商品                                 | 第四件触发显式上限，移出恢复；锁定成员不可操作                                     |
| 筛选   | 真实分类、排序、价格、有货条件作用于本地商品                | 取消不提交、reset 只改草稿、无效价格阻止提交、应用拒绝配送分类、无结果状态         |

每个示例都有加载、空数据、错误、禁用、忙碌和长内容控件。原生 E2E 位于 `apps/e2e/tests/weapp-native/retail-tools.e2e.ts`，使用公开 fixture 操作真实按钮、输入框和 Drawer，检查页面结果，不以 `setData`、页面方法或源码文本断言代替用户流程。

运行前需生成 Registry、登记原生路由并重新构建；用例已编写不表示已通过。`weapp-headless` 支持原生运行时自动化，但不能证明微信 IDE 或真机表现。`weapp-devtools` 还需开发者工具、合法 AppID、CLI/自动化权限和新构建产物。生产应用需接入业务 API、认证/资格/库存再校验、支付/退款、客服及凭证下载，并配置所需域名与宿主权限。

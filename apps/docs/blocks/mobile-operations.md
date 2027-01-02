# 移动运营工作台

可编辑的移动工作台，适用于 CRM、AI Ops、Dev Ops、Agents、Analytics 和 Files。H5 使用 Vue，微信小程序可选 Wevu 或 [React](#mobile-operations-react)。应用提供记录、字段、文案和权限，并处理业务决策；Block 不按领域标题选择业务 API。

## 安装与职责

```bash
pnpm dlx @varo-ui/cli add --target h5 blocks/mobile-operations
pnpm dlx @varo-ui/cli add --target weapp blocks/mobile-operations
```

以上两条命令分别用于稳定的 `h5` 和 `weapp`，按目标选一条。实验性 `weapp-react` 请用[下方命令](#mobile-operations-react)。CLI 一并安装 `VButton`、`VInput` 和所需的工具与样式源码；请另行安装 CLI 列出的 npm 依赖。

从安装目录 `src/components/blocks/` 导入，不直接引用仓库 Registry：

- H5 和 Wevu：`mobile-operations.vue` 组合 `mobile-operations-detail.vue`。Wevu 通过 `weapp.styles` 全局加载样式，不在组件局部 WXSS 中导入全局 CSS。
- React：`mobile-operations.tsx` 具名导出 `MobileOperations`，已包含详情。
- 三个目标共用 `mobile-operations-actions.ts` 中的类型、常量与纯校验函数，各自渲染。

## 完全受控的分页契约

| 属性                                          | 含义                                                             |
| --------------------------------------------- | ---------------------------------------------------------------- |
| `items: OperationRecord[]`                    | 应用提供的当前页，不是完整数据库                                 |
| `page: number`                                | 从 1 开始的页码；空数据也使用 1                                  |
| `total: number`                               | 当前筛选后的非负整数总数                                         |
| `pageSize?: number`                           | 默认 **20**，最小 1，最大 **50**，必须为整数                     |
| `filters: OperationFilters`                   | 受控 `{ search, status, category }`，均为字符串                  |
| `statuses`, `categories`: `OperationChoice[]` | 注入 `{ id, label, disabled? }`；需要“全部”时显式提供空字符串 ID |
| `selectedId: string`                          | 当前页选中记录；`''` 表示关闭详情                                |
| `title?: string`                              | 标题，默认 `Operations`                                          |
| `loading`, `busy`, `disabled`                 | 默认 false；保留已有内容，同时禁止变更与分页                     |
| `error?: string`                              | 应用加载错误；保留列表/详情，清除错误前不允许业务操作            |

应用负责搜索、筛选、分页及事件处理，Block 不查询、筛选或裁剪 `items`。当前页可少于 `pageSize` 条，但不能超过页大小或声明总数的剩余条数。页码越界、大小/总数无效、记录 ID 为空或重复、revision 无效、字段/操作 ID 为空或重复时，会显示配置错误并停止渲染可操作列表。分页不提供虚拟滚动。

接受筛选时，同时提供新筛选、第 1 页数据和总数。示例在领域、筛选或分页变化时关闭详情；应用可采用其他策略，但 `selectedId` 必须属于当前页。记录消失或失去 `canView` 后显示不可用提示，仍可关闭，不自动改选其他记录。

Wevu 的宿主 property metadata 将必需集合初始化为空数组，并为 `filters` 提供字段完整的空对象，避免父绑定前访问 null。应用仍需解析外部数据并传入完整、类型正确的属性。

## 记录与操作类型

```ts
interface OperationRecord {
  id: string
  revision: number
  title: string
  summary: string
  detail: string
  status: string
  statusLabel: string
  category: string
  fields: { id: string, label: string, value: string }[]
  actions: OperationAction[]
  canView: boolean
  disabled?: boolean
  busy?: boolean
  error?: string
}
interface OperationAction {
  id: string
  kind: 'approve' | 'reject' | 'mutate' | 'remove' | 'open' | 'download'
  label: string
  allowed: boolean
  disabled?: boolean
  completed?: boolean
  reason?: string
}
```

ID 必须稳定。记录内容或授权变化时，递增非负整数 `revision`。字段值是应用提供的显示文本，单位与来源也由应用说明。未提供的指标不会显示为 0。长标题、摘要、字段与详情自然换行，不依赖 hover 获取完整内容。

只有 `canView === true` 才能查看详情，只有 `allowed === true` 才能请求对应操作。缺失授权不代表允许；没有操作时传 `actions: []`。不要把无权读取的数据下发给客户端。`completed` 阻止重复操作；禁用时仍可用 `reason` 说明原因。

选择和操作都根据**当前页**重查记录 ID 和 `revision`。记录缺失、禁用、忙碌、失去查看权或版本过期时，旧请求无效。操作还必须属于当前选中的记录，匹配操作 ID 和种类，并且未禁用、未完成。UI 许可不替代业务鉴权，Block 不提前报告成功。

## 单一类型化事件

H5 和 Wevu 的 `@intent`、React 的 `onIntent` 都接收**一个对象**：

```ts
type OperationsIntent
  = | { type: 'filter', filters: OperationFilters }
    | { type: 'page', page: number }
    | { type: 'select', id: string, revision: number }
    | { type: 'close' }
    | {
      type: 'action'
      id: string
      revision: number
      actionId: string
      kind: OperationAction['kind']
    }
```

相同筛选、当前页、当前选择、不可用选项和页码越界不会触发变更。工作台的 `loading`、`busy`、`disabled` 或非空 `error` 会锁定筛选、分页、选择和操作。即使被锁定、配置有误或所选记录已失效，仍可请求 `close`；应用将 `selectedId` 设为 `''`。记录级 `busy` 只锁定该记录。记录级 `error` 可说明业务拒绝原因，不阻止仍获许可的修正操作；不可恢复时应收回相应许可。

应用可用 `operationsIntentAllowed(props, intent)` 校验当前 `MobileOperationsProps` 下的请求，也可单独复用 `canViewOperation`、`canRequestOperation`、`operationFilterChanged` 和 `operationsPageError`。`canViewOperation` 返回布尔值；记录不存在、未授权或暂时锁定时都返回 `false`，不能据此判断记录是否存在。

收到请求后重读权威记录，检查授权和业务规则。异步处理期间设置 `busy`，在 `await` 后、提交前再次检查版本和授权。服务端必须独立鉴权。

H5 和 Wevu 的绑定方式：

```vue
<MobileOperations
  :items="currentPage" :total="filteredTotal" :page="page" :page-size="20"
  :filters="filters" :statuses="statusChoices" :categories="categoryChoices"
  :selected-id="selectedId" :loading="loading" :busy="pending" :error="loadError"
  @intent="handleIntent"
/>
```

应用维护全部绑定：`handleIntent` 接受或拒绝筛选和分页、设置详情、确认并执行操作，再用 revision 递增的记录替换旧数据。应用负责业务服务、存储、密钥、认证、授权、网络取消及导航。

### Files 只发送宿主意图

`open` / `download` 只携带记录、操作标识及 revision，不提供 URL 字段、浏览器链接、自动下载、文件选择器或权限弹窗。应用宿主适配器解析获准文件句柄或 URL，报告实际处理中、成功或失败状态；未配置时说明缺少适配器，不能显示下载成功。

## 微信小程序 React {#mobile-operations-react}

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/mobile-operations utils/react-page
```

按[工作台接入说明](/guide/installation#weapp-react-operations)启用动态渲染、安装依赖并加载全局样式。`MobileOperations` 只提供可编辑源码，不从 `@varo-ui/react` 导入。内置宿主支持这里用到的 `VInput` 和 `VButton`；直接放在页面根部时，默认[模板深度 4](/guide/installation#weapp-react-depth)（含原始文本 `#text`）即可，无需宿主插件。

组件接受 `MobileOperationsProps & { onIntent?: (intent: OperationsIntent) => void }`。不处理请求就不会改变受控值。以下页面用 `useReducer` 在最新状态上检查请求，自己筛选和分页，只把当前页交给工作台。保存为 `src/pages/mobile-operations/view.tsx`：

```tsx
import type { MobileOperationsProps, OperationRecord, OperationsIntent } from '../../components/blocks/mobile-operations-actions'
import { useReducer } from 'react'
import { MobileOperations } from '../../components/blocks/mobile-operations'
import { operationsIntentAllowed } from '../../components/blocks/mobile-operations-actions'

const pageSize = 2
const statuses = [
  { id: '', label: '全部状态' },
  { id: 'pending', label: '待审核' },
  { id: 'approved', label: '已批准' },
  { id: 'rejected', label: '已拒绝' },
]
const categories = [{ id: '', label: '全部类别' }, { id: 'gear', label: '装备' }, { id: 'food', label: '食品' }]
const initial = {
  filters: { search: '', status: '', category: '' },
  page: 1,
  selectedId: '',
  records: [
    { id: 'R-01', title: '帆布包', category: 'gear' },
    { id: 'R-02', title: '坚果包', category: 'food' },
    { id: 'R-03', title: '晴雨伞', category: 'gear' },
  ].map<OperationRecord>(item => ({
    ...item,
    revision: 0,
    canView: true,
    status: 'pending',
    statusLabel: '待审核',
    summary: item.id,
    detail: `申请补货：${item.title}`,
    fields: [],
    actions: [
      { id: 'yes', kind: 'approve', label: '批准', allowed: true },
      { id: 'no', kind: 'reject', label: '拒绝', allowed: true },
    ],
  })),
}

function pageProps({ records, filters, page, selectedId }: typeof initial): MobileOperationsProps {
  const { status, category, search } = filters
  const rows = records.filter(row => (!status || row.status === status)
    && (!category || row.category === category)
    && (row.title.includes(search) || row.summary.includes(search)))
  const start = (page - 1) * pageSize
  return {
    filters,
    statuses,
    categories,
    page,
    pageSize,
    selectedId,
    items: rows.slice(start, start + pageSize),
    total: rows.length,
  }
}

function decide(state: typeof initial, intent: OperationsIntent) {
  if (!operationsIntentAllowed(pageProps(state), intent)) { return state }
  switch (intent.type) {
    case 'filter': return { ...state, filters: intent.filters, page: 1, selectedId: '' }
    case 'page': return { ...state, page: intent.page, selectedId: '' }
    case 'select': return { ...state, selectedId: intent.id }
    case 'close': return { ...state, selectedId: '' }
  }
  if (intent.kind !== 'approve' && intent.kind !== 'reject') { return state }
  const approved = intent.kind === 'approve'
  const records = state.records.map(row => row.id !== intent.id
    ? row
    : {
        ...row,
        revision: row.revision + 1,
        status: approved ? 'approved' : 'rejected',
        statusLabel: approved ? '已批准' : '已拒绝',
        actions: row.actions.map(action => ({ ...action, allowed: false, completed: action.id === intent.actionId })),
      })
  return state.filters.status ? { ...state, records, page: 1, selectedId: '' } : { ...state, records }
}

export function MobileOperationsDemo() {
  const [state, dispatch] = useReducer(decide, initial)
  return <MobileOperations {...pageProps(state)} onIntent={dispatch} />
}
```

按[页面入口](/guide/installation#weapp-react-page)在 `src/pages/mobile-operations/index.ts` 注册。同目录保留 `index.json`（可为 `{}`），在应用的 `pages` 中加入 `pages/mobile-operations/index`。

```ts
import { createReactPage } from '../../lib/varo-react-page'
import { MobileOperationsDemo } from './view'

Page(createReactPage(MobileOperationsDemo))
```

翻到第 2 页，查看「晴雨伞」，关闭再打开，点「批准」。列表与详情都变为「已批准」，版本从 0 增至 1，不能再批准或拒绝。选择「已批准」「装备」，搜索 `R-03`，第 1 页只剩这一条。若在「待审核」下做决定，记录会移出结果，页面回到第 1 页并关闭详情。示例只更新内存；另一种用法见[发货工作台](/guide/installation#weapp-react-operations)。

## H5 与 Wevu 的六个本地场景

集成入口：H5 `/?demo=operations`；Wevu `/blocks-lab/operations/index`。示例持有 18 条内存记录，使用每页 2 条展示边界，重载后重置，不连接生产服务。

| 领域      | 特有字段与真实本地任务                                                                       | 应用拒绝与修正                                                                            |
| --------- | -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| CRM       | 客户负责人、联系许可、标明为样例的报价；把负责人修改为 Avery，批准/拒绝商机                  | 缺失联系许可时拒绝批准；由应用控制记录本地许可后再审                                      |
| AI Ops    | 每条记录持有本地 actual/expected 样例；逐条字符串比较得出 3 条样例中 2 条命中，批准/拒绝评估 | 缺少 expected 标签时拒绝审核与评估；修正操作实际写入这些本地样例的标签                    |
| Dev Ops   | 样例 commit、回滚检查表、环境；暂存本地发布计划并批准/拒绝                                   | 未审查回滚清单时拒绝任务与审核；应用将清单标记已审。没有部署或 CI 执行声明                |
| Agents    | Prompt 版本、工具范围、调度配置；启用本地调度并批准/拒绝配置                                 | 通配符工具范围触发应用拒绝；修正为只读本地范围。不实际运行 Agent                          |
| Analytics | 内存订单数组、条数、求和；追加金额 25，使第一份报告从 3 条/60 变为 4 条/85                   | 少于 3 条时拒绝快照；可实际追加足够数据或使用明确修正入口。样例上限 12 条；审核后冻结变更 |
| Files     | MIME、分类、存储来源；批准/拒绝分类，应用展示真正保存在内存中的文本                          | 未分类时拒绝批准；下载入口明确报告没有宿主适配器并保留文本，绝不声称访问了设备文件        |

每个领域都有归档只读记录、无许可操作、状态/类别/关键词筛选和会被应用拒绝的审核。已经记录的审核结果禁止重复批准/拒绝，也冻结本地变更任务。Files 的文本预览始终属于应用/宿主。删除需要二次确认，提交时再次检查当前 revision 和操作许可；实际删除后修正总数、分页与选择。打开删除确认后撤销授权，可观察旧确认被拒绝且记录不丢失。

状态开关只传入加载、待决、禁用、错误和非法页大小，不代表网络结果。适用时保留记录，仍可关闭或取消；筛选无结果时显示空态。Analytics 数值来自本地数组，AI 命中数来自字符串比较，均非服务或模型遥测。

## 验证入口与目标差异

以上 H5 与 Wevu 场景的配套用例：

- `apps/e2e/tests/h5/operations.e2e.ts`
- `apps/e2e/tests/weapp-native/operations.e2e.ts`

六个领域分别覆盖第一页/末页、归档/禁止/无效重复操作、领域专属任务的可见结果、批准、三种筛选、空结果、应用拒绝、修正与审核员拒绝。额外场景覆盖授权撤销、旧删除确认、真实删除、加载/忙碌/禁用/错误时关闭和非法大小拒绝。H5 在 375px 捕获各领域审核后的截图；原生另有仅 DevTools 执行的 CRM 详情截图用例。测试操作真实控件、断言实际列表与详情变化，不用 page 方法、`setData` 或事件计数替代结果。

用例已编写不表示验收通过。集成方需生成安装源码、注册路由、运行套件并审阅截图。原生 headless 不能证明真机表现；DevTools 需要受支持的运行时和获授权的本地 AppID/工程配置。真实文件操作需宿主适配器及权限；生产 CRM、评估、部署、Agent、分析和持久化服务需另行接入。

工作台以移动端单列布局显示列表、详情和审核操作。不保证适用于桌面控制台、无限数据、虚拟滚动、多栏编辑、任意图表、后台 Agent、部署执行或通用跨宿主文件操作。

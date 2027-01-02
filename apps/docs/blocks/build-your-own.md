# 构建你自己的 Block

用 Base Kit 组件组合业务区块（block），可在本地维护、通过 CLI 安装或贡献给 Varo。下面是 **H5 Vue 筛选示例**，不含真实 API、凭证、私有 URL 或内部需求编号。

微信小程序需要单独实现：`weapp` 使用 Wevu SFC、原生节点和组件 JSON；`weapp-react` 使用 TSX 函数组件和 Hooks，见[商品列表与宿主插件配置](/components/product-card#product-list)。只改 manifest 的 target 不会转换源码。

## 当前可安装 Blocks

<MiniProgramBlocksGallery locale="zh" />

## 微信小程序 React：登录表单 {#login-form-react}

`LoginForm` 是用函数组件和 Hooks 组合的可编辑源码，不由 `@varo-ui/react` 导出。下面的页面只演练本地提交事件，不验证密码、不请求服务、不记录或持久化输入。只用虚构号码 `00000000000` 和示例文字 `demo`，不要输入真实信息。

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/login-form utils/react-page
```

按[登录表单接入说明](/guide/installation#weapp-react-login)启用动态渲染并加载样式。原生密码掩码和键盘确认需要在构建配置中从 `./src/lib/varo-react-weapp-vite.ts` 导入并注册一次 `varoReactHosts()`。示例用 Fragment 并列显示表单和提示，页面根部使用默认深度 4 即可（含原始文本 `#text`）。

将以下内容保存为 `src/pages/login/view.tsx`：

```tsx
import { Text } from '@weapp-vite/react'
import { useState } from 'react'
import { LoginForm } from '../../components/blocks/login-form'

const demoPhone = '00000000000'

export function LoginDemo() {
  const [status, setStatus] = useState<'idle' | 'retry' | 'help' | 'on' | 'off'>('idle')

  return (
    <>
      <LoginForm
        title="登录演练"
        description="只用预填的虚构号码和示例文字 demo，不要输入真实信息。"
        initialPhone={demoPhone}
        initialRemember={false}
        submitText="提交演练"
        error={status === 'retry' ? '请将号码改回 11 个 0，重新输入 demo 后重试。' : ''}
        onSubmit={({ phone, remember }) => {
          if (phone !== demoPhone) {
            setStatus('retry')
            return
          }
          setStatus(remember ? 'on' : 'off')
        }}
        onForgotPassword={() => setStatus('help')}
      />
      {status === 'help' && <Text>无需找回密码，重新输入 demo 即可。</Text>}
      {status === 'on' && <Text>演练完成：记住我已开启。</Text>}
      {status === 'off' && <Text>演练完成：记住我已关闭。</Text>}
    </>
  )
}
```

在 `src/pages/login/index.ts` 注册[页面入口](/guide/installation#weapp-react-page)。保留同目录的 `index.json`（可为 `{}`），并将 `pages/login/index` 加入应用的 `pages` 列表。

```ts
import { createReactPage } from '../../lib/varo-react-page'
import { LoginDemo } from './view'

Page(createReactPage(LoginDemo))
```

`src/components/blocks/login-form.tsx` 具名导出 `LoginForm` 以及类型 `LoginFormProps`、`LoginCredentials`。所有 props 均可选：

- `initialPhone` 默认 `''`，`initialRemember` 默认 `true`，可显式传 `false`。两者只在挂载时读取。切换身份时换一个 React `key` 重新挂载；普通重渲染不会重置草稿。
- 表单控制两个 [VInput](/components/input#weapp-react) 和「记住我」`VSwitch`。号码是文本，只有提交值会去掉首尾空白。`type="password"` 只遮挡显示，密码保留全部空格。未传 `onSubmit`、号码去掉首尾空白后为空或密码为空字符串时不能提交。
- 点提交 `VButton` 或在当前密码框按键盘确认，`onSubmit` 每次收到新的 `LoginCredentials`：`{ phone: string, password: string, remember: boolean }`。只有提供 `onForgotPassword` 才显示「忘记密码？」按钮，回调不带参数。提交和找回都会清空密码并丢弃旧密码框排队中的输入，保留号码和开关。内部 `tap`、`input`、`change` 不向外冒泡。
- `disabled` 或 `loading` 锁定编辑、开关、提交和找回操作。页面控制 `loading` 和 `error`；失败时显示不含输入值的提示，解除锁定后重新输入示例文字再提交。`title`、`description`、`submitText`（默认「登录」）和 `className` 用于定制文案和外观。

## 1. 先分清分层

| 层                      | 负责                                       | 不负责                                |
| ----------------------- | ------------------------------------------ | ------------------------------------- |
| **Headless / H5 Parts** | 平台中立状态与事件；H5 Parts 负责 DOM 交互 | 视觉 token、业务文案、原生 Vue 渲染器 |
| **Base Kit / UI**       | 可复制的低层组件源码与默认样式             | 远程数据、权限、领域模型              |
| **业务 wrapper**        | 接口、权限、字段映射、产品文案             | 通用交互状态机                        |
| **Blocks**              | 可复用页面切片与本地组合                   | 私有后端细节、一次性页面胶水          |

让 block 可复制到其他项目，把特定业务 API 留在业务 wrapper 中。

## 2. 定义 block 契约

编码前定义输入与事件：

```ts
// 示例：本地筛选 block 的契约
export interface StatusOption {
  label: string
  value: string
  disabled?: boolean
}

export interface FilterBarProps {
  /** 可选状态列表，由业务层注入 */
  options: StatusOption[]
  /** 受控选中值 */
  modelValue?: string[]
  /** 是否禁用 */
  disabled?: boolean
}

export interface FilterBarEmits {
  (e: 'update:modelValue', value: string[]): void
  (e: 'change', value: string[]): void
}
```

契约里要写明：

- 输入：options、默认值、disabled
- 输出：`update:modelValue` / `change`
- 本地状态：仅供 UI 使用的临时状态
- 依赖：Base Kit 组件名，如 `select`
- 排除：远程字典、鉴权、埋点 SDK、私有域名

## 3. 选择 Base Kit 依赖

从业务项目的组件目录导入：

```text
src/components/ui/*
```

不要直接导入 registry 源码。远程数据和产品策略由业务 wrapper 处理。

安装底座组件：

```bash
pnpm dlx @varo-ui/cli add --target h5 components/select
```

## 4. 创建本地 block

建议路径：

```text
src/components/blocks/status-filter.vue
```

最小实现示例：

```vue
<script setup lang="ts">
import { computed } from 'vue'
import { VSelect } from '../ui/select'

export interface StatusOption {
  label: string
  value: string
  disabled?: boolean
}

const props = withDefaults(
  defineProps<{
    options: StatusOption[]
    modelValue?: string[]
    disabled?: boolean
    placeholder?: string
  }>(),
  {
    modelValue: () => [],
    disabled: false,
    placeholder: '选择状态'
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: string[]]
  'change': [value: string[]]
}>()

const value = computed({
  get: () => props.modelValue,
  set: (next) => {
    const normalized = next ?? []
    emit('update:modelValue', normalized)
    emit('change', normalized)
  }
})
</script>

<template>
  <section class="status-filter">
    <header class="status-filter__head">
      <strong>状态筛选</strong>
      <span>{{ value.length }} 项</span>
    </header>
    <VSelect
      v-model:value="value"
      multiple
      :disabled="disabled"
      :options="options"
      :placeholder="placeholder"
    />
  </section>
</template>
```

要求：

- props / emits 类型完整
- 布局小而可读
- 不写死业务接口

## 5. 测试 block

至少覆盖：

- 初始渲染
- 用户选择后的 emit 值
- disabled 行为
- 依赖边界（不请求网络、不读私有环境变量）

```ts
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import StatusFilter from '../status-filter.vue'

describe('StatusFilter', () => {
  it('emits selected statuses', async () => {
    const wrapper = mount(StatusFilter, {
      props: {
        options: [
          { label: '待支付', value: 'pending' },
          { label: '已完成', value: 'done' }
        ],
        modelValue: []
      }
    })

    await wrapper.setProps({ modelValue: ['pending'] })
    expect(wrapper.props('modelValue')).toEqual(['pending'])
  })
})
```

## 6. 本地使用与维护

```vue
<script setup lang="ts">
import { ref } from 'vue'
import StatusFilter from '@/components/blocks/status-filter.vue'

const statuses = ref<string[]>([])
const options = [
  { label: '待支付', value: 'pending' },
  { label: '已完成', value: 'done' }
]
</script>

<template>
  <StatusFilter v-model="statuses" :options="options" />
</template>
```

复制后的源码由业务团队维护，可修改布局、token 和交互，无需贡献回 Varo。

## 7. 准备 registry 元数据

若要让别人通过 CLI 安装，新增：

```text
registry/blocks/status-filter/registry.json
registry/blocks/status-filter/status-filter.vue
```

`registry.json` 示例：

```json
{
  "name": "status-filter",
  "type": "block",
  "title": "Status Filter",
  "description": "A local filter bar for selecting multiple anonymized statuses with VSelect.",
  "targets": ["h5"],
  "dependencies": ["vue"],
  "registryDependencies": ["components/select"],
  "files": [
    {
      "target": "h5",
      "from": "registry/blocks/status-filter/status-filter.vue",
      "to": "src/components/blocks/status-filter.vue"
    }
  ],
  "docs": "/blocks/status-filter"
}
```

字段要点：

- `type`：`block`
- `targets` / `files.target`：renderer 为 `h5` 或 `weapp`；本例只提供 H5 源码
- `registryDependencies`：递归安装的底座组件
- `files`：from/to 映射
- `docs`：文档路由
- `platforms`：新增 profile 的显式准入列表；条目及每个传递依赖都必须准入，缺失时在写入前拒绝，不回退到 `weapp`

`h5` 和 `weapp` 是稳定 profile，`weapp-react` 等其余 profile 为实验性，详见[支持边界](/guide/installation#安装-profile-与支持边界)。只有具备目标实现和验证证据后才能添加准入。`weapp-react` 要在 `platforms` 中声明，并通过 `variants.react` 单独提供源码和依赖，不继承 Wevu 实现。

Wevu SFC 需按 [Wevu Registry](/guide/shadcn-mode) 全局加载全部已安装 `src/styles/*.css`，基础文件在前，不能局部导入。

## 8. 补充双语文档

每个公开 block 至少说明：

- 用途
- 依赖
- target
- 安装后的文件落点
- 可定制边界 / 不可放入的业务逻辑

现有示例：

- [Profile Edit](/blocks/profile-edit)
- [Order Filter](/blocks/order-filter)

## 9. 校验安装

建议清单：

```bash
# 类型与测试
pnpm typecheck
pnpm test

# 打包 CLI 后在临时目录验证安装
pnpm --filter @varo-ui/cli build
pnpm dlx @varo-ui/cli add --registry ./registry --target h5 blocks/status-filter
```

确认：

- 依赖组件会递归安装
- 目标文件已存在时默认不覆盖（no-clobber）
- 需要覆盖时使用显式 force 流程
- 安装结果不带私有域名、token、内部任务号

### 独立发布第三方 Registry

将 `registry/` 及其全部传递依赖的 manifest 和源码部署到静态站点，即可在业务项目中安装，无需先贡献给 Varo：

```bash
pnpm dlx @varo-ui/cli add --registry https://ui.example.com/registry/ --target h5 blocks/status-filter
```

CLI 从该地址下的 `blocks/status-filter/registry.json` 读取元数据，按 `files.from` 去掉 `registry/` 前缀后的路径下载源码。普通和 target-specific 的 `registryDependencies` 都在同一个 Registry 内解析；缺失依赖会报错，不会回退到官方 Registry。也可以用 `--registry ./registry` 验证本地目录。

只安装信任的源码。远端地址只支持 HTTP(S)，不能携带凭证、查询参数或 fragment，不跟随重定向；单个响应上限为 10 MiB、30 秒。安装保留 `src/` 路径限制、符号链接检查、文件冲突检查和失败回滚，不自动安装 npm 依赖。

### 直接使用标准 shadcn-vue 清单

也支持标准 `registry.json` 目录（`name`、`homepage`、`items`）和独立 `registry-item.json`，无需改写成 Varo 的 `from/to/targets`：

```bash
pnpm dlx @varo-ui/cli add --registry ./registry.json hello-world
pnpm dlx @varo-ui/cli add --registry ./hello-world.json hello-world
pnpm dlx @varo-ui/cli add --registry https://ui.example.com/r/registry.json hello-world
pnpm dlx @varo-ui/cli export --registry ./registry.json hello-world > hello-world.json
```

`files.path` 相对清单目录读取；已包含 `content` 的发布条目无需源文件。组件、UI、hook、lib 默认分别进入 `src/components`、`src/components/ui`、`src/composables`、`src/lib`，保留组件子目录；显式 `target` 优先，但必须留在 `src/`。也会读取消费项目的 `components.json` 和 TypeScript/JSONC 别名配置，并用 AST 重写随文件移动而变化的 JS/TS/Vue script 导入。

标准清单默认 H5；非 H5 条目需用 `meta.varo.target` 声明精确安装 profile（例如 `"weapp"` 或已准入的 `"alipay"`），不能把 renderer 当成其他 profile 的通用授权。完整依赖闭包必须与请求 profile 匹配。目录内依赖按名称解析，独立条目可读取同目录的 `<name>.json`，跨 Registry 依赖使用明确的 HTTP(S) 条目 URL。支持 `registry:block/component/ui/hook/composable/lib/page/file/theme/style` 的文件语义；`page/file` 文件必须提供明确目标。不支持 `registry:base/font`、框架转换或 npm 自动安装；`css`、`cssVars`、`tailwind`、`envVars` 与样式继承 `extends` 会明确报错，不会静默忽略，也不会自动回退到公共 Registry。

### 供 shadcn-vue 生态安装

导出一个条目时会内联当前 target 的全部传递依赖和源码，生成符合 [shadcn-vue Registry 协议](https://www.shadcn-vue.com/docs/registry/registry-item-json) 的 JSON：

```bash
mkdir -p public/r
pnpm dlx @varo-ui/cli export --registry ./registry --target h5 blocks/status-filter > public/r/status-filter.json
# 部署 public/ 后，在已配置 components.json 和 TypeScript 路径别名的消费项目执行：
pnpm dlx shadcn-vue@latest add https://ui.example.com/r/status-filter.json
```

输出采用 `registry:file`、内联 `content` 和显式 `~/src/...` 安装路径，可由 shadcn-vue 以及委托它安装的生态工具消费；已用 shadcn-vue 2.8.2 验证。Varo 的 `add --registry` 也可以直接读取导出的单项 JSON。

导出要求文件内容为有效 UTF-8；非 UTF-8 字节会明确报错，不会被替换字符静默损坏。`add` 仍按原始字节复制二进制资源。安装与导出都会拒绝“同一路径既是文件又是其他文件的父目录”的冲突，包括仅大小写不同的路径冲突。

每个精确 profile 必须分别导出。`meta.varo.target` 保留所选 profile，文件按该 profile 的源码映射选择；第三方安装器不会替你检查运行时或转换框架。消费工程仍需另行安装匹配依赖并接入完整样式。CLI API 调用方须使用 `await resolveRegistryItems(...)`，本地与远端解析均返回 Promise。原生编译成功只证明编译/产物，不证明真机或 Donut 宿主能力。

## 10. 贡献回 Varo

可选择将 block 贡献给 Varo；独立发布不需要此步骤。

提交前过一遍隐私与可移植清单：

- [ ] 无真实 API / 凭证 / 私有 URL
- [ ] 无内部需求号、工单号、客户名
- [ ] 依赖写在 `registryDependencies`，拼写正确
- [ ] 中英文档齐全
- [ ] 单测覆盖主路径
- [ ] packed CLI 安装通过

贡献物通常包括：源码、`registry.json`、测试、双语文档。

## 故障排查

| 现象             | 处理                                                            |
| ---------------- | --------------------------------------------------------------- |
| 依赖没装上       | 检查 `registryDependencies` 拼写，如 `components/select`        |
| 目标文件冲突     | 确认 `to` 路径；默认 no-clobber，覆盖需显式 force               |
| block 难复用     | 把远程数据/权限/埋点移到业务 wrapper                            |
| 小程序不可用     | 按 profile 提供 Wevu SFC 或 React TSX，检查准入、依赖和全局样式 |
| 单测过但安装失败 | 用 packed CLI + 临时 fixture 复现，检查 files 映射              |

## 安装现有 block

```bash
pnpm dlx @varo-ui/cli add --target weapp blocks/profile-edit
pnpm dlx @varo-ui/cli add --target weapp blocks/order-filter
```

安装后：

```text
src/components/ui/*        # 底座组件源码
src/components/blocks/*    # block 源码
src/components/biz/*       # 建议放置业务二次封装
```

## 相关文档

- [shadcn 模式](/guide/shadcn-mode)
- [安装指南](/guide/installation)
- [Primitives 总览](/primitives/)
- [组件文档](/components/button)

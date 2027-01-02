# Profile Edit Block

`Profile Edit` 包含姓名、手机号、城市搜索、个人简介、加载、取消与提交状态。H5 和 Wevu 使用下方 SFC；微信小程序 React 可组合[资料卡片](#profile-card-react)和[编辑表单](#profile-edit-react)。

## Registry

- Targets: `h5`、`weapp`
- Dependencies: `components/button`、`components/input`、`components/select`、`utils/cn`
- File: `src/components/blocks/profile-edit.vue`

```bash
pnpm dlx @varo-ui/cli add --target weapp blocks/profile-edit
pnpm dlx @varo-ui/cli add --target h5 blocks/profile-edit
```

## 边界

Block 组合本地表单并发出类型化事件。应用通过 `initialProfile` 和 `cities` 传入数据，处理 `submit` / `cancel`，并负责用户接口、鉴权、远程城市字典及保存策略。

## 微信小程序 React

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/profile-card blocks/profile-edit utils/react-page
```

按[资料页接入说明](/guide/installation#weapp-react-profile)启用动态渲染、安装依赖并加载全局样式。两个 Block 都是可编辑源码，不从 `@varo-ui/react` 导入。示例在页面根部切换卡片和表单，默认[模板深度 4](/guide/installation#weapp-react-depth) 即可（含原始文本 `#text`）。

### 资料卡片 {#profile-card-react}

从 `src/components/blocks/profile-card.tsx` 具名导入 `ProfileCard`、`ProfileCardProps`、`ProfileCardUser` 和 `ProfileStat`。单独使用卡片只需内置宿主。

- `user` 必传 `name`，可选 `avatar`、`fallback`、`subtitle`、`status` 和 `statusTone`（`default`、`primary`、`success`、`warning`、`danger`）。只传允许公开的字段，不要直接展开编辑草稿。切换用户时用用户 ID 作为 React `key`，即使两人的展示内容相同也能隔离点击。
- `stats` 接受只读的 `ProfileStat[]`，每项包含 `label` 和字符串或数字 `value`。`onSelectStat({ index, stat })` 接收位置和对应项。
- 用 `editable` 和 `onEdit()` 提供编辑入口，`disabled` 锁定卡片操作。`className` 定制外观，`children` 可追加内容；嵌套时要计入额外宿主深度。

### 编辑表单 {#profile-edit-react}

从 `src/components/blocks/profile-edit.tsx` 具名导入 `ProfileEdit`、`ProfileEditProps`、`ProfileDraft` 和 `ProfileCityOption`。输入长度限制 `maxLength` 与多行简介 `textarea` 需要[宿主插件](/guide/installation#weapp-react-hosts) `varoReactHosts()`。

- `initialProfile` 接受 `Partial<ProfileDraft>`，只在挂载时初始化本地草稿。切换用户时用新的 `key` 重新挂载。`title` 和 `className` 定制标题和外观。
- `name`、`phone`、`bio` 都是字符串。姓名最多 16 字，手机号只保留最多 11 位数字，简介最多 120 字。姓名和简介去掉首尾空白。姓名、手机号不能为空；不要求正好 11 位，也不验证号码真实性。
- `cities` 是只读的 `ProfileCityOption[]`，每项有 `label`、字符串或数字 `value` 和可选 `disabled`。`city` 可搜索、可清空，`0` 是有效值。原选项已移除或禁用时，须重选或清空才能提交。
- 只有有效且有改动的草稿才能触发 `onSubmit(draft)`。`onCancel()` 通知应用取消。`loading` 或 `disabled` 锁定整个表单，包括取消。用 `error` 显示保存失败的原因，保留表单供用户修改。

表单和提交回调包含完整手机号。应用负责授权、业务校验、保存和字段披露。示例使用虚构号码，只在页面内存中保存，不读取微信资料。修改姓名和城市后先取消，再编辑并保存。两次都返回卡片；重新进入表单可对比城市选择。

将以下内容保存为 `src/pages/profile/view.tsx`：

```tsx
import type { ProfileDraft } from '../../components/blocks/profile-edit'
import { useState } from 'react'
import { ProfileCard } from '../../components/blocks/profile-card'
import { ProfileEdit } from '../../components/blocks/profile-edit'

const cities = [
  { label: '杭州', value: 0 },
  { label: '苏州', value: 1 },
]
const stats = [{ label: '行程', value: 0 }]

export function ProfileDemo() {
  const [profile, setProfile] = useState<ProfileDraft>({
    name: '小林',
    phone: '00000000000',
    city: 0,
    bio: '',
  })
  const [editing, setEditing] = useState(false)

  if (editing) {
    return (
      <ProfileEdit
        title="编辑资料"
        initialProfile={profile}
        cities={cities}
        onCancel={() => setEditing(false)}
        onSubmit={(draft) => {
          setProfile(draft)
          setEditing(false)
        }}
      />
    )
  }

  return (
    <ProfileCard
      user={{ name: profile.name }}
      stats={stats}
      editable
      onEdit={() => setEditing(true)}
    />
  )
}
```

按[页面入口](/guide/installation#weapp-react-page)在 `src/pages/profile/index.ts` 注册，保留同目录的 `index.json`（可为 `{}`），并将 `pages/profile/index` 加入应用的 `pages` 列表。

```ts
import { createReactPage } from '../../lib/varo-react-page'
import { ProfileDemo } from './view'

Page(createReactPage(ProfileDemo))
```

## 相关文档

- [构建你自己的 Block](/blocks/build-your-own)

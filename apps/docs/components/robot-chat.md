# RobotChat 微信机器人对话

`VRobotChat` 封装 `chatbotwidget` 微信小程序插件，支持 Wevu（`weapp`）和 [React（`weapp-react`）](#weapp-react)，提供初始化状态、事件转发和可编辑输入区。

## 演示

<NativeComponentPreview component="robot-chat" locale="zh" />

预览运行原生 `VRobotChat` 编译产物，在浏览器本地演示会话、输入和回调，不连接微信对话开放平台。回复和连接状态不代表真实服务请求成功；插件、权限和业务 AppID 需在真实微信宿主中配置与验证。

::: warning 小程序配置
小程序需先开通插件，并在 `app.json` 中使用固定别名 `varoRobot`：

```json
{
  "plugins": {
    "varoRobot": {
      "version": "1.1.15",
      "provider": "wx8c631f7e9f2465e1"
    }
  }
}
```

版本按小程序后台已启用版本调整。插件配置详见 [chatbotwidget 插件文档](https://mp.weixin.qq.com/wxopen/plugindevdoc?appid=wx8c631f7e9f2465e1)。
:::

## 微信小程序 React {#weapp-react}

完成上面的插件授权和 `app.json` 配置后，注册 [varoReactHosts()](/guide/installation#weapp-react-hosts)。输入区是插件要求的微信抽象节点，必须有本地组件入口。二选一：

- Registry：`varo add --target weapp-react robot-chat` 会安装组件、输入区和宿主扩展。页面从 `src/components/ui/robot-chat` 导入，按接入说明加载安装的全局样式。
- npm：加载 `@varo-ui/react/style.css`，将 `node_modules/@varo-ui/react/varo-robot-operate-card` 目录复制到 `src/components/varo-robot-operate-card`。

仅在使用机器人的页面 JSON 中注册两项，不要全局注册：

```json
{
  "usingComponents": {
    "wechat-robot-chat": "plugin://varoRobot/chat",
    "varo-robot-operate-card": "/components/varo-robot-operate-card/index"
  }
}
```

```tsx
import { VRobotChat } from '@varo-ui/react'

export function Help({ robotAppId, close }: { robotAppId: string, close: () => void }) {
  return <VRobotChat options={{ appid: robotAppId.trim() }} onBackHome={close} />
}
```

`options.appid` 是非空机器人应用 ID。使用新对象替换配置；内容相同不会重连。`onReady`、`onError` 分别通知初始化成功和失败，失败时可重试。`onQueryCallback`、`onBackHome` 接收带 `detail` 和 `nativeEvent` 的宿主事件。插件共享单个控制器，同一时间只挂载一个会话；卸载后忽略迟到的初始化结果，不会取消平台请求。可修改 `src/components/varo-robot-operate-card/view.tsx`，保留同目录的微信组件生命周期入口和 JSON。

运行 `WEAPP_ROBOT_CHAT=1 pnpm --filter @varo/playground-react build`，从行程助手页输入自己的机器人应用 ID。默认构建不包含机器人页面或插件声明。

## 在 Wevu playground 中启用

默认不注册插件或机器人路由（包括文档演示页），总览入口禁用；零售页面、Blocks 和地图文档页无需插件权限。

先为自己的小程序开通 `chatbotwidget`，再从仓库根目录启用：

```bash
WEAPP_ROBOT_CHAT=1 pnpm --filter @varo/playground-weapp build
pnpm --filter @varo/playground-weapp open
```

开发使用 `WEAPP_ROBOT_CHAT=1 pnpm --filter @varo/playground-weapp dev`。去掉环境变量并重新构建即可关闭。

`provider` 是插件提供方 AppID，不能换成自己的小程序 AppID 或 `options.appid`（机器人应用 ID）。自己的 AppID 放在忽略的 `project.local.json` 或 `WEAPP_APP_ID`；测试号登录不授予插件权限。

浏览器用 `pnpm --filter @varo/playground-weapp-preview dev` / `build`，产物独立写入 `dist/browser/mp-weixin`，不覆盖 `devtools/build/mp-weixin`。预览配置无 AppID，不能用于开发者工具登录，也不证明插件授权或真机行为。

## Wevu 使用

```vue
<script setup lang="ts">
import type { VaroRobotChatOptions } from '@/components/ui/robot-chat'
import { computed } from 'wevu'
import { VRobotChat } from '@/components/ui/robot-chat'

const props = defineProps<{ robotAppId: string }>()

const options = computed<VaroRobotChatOptions>(() => ({
  appid: props.robotAppId,
  history: true,
  welcome: '你好，请问需要什么帮助？'
}))
</script>

<template>
  <VRobotChat
    :options="options"
    @ready="onReady"
    @error="onError"
    @query-callback="onQuery"
    @back-home="onBackHome"
  />
</template>
```

## 自定义输入区

安装后编辑 `src/components/ui/v-robot-operate-card.vue`。默认提供文字发送和返回操作；`focus`、`inputText`、`inputing`、`height` 由插件注入。

## VRobotChat 自有 API

| Prop          | Type                   | Default            | 说明                              |
| ------------- | ---------------------- | ------------------ | --------------------------------- |
| `options`     | `VaroRobotChatOptions` | 必填               | 传给插件 `init`；`appid` 必须非空 |
| `className`   | `string`               | `''`               | 合并到根节点类名                  |
| `ariaLabel`   | `string`               | `'机器人对话'`     | 会话区域无障碍名称                |
| `loadingText` | `string`               | `'正在连接机器人'` | 初始化提示                        |
| `errorText`   | `string`               | `'机器人连接失败'` | 失败提示                          |
| `retryText`   | `string`               | `'重新连接'`       | 重试按钮文本                      |

## Events

| Event           | 说明                           |
| --------------- | ------------------------------ |
| `ready`         | 插件初始化成功                 |
| `error`         | 插件初始化失败，参数为原始错误 |
| `queryCallback` | 转发插件查询回调               |
| `backHome`      | 转发插件返回首页回调           |

其他初始化参数、消息类型和事件载荷请参考 [chatbotwidget 插件文档](https://mp.weixin.qq.com/wxopen/plugindevdoc?appid=wx8c631f7e9f2465e1)。

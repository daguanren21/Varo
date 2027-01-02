# RobotChat

`VRobotChat` wraps the `chatbotwidget` WeChat Mini Program plugin for Wevu (`weapp`) and [React (`weapp-react`)](#weapp-react). It provides initialization states, event forwarding, and an editable input area.

## Demo

<NativeComponentPreview component="robot-chat" locale="en" />

The browser preview runs compiled native `VRobotChat` code with local conversation, input, and callback interactions. It does not connect to the WeChat dialogue platform, so replies and connection states do not indicate real service success. Configure and verify the plugin, permissions, and your application's AppID in WeChat.

::: warning Mini-program configuration
Enable the plugin for the Mini Program, then declare it under the fixed `varoRobot` alias in `app.json`:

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

Use the plugin version enabled for the Mini Program. See the [chatbotwidget plugin documentation](https://mp.weixin.qq.com/wxopen/plugindevdoc?appid=wx8c631f7e9f2465e1) for configuration details.
:::

## React on WeChat {#weapp-react}

After enabling the plugin and configuring `app.json` above, register [varoReactHosts()](/en/guide/installation#weapp-react-hosts). The plugin requires a local WeChat component for its input generic. Choose one installation method:

- Registry: `varo add --target weapp-react robot-chat` installs the component, input generic, and host extension. Import from `src/components/ui/robot-chat` and load the installed styles globally.
- npm: load `@varo-ui/react/style.css` and copy the directory `node_modules/@varo-ui/react/varo-robot-operate-card` to `src/components/varo-robot-operate-card`.

Register both tags in the chat page JSON only, not globally:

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

`options.appid` must be a nonempty robot application ID. Replace the options object to change configuration; equivalent data does not reconnect. `onReady` and `onError` report initialization success and failure. Failed attempts can be retried. `onQueryCallback` and `onBackHome` receive host events with `detail` and `nativeEvent`. The plugin has one shared controller. Mount one session at a time. Unmounting ignores late initialization results without cancelling platform requests. Edit `src/components/varo-robot-operate-card/view.tsx` while retaining the native lifecycle entry and JSON beside it.

Run `WEAPP_ROBOT_CHAT=1 pnpm --filter @varo/playground-react build` and enter your robot application ID on the trip assistant page. The default build omits the robot page and plugin registration.

## Enable the Wevu playground demo

The plugin and robot routes, including the documentation demo, are off by default, with a disabled overview entry. Retail pages, Blocks, and the map documentation page need no plugin authorization.

Enable `chatbotwidget` for your Mini Program, then opt in from the repository root:

```bash
WEAPP_ROBOT_CHAT=1 pnpm --filter @varo/playground-weapp build
pnpm --filter @varo/playground-weapp open
```

For development, use `WEAPP_ROBOT_CHAT=1 pnpm --filter @varo/playground-weapp dev`. Remove the variable and rebuild to disable it.

`provider` is the plugin provider's AppID, not your Mini Program AppID or `options.appid` (the robot application ID); do not replace it. Keep your AppID in ignored `project.local.json` or `WEAPP_APP_ID`. Test-account sign-in grants no plugin authorization.

Run `pnpm --filter @varo/playground-weapp-preview dev` / `build` for the browser preview. Output goes to `dist/browser/mp-weixin` without overwriting `devtools/build/mp-weixin`. Its configuration has no AppID and cannot sign in to DevTools; the preview verifies neither plugin authorization nor device behavior.

## Wevu usage

```vue
<script setup lang="ts">
import type { VaroRobotChatOptions } from '@/components/ui/robot-chat'
import { computed } from 'wevu'
import { VRobotChat } from '@/components/ui/robot-chat'

const props = defineProps<{ robotAppId: string }>()

const options = computed<VaroRobotChatOptions>(() => ({
  appid: props.robotAppId,
  history: true,
  welcome: 'Hello. How can I help?'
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

## Custom input area

Edit `src/components/ui/v-robot-operate-card.vue` after installation. It provides text submission and return actions; the plugin injects `focus`, `inputText`, `inputing`, and `height`.

## VRobotChat-owned API

| Prop          | Type                   | Default            | Description                                  |
| ------------- | ---------------------- | ------------------ | -------------------------------------------- |
| `options`     | `VaroRobotChatOptions` | required           | Passed to plugin `init`; `appid` must be set |
| `className`   | `string`               | `''`               | Merges with the root class                   |
| `ariaLabel`   | `string`               | `'机器人对话'`     | Accessible name for the conversation region  |
| `loadingText` | `string`               | `'正在连接机器人'` | Initialization status text                   |
| `errorText`   | `string`               | `'机器人连接失败'` | Failure status text                          |
| `retryText`   | `string`               | `'重新连接'`       | Retry button text                            |

## Events

| Event           | Description                              |
| --------------- | ---------------------------------------- |
| `ready`         | Plugin initialization succeeded          |
| `error`         | Plugin initialization failed; raw error  |
| `queryCallback` | Forwards the plugin query callback       |
| `backHome`      | Forwards the plugin return-home callback |

For other initialization options, message types, and event payloads, see the [chatbotwidget plugin documentation](https://mp.weixin.qq.com/wxopen/plugindevdoc?appid=wx8c631f7e9f2465e1).

# Agent Voice Note 语音便签

应用显式开启 `enabled` 后，用户点击「开始录音」才会请求麦克风。每段最长 60 秒。点击「结束录音」或到达上限后，用户可以查看时长和最近的音量波形、编辑附加说明，再决定丢弃还是确认发送。组件不上传、不转写，也不将录音写入持久存储。

## 按需安装

选择目标，安装 CLI 列出的 npm 依赖。无需安装完整的 `agent-ui`。

```bash
pnpm dlx @varo-ui/cli add --target h5 components/agent-voice-note
pnpm dlx @varo-ui/cli add --target weapp components/agent-voice-note
```

将 `src/components/agent-ui` 加入 Tailwind 扫描范围。H5 源码导入组件样式。小程序按 [Wevu Registry](/guide/shadcn-mode) 全局加载 `src/styles/` 下的 `varo.css`、`varo-button.css`、`varo-icon.css`、`varo-input.css` 和 `varo-agent.css`，先加载 `varo.css`。

- **H5**：使用 HTTPS 或 localhost。录音会在上限前自动停止。如果浏览器阻塞导致实际录音超时，组件会丢弃录音并提示重录，不会截短显示时长后继续发送。浏览器须支持 `getUserMedia`、`MediaRecorder` 和 Web Audio，嵌入页面还需允许麦克风权限。音量来自实际的时域采样，编码格式由浏览器决定，可读取 `blob.type`。
- **微信小程序**：应用须按微信要求完成麦克风用途声明和用户隐私授权，允许 `scope.record`。宿主须支持 `wx.getRecorderManager()`、PCM 分帧和录音中断通知。组件以 16 kHz 单声道录音，根据 16 位 PCM 计算音量。录音管理器全局唯一，不要与其他录音流程并行使用。微信回调不带录音 ID，重复的临时路径或与本次录音时间不符的结果不会进入确认界面。请在获授权的真实微信宿主验证权限、中断与录音，浏览器预览不代表设备能力。

## API

| 输入或事件                              | 约定                                                                                                                                                                                                                               |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `enabled?: boolean`                     | 默认 `false`。开启只允许用户开始操作，不代表已经取得系统权限。切回 `false` 会取消当前录音并清空未发送的内容。                                                                                                                      |
| `@send(payload: AgentVoiceNotePayload)` | 仅点击「确认发送」时触发一次，单个对象。H5 为 `{ blob: Blob, duration: number, note: string }`；微信为 `{ tempFilePath: string, duration: number, note: string }`。`duration` 单位为毫秒；`note` 是用户编辑的原文，不填则为 `''`。 |

## 在应用内接收

下例位于 `src/`，仅显示本次录音时长，不保留音频。在小程序中从 `wevu` 导入 `shallowRef`，将 `p` 换为 `text`，并使用页面的 JSON 配置。

```vue
<script setup lang="ts">
import type { AgentVoiceNotePayload } from './components/agent-ui/agent-voice-note.types'
import { shallowRef } from 'vue'
import AgentVoiceNote from './components/agent-ui/AgentVoiceNote.vue'

const enabled = shallowRef(true)
const receipt = shallowRef('')
function receive(payload: AgentVoiceNotePayload) {
  if (!enabled.value) { return }
  receipt.value = `本页已接收 ${payload.duration / 1000} 秒录音`
}
</script>

<template>
  <AgentVoiceNote :enabled="enabled" @send="receive" />
  <p v-if="receipt" role="status">
    {{ receipt }}
  </p>
</template>
```

应用接收时应重新检查当前会话与授权，自己决定如何处理音频。事件不是服务端回执，`tempFilePath` 只是微信管理的临时路径。切换会话时请关闭 `enabled` 或卸载旧组件。

不支持录音的环境会提示「当前环境不支持录音」。拒绝授权、录音失败或中断后不会自动重试。取消、丢弃、页面隐藏或组件卸载都不会发送；尚未结束的系统授权弹窗可能仍在，迟到的授权结果不会成为可发送的录音。微信通常需等上一次录音结束或报错，才能再次录音。若启动时遭系统中断，或请求停止后一直未收到回调，5 秒后可手动重试。

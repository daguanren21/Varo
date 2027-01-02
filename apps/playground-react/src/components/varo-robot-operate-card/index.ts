import type { MiniProgramEventLike, ReactMiniProgramRoot } from '@weapp-vite/react'
import { createReactMiniProgramRoot } from '@weapp-vite/react'
import { createElement } from 'react'
import { VRobotOperateCard } from './view'

// Each plugin generic has its own native component instance and React event tree.
const roots = new WeakMap<object, ReactMiniProgramRoot>()

Component({
  properties: {
    focus: Boolean,
    height: { type: Number, value: 72 },
    inputText: String,
    inputing: Boolean,
  },
  lifetimes: {
    attached() {
      roots.set(this, createReactMiniProgramRoot(this))
      this.renderCard()
    },
    detached() {
      roots.get(this)?.unmount()
      roots.delete(this)
    },
  },
  observers: {
    'focus, height, inputText, inputing': function () { this.renderCard() },
  },
  methods: {
    renderCard() {
      const { focus, height, inputText, inputing } = this.properties
      roots.get(this)?.render(createElement(VRobotOperateCard, { focus, height, inputText, inputing }))
    },
    __weapp_vite_react_event(event: MiniProgramEventLike) {
      roots.get(this)?.dispatchEvent(event)
    },
  },
})

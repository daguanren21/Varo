import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const text = path => readFile(new URL(`../dist/${path}`, import.meta.url), 'utf8')
const config = async path => JSON.parse(await text(`${path}.json`))
const app = await config('app')
const page = 'pages/robot/index'
assert.deepEqual(app.pages, [page, 'pages/index/index', 'pages/saved/index'])
assert.equal(app.plugins.varoRobot.provider, 'wx8c631f7e9f2465e1')
assert(app.plugins.varoRobot.version.trim())
const tags = (await config(page)).usingComponents
assert.equal(tags['wechat-robot-chat'], 'plugin://varoRobot/chat')
const card = tags['varo-robot-operate-card']
assert.equal(card, '/components/varo-robot-operate-card/index')
assert.equal((await config(card.slice(1))).component, true)
for (const entry of [...app.pages, card.slice(1)]) {
  assert((await text(`${entry}.js`)).trim())
  const markup = await text(`${entry}.wxml`)
  assert.match(markup, /is="react_root"/)
  if (entry !== page) { assert.doesNotMatch(markup, /<wechat-robot-chat/) }
}
const chat = await text(`${page}.wxml`)
const hosts = chat.match(/<wechat-robot-chat [^>]+>/g) ?? []
const runtime = await text('runtime/base.wxml')
const nodes = runtime.match(/<template name="react_node_\d+">/g) ?? []
assert(nodes.length > 5, 'The playground must exercise extended template depths')
assert.equal(hosts.length, nodes.length)
for (const host of hosts) {
  assert.match(host, /generic:operate-card="varo-robot-operate-card"/)
  assert.match(host, /bind:query-callback="__weapp_vite_react_event"/)
  assert.match(host, /bind:back-home="__weapp_vite_react_event"/)
  assert.match(host, /data-sid="\{\{i.sid\}\}"/)
}
assert.doesNotMatch(runtime, /<wechat-robot-chat/)
assert.match(runtime, /<input [^>]+varo-text-input[^>]+confirm-type="\{\{i\.p\.value\.confirmType\}\}"[^>]+bindconfirm="__weapp_vite_react_event"/)
console.log('Verified page-scoped WeChat plugin bindings and React operate-card artifacts; no service call.')

// @vitest-environment node
import type { WeappCompilerPluginContext, WeappCompilerPluginController } from 'weapp-vite/config'
import { expect, it } from 'vitest'
import { varoReactHosts } from '../src/lib/varo-react-weapp-vite'

it('rejects other platforms rather than emitting WeChat markup for a different compiler', () => {
  expect(() => varoReactHosts().create({ platform: 'alipay' } as WeappCompilerPluginContext)).toThrow(/WeChat/)
})

function dynamicRuntime(last = 4) {
  const nodes = Array.from({ length: last + 1 }, (_, depth) => {
    const children = depth === last
      ? `<text wx:if="{{!i.p.hidden && i.cn && i.cn.length}}">[React] Children omitted: maximum template depth (${last})</text>`
      : `<block wx:for="{{i.cn}}" wx:key="sid" wx:for-item="child"> <template is="react_node_${depth + 1}" data="{{i:child}}" /> </block>`
    const tap = depth === 0 ? ' bind:tap="__weapp_vite_react_event"' : ''
    const containers = ['view', 'text', 'button'].map(tag =>
      `<${tag} wx:elif="{{i.nn === '${tag}'}}" data-sid="{{i.sid}}"${tap}>${children}</${tag}>`,
    )
    return `<template name="react_node_${depth}">
      <block wx:if="{{i.nn === '#text'}}">{{i.v}}</block>
      ${containers.join('\n')}
      <block wx:elif="{{i.nn === 'input'}}"><input data-sid="{{i.sid}}" bindinput="__weapp_vite_react_event"${tap} /></block>
    </template>`
  })
  const root = `<template name="react_root">
    <block wx:for="{{root.cn}}" wx:key="sid" wx:for-item="child">
      <template is="react_node_0" data="{{i:child}}" />
    </block>
  </template>`
  return { root, nodes, original: root + nodes.join('') }
}

it('rejects a missing terminal depth or a broken recursive child loop', async () => {
  const plugin = await varoReactHosts().create({ platform: 'weapp' } as WeappCompilerPluginContext)
  const transform = (code: string) => plugin.transformTemplate!({ fileName: 'runtime/base.wxml', code })
  const { root, nodes, original } = dynamicRuntime()
  const result = await transform(original)
  expect(result?.code).toContain('<textarea wx:elif=')
  expect(result?.code).toContain('bindrefresherrefresh="__weapp_vite_react_event"')
  expect(() => transform(result!.code)).toThrow(/already extended/)
  expect(() => transform(root + nodes.slice(0, 4).join(''))).toThrow(/template/)
  expect(() => transform(original.replace('root.cn', 'unrelated'))).toThrow(/root template/)
  expect(() => transform(original.replace('is="react_node_0"', 'is="react_node_1"'))).toThrow(/root template/)
  expect(() => transform(root + original)).toThrow(/root template/)
  expect(() => transform(original.replace('is="react_node_3"', 'is="react_node_4"'))).toThrow(/depth 2/)
  expect(() => transform(original.replace('wx:for="{{i.cn}}"', 'wx:for="{{unrelated}}"'))).toThrow(/depth 0/)
})

it.each([4, 5, 8, 12])('extends the full dynamic chain to host depth %i without extra tap owners', async (maxDepth) => {
  const plugin = await varoReactHosts({ maxDepth }).create({ platform: 'weapp' } as WeappCompilerPluginContext)
  const { original } = dynamicRuntime()
  const output = (await plugin.transformTemplate!({ fileName: 'runtime/base.wxml', code: original }))!.code
  const nodes = [...output.matchAll(/<template name="react_node_(\d+)">([\s\S]*?)<\/template>/g)]
  expect(nodes).toHaveLength(maxDepth + 1)
  for (const [depth, [, index, node]] of nodes.entries()) {
    expect(index).toBe(String(depth))
    const edges = [...node.matchAll(/is="react_node_(\d+)"/g)]
    if (depth < maxDepth) {
      expect(edges.length).toBeGreaterThanOrEqual(9)
      expect(edges.every(edge => Number(edge[1]) === depth + 1)).toBe(true)
      expect(node).not.toContain('maximum template depth')
    }
    else {
      expect(edges).toHaveLength(0)
      expect(node).toContain(`Children omitted: maximum template depth (${maxDepth})`)
    }
    expect(node.includes('bind:tap=')).toBe(depth === 0)
    const share = node.match(/<button wx:elif="\{\{i\.nn === 'varo-share-button'\}\}"[^>]*>/)?.[0]
    expect(share).toContain('open-type="share"')
    expect(share).toContain('aria-label="{{i.p.value.ariaLabel}}"')
    expect(node.match(/open-type="share"/g)).toHaveLength(1)
    const modal = node.match(/<view wx:elif="\{\{i\.nn === 'varo-modal-view'\}\}"[^>]*>[\s\S]*?<\/view>/)?.[0]
    expect(modal).toContain('data-sid="{{i.sid}}"')
    for (const type of ['start', 'move', 'end', 'cancel']) {
      expect(modal).toContain(`catchtouch${type}="__weapp_vite_react_event"`)
      expect(modal).not.toContain(`bindtouch${type}=`)
    }
    expect(modal?.match(/\s(?:bind|catch):?tap="[^"]*"/g) ?? []).toEqual(depth === 0 ? [' bind:tap="__weapp_vite_react_event"'] : [])
    expect(modal).toContain(depth < maxDepth ? `is="react_node_${depth + 1}"` : `maximum template depth (${maxDepth})`)
    expect(node.match(/\scatch:?touchmove=/g)).toHaveLength(1)
    expect(node).toMatch(/<view wx:elif="\{\{i\.nn === 'varo-touch-view'\}\}"[^>]* bindtouchmove="__weapp_vite_react_event"/)
    expect(node).toContain('bindconfirm="__weapp_vite_react_event"')
    const editors = node.match(/<(?:input|textarea) wx:elif=[^>]+>/g)!
    expect(editors).toHaveLength(2)
    for (const editor of editors) {
      expect(editor.match(/bindkeyboardheightchange="__weapp_vite_react_event"/g)).toHaveLength(1)
      expect(editor).toContain('adjust-position="{{i.p.value.adjustPosition}}"')
      expect(editor).toContain('cursor-spacing="{{i.p.value.cursorSpacing}}"')
      expect(editor).toContain('hold-keyboard="{{i.p.value.holdKeyboard}}"')
      expect(editor).toContain('confirm-hold="{{i.p.value.confirmHold}}"')
      expect(editor).toContain('confirm-type="{{i.p.value.confirmType}}"')
    }
    expect(node).toContain('bindrefresherrefresh="__weapp_vite_react_event"')
  }
})

it.each([-1, 3, 4.5, 13, Infinity, NaN])('rejects invalid maxDepth %s before registration', (maxDepth) => {
  expect(() => varoReactHosts({ maxDepth })).toThrow(RangeError)
})

it('keeps the upstream limit by default and never silently shortens an existing chain', async () => {
  const ctx = { platform: 'weapp' } as WeappCompilerPluginContext
  const normal = await varoReactHosts().create(ctx)
  const limited = await varoReactHosts({ maxDepth: 4 }).create(ctx)
  const request = { fileName: 'runtime/base.wxml', code: dynamicRuntime(6).original }
  const result = await normal.transformTemplate!(request)
  expect(result?.code).toContain('maximum template depth (6)')
  expect(() => limited.transformTemplate!(request)).toThrow(/cannot reduce/)
})

it('refuses broken button and text branches before copying an interior level', async () => {
  const plugin = await varoReactHosts({ maxDepth: 8 }).create({ platform: 'weapp' } as WeappCompilerPluginContext)
  const { nodes, original } = dynamicRuntime()
  for (const tag of ['button', 'text']) {
    const start = nodes[3].indexOf(`<${tag} wx:elif`)
    const broken = nodes[3].slice(0, start) + nodes[3].slice(start).replace('react_node_4', 'react_node_1')
    expect(() => plugin.transformTemplate!({ fileName: 'runtime/base.wxml', code: original.replace(nodes[3], broken) }))
      .toThrow(/depth 3/)
  }
})

it('rejects tap ownership changes in both the root and the level used for expansion', async () => {
  const plugin = await varoReactHosts({ maxDepth: 8 }).create({ platform: 'weapp' } as WeappCompilerPluginContext)
  const { nodes, original } = dynamicRuntime()
  const transform = (code: string) => plugin.transformTemplate!({ fileName: 'runtime/base.wxml', code })
  expect(() => transform(original.replace(' bind:tap="__weapp_vite_react_event"', ''))).toThrow(/tap delegation at depth 0/)
  for (const tag of ['<button ', '<input ']) {
    const start = nodes[3].indexOf(tag)
    const duplicate = nodes[3].slice(0, start) + nodes[3].slice(start).replace('data-sid="{{i.sid}}"', '$& bindtap="extra"')
    expect(() => transform(original.replace(nodes[3], duplicate))).toThrow(/tap delegation at depth 3/)
  }
})

it('adds exactly one keyboard binding to each stock input and rejects foreign handlers', async () => {
  const plugin = await varoReactHosts().create({ platform: 'weapp' } as WeappCompilerPluginContext)
  const { original } = dynamicRuntime()
  const transform = (code: string) => plugin.transformTemplate!({ fileName: 'runtime/base.wxml', code })
  const existing = original.replace('<input ', '<input bind:focus="__weapp_vite_react_event" ')
  const output = (await transform(existing))!.code
  const basic = output.match(/<input (?!wx:elif)[^>]*>/g)!
  expect(basic).toHaveLength(5)
  for (const input of basic) {
    for (const event of ['focus', 'blur', 'confirm', 'keyboardheightchange']) {
      expect(input.match(new RegExp(`bind:?${event}="__weapp_vite_react_event"`, 'g'))).toHaveLength(1)
    }
  }
  expect(() => transform(original.replace('<input ', '<input bindconfirm="other" '))).toThrow(/confirm binding/)
  expect(() => transform(original.replace('<input ', '<input bind:keyboardheightchange="other" '))).toThrow(/keyboardheightchange binding/)
  expect(() => transform(original.replace('<input ', '<textarea '))).toThrow(/input template/)
  expect(() => transform(original.replace('<input data-sid="{{i.sid}}"', '<input'))).toThrow(/input template/)
  expect(() => transform(existing.replace('<input ', '<input bindfocus="__weapp_vite_react_event" '))).toThrow(/focus binding/)
})

it.each([undefined, 8])('scopes robot tags to registered pages across rebuilds at depth %s', async (maxDepth) => {
  const ctx = { platform: 'weapp', isDev: true } as WeappCompilerPluginContext
  const controller = await varoReactHosts({ maxDepth }).create(ctx)
  const page = '<import src="../../runtime/base.wxml" /><template is="react_root" data="{{root:root}}" />'
  function generate(files: Record<string, string>) {
    const assets = Object.fromEntries(Object.entries(files).map(([fileName, source]) => [fileName, { type: 'asset', fileName, source }]))
    controller.generateBundle!(assets as Parameters<NonNullable<WeappCompilerPluginController['generateBundle']>>[0], ctx)
    return assets
  }
  const config = JSON.stringify({ usingComponents: {
    'wechat-robot-chat': 'plugin://varoRobot/chat',
    'varo-robot-operate-card': '/components/operate/index',
  } })
  const runtime = dynamicRuntime().original
  const files = { 'runtime/base.wxml': runtime, 'chat.json': config, 'chat.wxml': page, 'home.wxml': page }
  expect(() => generate({ ...files, 'app.json': '{}' })).toThrow(/plugins.varoRobot/)
  const native = '<wechat-robot-chat generic:operate-card="other" />'
  expect(generate({ 'native.json': config.replace('varo-robot-operate-card', 'other'), 'native.wxml': native })['native.wxml'].source).toBe(native)
  expect(() => generate({ ...files, 'chat.json': config.replace('wechat-robot-chat', 'typo') })).toThrow(/wechat-robot-chat/)
  expect(() => generate({ ...files, 'chat.json': '{"usingComponents":{"varo-robot-operate-card":"/card"}}' })).toThrow(/wechat-robot-chat/)
  expect(() => generate({ ...files, 'chat.json': config.replace('varo-robot-operate-card', 'other') })).toThrow(/operate-card/)
  const bundle = generate({ ...files, 'app.json': JSON.stringify({
    plugins: { varoRobot: { provider: 'wx8c631f7e9f2465e1', version: '1.1.15' } },
  }) })
  const levels = (maxDepth ?? 4) + 1
  expect(bundle['chat.wxml'].source.match(/<wechat-robot-chat /g)).toHaveLength(levels)
  expect(bundle['chat.wxml'].source.match(/<wechat-robot-chat [^>]*hidden="\{\{i\.p\.hidden\}\}"/g)).toHaveLength(levels)
  expect(bundle['home.wxml'].source).toBe(page)
  expect((await controller.transformTemplate!({ fileName: 'runtime/base.wxml', code: runtime }))?.code).not.toContain('<wechat-robot-chat')
  expect(generate({ 'chat.wxml': page })['chat.wxml'].source.match(/bind:query-callback=/g)).toHaveLength(levels)
  expect(generate({ 'chat.json': '{}', 'chat.wxml': page })['chat.wxml'].source).toBe(page)
})

it('decodes UTF-8 asset views before binding page-local robot hosts', async () => {
  const ctx = { platform: 'weapp', isDev: false } as WeappCompilerPluginContext
  const plugin = await varoReactHosts().create(ctx)
  function asset(fileName: string, text: string) {
    const bytes = new TextEncoder().encode(`!${text}!`)
    return { type: 'asset', fileName, source: bytes.subarray(1, -1) }
  }
  const page = asset('chat.wxml', '<import src="./runtime/base.wxml" /><text>行程助手</text><template is="react_root" data="{{root:root}}" />')
  const files = [
    asset('app.json', JSON.stringify({ plugins: { varoRobot: { provider: 'wx8c631f7e9f2465e1', version: '1.1.15' } } })),
    asset('runtime/base.wxml', dynamicRuntime().original),
    asset('chat.json', JSON.stringify({ usingComponents: {
      'wechat-robot-chat': 'plugin://varoRobot/chat',
      'varo-robot-operate-card': '/components/operate/index',
    } })),
    page,
  ]
  const bundle = Object.fromEntries(files.map(file => [file.fileName, file]))
  await plugin.generateBundle!(bundle as Parameters<NonNullable<WeappCompilerPluginController['generateBundle']>>[0], ctx)
  expect(page.source).toContain('<wechat-robot-chat ')
  expect(page.source).toContain('<text>行程助手</text>')
  expect(page.source).not.toContain('<import ')
})

it('leaves page templates alone and fails closed on unknown dynamic template formats', async () => {
  const plugin = await varoReactHosts().create({ platform: 'weapp' } as WeappCompilerPluginContext)
  const code = '<template name="react_node_0"><view /></template>'
  expect(plugin.transformTemplate!({ fileName: 'pages/sample/index.wxml', code })).toBeNull()
  for (const source of [code, '<template name="future_root" />']) {
    expect(() => plugin.transformTemplate!({ fileName: 'runtime/base.wxml', code: source })).toThrow(/template/)
  }
})

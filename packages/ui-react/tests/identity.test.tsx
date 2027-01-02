// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import { Button, Text } from '@weapp-vite/react'
import { describe, expect, it, vi } from 'vitest'
import { VAvatar, VAvatarGroup, VWatermark } from '../src'
import { mount } from './host'

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

function depth(node: SerializedHostNode): number {
  return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0
}

describe('WeChat React avatars', () => {
  it('keeps fallback content underneath the HTTPS cover and replaces it with supplied children', () => {
    const src = 'https://cdn.example.com:8443/people/A%20Li.png?v=1&size=80'
    const page = mount(
      <VAvatar id="user" size={32} shape="rounded" src={src} alt="Ada" fallback="AL" className="member" style="color:red" />,
    )
    const [avatar] = page.nodes()
    expect(avatar.p?.id).toBe('user')
    expect(avatar.cl).toContain('varo-shape-rounded')
    expect(avatar.cl).toContain('member')
    expect(avatar.st).toContain('width:32px;height:32px;color:red')
    const [fallback, image] = avatar.cn!
    expect(text(fallback)).toBe('AL')
    expect(image.nn).toBe('view')
    expect(image.st).toContain(`background-image:url("${src}")`)
    page.root.render(<VAvatar src={src} fallback="AL" shape="square" size="68rpx"><Text>Guest</Text></VAvatar>)
    expect(page.nodes()[0].cl).toContain('varo-shape-square')
    expect(page.nodes()[0].st).toContain('width:68rpx;height:68rpx')
    expect(text(page.nodes()[0])).toBe('Guest')
    page.root.render(<VAvatar fallback="AL">{0}</VAvatar>)
    expect(text(page.nodes()[0])).toBe('0')
    page.root.render(<VAvatar fallback="" alt="Ada" />)
    expect(text(page.nodes()[0])).toBe('')
  })

  it('drops a previous image for unsafe schemes, malformed hosts and CSS escapes', () => {
    const page = mount(<VAvatar src="https://cdn.example.org/avatar.png" />)
    for (const src of [
      'http://cdn.example.org/avatar.png',
      '//cdn.example.org/a.png',
      'javascript:alert(1)',
      'data:image/svg+xml,<svg/>',
      'https:///avatar.png',
      'https://user@cdn.example.org/a.png',
      'https://cdn.example.org:70000/a.png',
      'https://cdn.example.org/a");color:red;/*',
      'https://cdn.example.org/a\' ) ,url(https://other.example.org/x)',
      'https://cdn.example.org/a\\22',
      'https://cdn.example.org/\na.png',
    ]) {
      page.root.render(<VAvatar alt="Ada" src={src} />)
      const [avatar] = page.nodes()
      expect(text(avatar)).toBe('Ada')
      expect(avatar.cn).toHaveLength(1)
      expect(JSON.stringify(avatar)).not.toContain('background-image')
    }
  })

  it('counts hidden members separately, including max zero, and preserves member identity on reorder', () => {
    const items = [
      { id: 0, fallback: 'A', src: 'https://cdn.example.org/a.png' },
      { id: 'bo', alt: 'Bo' },
      { id: 'chen', fallback: 'C' },
    ] as const
    const page = mount(<VAvatarGroup items={items} max={2} size="60rpx" overlap={0} />)
    const [group] = page.nodes()
    expect(group.st).toContain('--varo-avatar-group-overlap:0px')
    expect(group.cn!.map(text)).toEqual(['A', 'Bo', '+1'])
    for (const child of group.cn!) { expect(child.st).toContain('width:60rpx;height:60rpx') }
    expect(group.cn![0].cn![1].st).toContain(items[0].src)
    page.root.render(<VAvatarGroup items={[items[1], items[0]]} overlap="8rpx" />)
    expect(page.nodes()[0].st).toContain('--varo-avatar-group-overlap:8rpx')
    expect(page.nodes()[0].cn!.map(text)).toEqual(['Bo', 'A'])
    expect(page.nodes()[0].cn![1].sid).toBe(group.cn![0].sid)
    page.root.render(<VAvatarGroup items={items} max={0} size={28} />)
    expect(page.nodes()[0].cn!.map(text)).toEqual(['+3'])
    expect(page.nodes()[0].cn![0].st).toContain('width:28px;height:28px')
    expect(JSON.stringify(page.nodes())).not.toContain(items[0].src)
    page.root.render(<VAvatarGroup items={[]} max={0} />)
    expect(text(page.nodes()[0])).toBe('')
  })
})

describe('WeChat React watermark', () => {
  it('keeps the mark literal, normalizes spacing and leaves native children operable and shallow', () => {
    const content = '<text>"Draft"</text>;background:url(https://example.org/x)'
    const tap = vi.fn()
    const children = (
      <>
        <VAvatarGroup items={[{ id: 0, fallback: 'A' }]} />
        <Button onTap={tap}>Open</Button>
      </>
    )
    const page = mount(
      <VWatermark
        content={content}
        color="#ee3344"
        fontSize={0}
        fontWeight="bold"
        gapX={0}
        gapY={80}
        offsetX={-25}
        offsetY={155}
        opacity={2}
        rotate={0}
        zIndex={0}
        style={{ padding: '8px' }}
      >
        {children}
      </VWatermark>,
    )
    const [mark] = page.nodes()
    expect(depth(mark)).toBeLessThanOrEqual(4)
    expect(mark.st).not.toContain('background')
    for (const token of [
      'color:#ee3344',
      'font-size:1px',
      'font-weight:bold',
      'gap-x:24px',
      'gap-y:80px',
      'offset-x:-1px',
      'offset-y:-5px',
      'opacity:1',
      'rotate:0deg',
      'z-index:0',
    ]) {
      expect(mark.st).toContain(`--varo-watermark-${token}`)
    }
    expect(mark.st).toContain('padding:8px')
    const [, button, overlay] = mark.cn!
    expect(overlay.cl).toBe('varo-watermark__overlay')
    expect(overlay.cn!.length).toBeGreaterThan(1)
    for (const tile of overlay.cn!) {
      expect(tile.nn).toBe('text')
      expect(tile.cn![0].v).toBe(content)
      expect(tile.st).toBeUndefined()
    }
    page.dispatch(button)
    expect(tap).toHaveBeenCalledTimes(1)
    page.root.render(<VWatermark content="">{children}</VWatermark>)
    expect(page.nodes()[0].cn!.map(text)).toEqual(['A', 'Open'])
    expect(page.nodes()[0].cn![1].sid).toBe(button.sid)
  })

  it('limits long-label replication without truncating text or leaking declarations into the style', () => {
    const content = '保密'.repeat(2048)
    const page = mount(
      <VWatermark content={content} color="red;display:none" fontWeight="bold;position:fixed" gapY={Infinity} />,
    )
    const [mark] = page.nodes()
    expect(mark.st).not.toMatch(/display:none|position:fixed|Infinity/)
    const tiles = mark.cn![0].cn!
    expect(tiles.length).toBeGreaterThan(1)
    expect(tiles.every(tile => text(tile) === content)).toBe(true)
    expect(JSON.stringify(mark).length).toBeLessThan(32 * 1024)
    page.root.render(<VWatermark content="Next" opacity={0} />)
    expect(page.nodes()[0].st).toMatch(/--varo-watermark-opacity:0(?:;|$)/)
  })
})

// @vitest-environment node
import { Text } from '@weapp-vite/react'
import { expect, it } from 'vitest'
import { classifyFileType, VFileType, VIcon } from '../src'
import { mount } from './host'

it('renders real built-in geometry, preserves aliases and lets children replace the mask', () => {
  const page = mount(<VIcon name="back" size={22} color="#123456" spin />)
  const icon = () => page.nodes()[0]
  const source = icon().st
  expect(source).toContain('width:22px')
  expect(source).toContain('color:#123456')
  expect(source).toContain('data:image/svg+xml,')
  expect(decodeURIComponent(source!)).toContain('m15 18-6-6 6-6')
  page.root.render(<VIcon name="chevronLeft" size={22} color="#123456" />)
  expect(icon().st).toBe(source)
  expect(icon().cl).not.toContain('varo-spin-true')
  page.root.render(<VIcon name="dot" />)
  expect(decodeURIComponent(icon().st!)).toContain('stroke="none"')
  page.root.render(<VIcon name="info"><Text>Info</Text></VIcon>)
  expect(icon().st).not.toContain('mask')
  expect(icon().cn![0].cn![0].v).toBe('Info')
  page.root.render(<VIcon name="constructor" />)
  expect(icon().st).not.toContain('mask')
})

it('keeps scalar icon props inside their declarations without stripping explicit styles', () => {
  const page = mount(<VIcon name="plus" size="12px;opacity:0" color="red;display:none" style="padding:4px" />)
  expect(page.nodes()[0].st).not.toMatch(/display:none|opacity:0/)
  expect(page.nodes()[0].st).toContain('padding:4px')
  page.root.render(<VIcon name="check" color="var(--accent)" size="22rpx" />)
  expect(page.nodes()[0].st).toContain('color:var(--accent)')
  expect(page.nodes()[0].st).toContain('width:22rpx')
})

it('classifies names before MIME hints and displays only the file label', () => {
  const page = mount(<VFileType filename="https://files.example/brief.PDF?private=1" mimeType="image/png" />)
  const label = () => page.nodes()[0].cn![1].cn![0].v
  expect(label()).toBe('PDF')
  expect(JSON.stringify(page.nodes())).not.toContain('private')
  page.root.render(<VFileType filename="download" mimeType="image/png" />)
  expect(label()).toBe('IMG')
  page.root.render(<VFileType filename="unknown.bin" />)
  expect(label()).toBe('FILE')
  expect(classifyFileType('.env.local').family).toBe('config')
})

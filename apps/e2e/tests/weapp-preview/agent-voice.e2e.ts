import { expect } from 'e2e'
import { test } from '../../engines/web'

// The preview has no WeChat recorder. It must not request a browser microphone instead.
test('native voice notes explain the unsupported preview without offering a send', { platforms: ['weapp-preview'] }, async ({ app, browser, webRuntime }) => {
  await browser.setViewport({ width: 390, height: 844 })
  await app.open('/?scenario=agent-voice&embed=1')
  await expect(browser.locator('.preview-frame')).toHaveAttribute('data-state', 'ready')
  const page = browser.frameLocator('iframe')
  await expect(page.locator('body')).toContainText('当前环境不支持录音')
  await expect(page.getByRole('button', { name: '确认发送', exact: true })).toHaveCount(0)
  const diagnostics = await webRuntime.diagnostics()
  expect(diagnostics.pageErrors).toEqual([])
  expect(diagnostics.console.filter(message => message.type === 'error')).toEqual([])
})

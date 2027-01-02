import { expect } from 'e2e'
import { test } from '../../engines/web'

test.describe('H5 Agent Runs', { platforms: ['h5'] }, () => {
  test.beforeEach(async ({ app, browser }) => {
    await browser.setViewport({ width: 360, height: 780 })
    await app.open('/?demo=agent-runs')
  })
  test.afterEach(async ({ webRuntime }) => {
    const diagnostics = await webRuntime.diagnostics()
    expect(diagnostics.pageErrors).toEqual([])
    expect(diagnostics.console.filter(message => message.type === 'error')).toEqual([])
  })

  test('acknowledgement is bounded and retry recalculates net receipts without publishing', async ({ browser, screen }) => {
    const mark = screen.getByRole('button', { name: '标为已读', exact: true })
    const refund = browser.locator('[data-inbox-task="refund"]')
    await expect(refund).toHaveAttribute('data-status', 'failed')
    await mark.click()
    await expect(mark).toHaveCount(0)
    await screen.getByRole('button', { name: '重试 核对退款', exact: true }).click()
    await expect(refund).toHaveAttribute('data-status', 'completed')
    await expect(browser.locator('[data-report="current"]')).toContainText('实收 ¥252')
    await expect(mark).toBeEnabled()
    await screen.getByRole('button', { name: '查看审批 发布日报', exact: true }).click()
    await expect(browser.locator('[data-report="detail"]')).toContainText('不会发布')
    await expect(browser.locator('[data-inbox-task="publish"]')).toHaveAttribute('data-status', 'needs-approval')
  })

  test('nested tools collapse and expose only the selected run detail', async ({ browser, screen }) => {
    await screen.getByRole('button', { name: '执行树', exact: true }).click()
    const tool = screen.getByRole('button', { name: '查看 读取退款记录', exact: true })
    await expect(tool).toHaveCount(0)
    await screen.getByRole('button', { name: '展开 对账助手', exact: true }).click()
    await tool.click()
    await expect(browser.locator('[data-report="detail"]')).toContainText('主表缺少退款记录')
    await screen.getByRole('button', { name: '关闭详情', exact: true }).click()
    await screen.getByRole('button', { name: '收起 对账助手', exact: true }).click()
    await expect(tool).toHaveCount(0)
  })

  test('checkpoint cancellation preserves the run and confirmed restore can restart it', async ({ browser, screen }) => {
    const state = browser.locator('[data-report="current"]')
    await screen.getByRole('button', { name: '检查点', exact: true }).click()
    await screen.getByRole('button', { name: '查看快照 订单已读取', exact: true }).click()
    await screen.getByRole('button', { name: '从此处重新开始', exact: true }).click()
    await screen.getByRole('button', { name: '取消恢复', exact: true }).click()
    await expect(state).toContainText('主表缺少退款记录')
    await screen.getByRole('button', { name: '从此处重新开始', exact: true }).click()
    await screen.getByRole('button', { name: '确认恢复', exact: true }).click()
    await expect(state).toContainText('尚未核对退款')
    await expect(browser.locator('[data-inbox-task="refund"]')).toHaveAttribute('data-status', 'queued')
    await screen.getByRole('button', { name: '从备份继续核对', exact: true }).click()
    await expect(state).toContainText('实收 ¥252')
    await screen.getByRole('button', { name: '检查点', exact: true }).click()
    await expect(screen.getByRole('button', { name: '查看快照 日报已生成', exact: true })).toHaveCount(1)
  })
})

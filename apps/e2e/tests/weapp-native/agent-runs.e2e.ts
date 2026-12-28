import { expect } from 'e2e'
import { expectRoute, nativePlatforms, test } from './fixtures'

test.describe('native Agent Runs', { platforms: nativePlatforms }, () => {
  test.beforeEach(async ({ miniProgram }) => {
    await miniProgram.reLaunch('/blocks-lab/agent-runs/index')
    await expectRoute(miniProgram, '/blocks-lab/agent-runs/index')
  })
  test.afterEach(async ({ miniProgram }) => { expect(await miniProgram.errors()).toEqual([]) })

  test('acknowledgement is bounded and retry recalculates net receipts without publishing', async ({ miniProgram, screen }) => {
    const mark = screen.getByRole('button', { name: '标为已读', exact: true })
    const refund = miniProgram.locator('//*[@data-inbox-task="refund"]')
    await expect(refund).toHaveAttribute('data-status', 'failed')
    if (miniProgram.mode === 'devtools') { await miniProgram.screenshot('agent-task-center') }
    await mark.tap()
    await expect(mark).toHaveCount(0)
    await screen.getByRole('button', { name: '重试 核对退款', exact: true }).tap()
    await expect(refund).toHaveAttribute('data-status', 'completed')
    await expect(miniProgram.locator('//*[@data-report="current"]')).toContainText('实收 ¥252')
    await expect(mark).toBeEnabled()
    await screen.getByRole('button', { name: '查看审批 发布日报', exact: true }).tap()
    await expect(miniProgram.locator('//*[@data-report="detail"]')).toContainText('不会发布')
    await expect(miniProgram.locator('//*[@data-inbox-task="publish"]')).toHaveAttribute('data-status', 'needs-approval')
  })

  test('nested tools collapse and expose only the selected run detail', async ({ miniProgram, screen }) => {
    await screen.getByRole('button', { name: '执行树', exact: true }).tap()
    const tool = screen.getByRole('button', { name: '查看 读取退款记录', exact: true })
    await expect(tool).toHaveCount(0)
    await screen.getByRole('button', { name: '展开 对账助手', exact: true }).tap()
    await tool.tap()
    await expect(miniProgram.locator('//*[@data-report="detail"]')).toContainText('主表缺少退款记录')
    if (miniProgram.mode === 'devtools') { await miniProgram.screenshot('agent-run-tree') }
    await screen.getByRole('button', { name: '关闭详情', exact: true }).tap()
    await screen.getByRole('button', { name: '收起 对账助手', exact: true }).tap()
    await expect(tool).toHaveCount(0)
  })

  test('checkpoint cancellation preserves the run and confirmed restore can restart it', async ({ miniProgram, screen }) => {
    const state = miniProgram.locator('//*[@data-report="current"]')
    await screen.getByRole('button', { name: '检查点', exact: true }).tap()
    await screen.getByRole('button', { name: '查看快照 订单已读取', exact: true }).tap()
    await screen.getByRole('button', { name: '从此处重新开始', exact: true }).tap()
    if (miniProgram.mode === 'devtools') { await miniProgram.screenshot('agent-checkpoint-confirm') }
    await screen.getByRole('button', { name: '取消恢复', exact: true }).tap()
    await expect(state).toContainText('主表缺少退款记录')
    await screen.getByRole('button', { name: '从此处重新开始', exact: true }).tap()
    await screen.getByRole('button', { name: '确认恢复', exact: true }).tap()
    await expect(state).toContainText('尚未核对退款')
    await expect(miniProgram.locator('//*[@data-inbox-task="refund"]')).toHaveAttribute('data-status', 'queued')
    await screen.getByRole('button', { name: '从备份继续核对', exact: true }).tap()
    await expect(state).toContainText('实收 ¥252')
    await screen.getByRole('button', { name: '检查点', exact: true }).tap()
    await expect(screen.getByRole('button', { name: '查看快照 日报已生成', exact: true })).toHaveCount(1)
  })
})

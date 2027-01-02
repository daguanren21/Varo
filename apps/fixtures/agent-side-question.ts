const refunds = [18, 30, 42, 16, 24, 56]
export const refundQuote = { id: 'refunds', label: '退款明细', text: refunds.map(amount => `¥${amount}`).join('、') }

const question = { id: 'request', role: 'user', content: '请汇总今天的退款金额。' } as const
export interface RefundProgress {
  status: 'running' | 'completed'
  label: string
  messages: readonly { id: string, role: 'user' | 'assistant', content: string }[]
}

export function checkRefunds(progress: (result: RefundProgress) => void) {
  let checked = 0
  let total = 0
  const timer = setInterval(() => {
    total += refunds[checked++]!
    if (checked === refunds.length) { clearInterval(timer) }
    publish()
  }, 1200)
  publish()
  return () => clearInterval(timer)

  function publish() {
    const completed = checked === refunds.length
    const label = `已核对 ${checked} / ${refunds.length} 笔退款`
    progress({
      status: completed ? 'completed' : 'running',
      label,
      messages: [question, {
        id: 'total',
        role: 'assistant',
        content: completed ? `${checked} 笔退款合计 ¥${total}。` : `${label}，当前合计 ¥${total}。`,
      }],
    })
  }
}

// The side calculation reads the submitted text only, never the main task's records or running total.
export function askAboutAmounts(prompt: string, quote: string | undefined, reply: (answer: string) => void) {
  const timer = setTimeout(() => {
    const amounts = (quote ?? prompt).match(/\d+(?:\.\d+)?/g)?.map(Number)
    if (!amounts?.length) {
      reply('未收到金额。请在问题中列出金额，或主动引用退款明细。')
      return
    }
    const sum = amounts.reduce((total, amount) => total + amount, 0)
    if (prompt.includes('平均')) { reply(`平均每笔 ¥${(sum / amounts.length).toFixed(2)}，共 ${amounts.length} 笔。`) }
    else { reply(`共 ${amounts.length} 笔，合计 ¥${sum.toFixed(2)}。`) }
  }, 2400)
  return () => clearTimeout(timer)
}

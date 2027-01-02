function versions(heading: string, previous: string, current: string, note: string) {
  return [
    {
      id: 'v2',
      label: 'V2',
      content: `${heading}\n${current}`,
      diff: [
        { type: 'context' as const, oldNumber: 1, newNumber: 1, content: heading },
        { type: 'remove' as const, oldNumber: 2, content: previous },
        { type: 'add' as const, newNumber: 2, content: current },
      ],
      review: { status: 'pending' as const },
      annotations: [{ id: 'source', author: '对账助手', text: note }],
    },
    {
      id: 'v1',
      label: 'V1',
      content: `${heading}\n${previous}`,
      diff: [
        { type: 'add' as const, newNumber: 1, content: heading },
        { type: 'add' as const, newNumber: 2, content: previous },
      ],
      review: { status: 'pending' as const },
      annotations: [],
    },
  ]
}

export function createArtifactFiles() {
  return [
    {
      id: 'report',
      name: '日报.md',
      kind: 'document' as const,
      versions: versions('# 售后日报', '订单 ¥300，实收 ¥300。', '订单 ¥300，退款 ¥48，实收 ¥252。', '已核对两笔退款，共 ¥48。'),
    },
    {
      id: 'net',
      name: 'net.ts',
      kind: 'code' as const,
      language: 'TypeScript',
      versions: versions(
        'const orders = [128, 80, 92]',
        'const net = orders.reduce((sum, amount) => sum + amount, 0)',
        'const net = orders.reduce((sum, amount) => sum + amount, 0) - (18 + 30)',
        '实收金额应与日报一致。',
      ),
    },
  ]
}

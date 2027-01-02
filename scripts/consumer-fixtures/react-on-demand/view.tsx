import { VButton } from '@varo-ui/react/components/button'
import { VList } from '@varo-ui/react/components/list'
import { useInfiniteScroll } from '@varo-ui/react/hooks/use-infinite-scroll'
import { useRequest } from '@varo-ui/react/hooks/use-request'
import { Text } from '@weapp-vite/react'

const inventory = ['Tent', 'Lamp', 'Cup']
async function load(cursor: number) {
  const end = cursor + 2
  return { items: inventory.slice(cursor, end), nextCursor: end < inventory.length ? end : null }
}

export function Inventory() {
  const list = useInfiniteScroll(load, { initialCursor: 0 })
  const summary = useRequest(async (count: number) => `Selected ${count}`)
  return (
    <>
      <VList
        autoLoad={false}
        immediate={false}
        dataLength={list.items.length}
        loading={list.loading}
        finished={list.finished}
        finishedText="Complete"
        onLoad={list.loadMore}
      >
        {list.items.map(item => <Text key={item}>{item}</Text>)}
      </VList>
      <VButton disabled={!list.finished} onClick={() => summary.run(list.items.length)}>{summary.data ?? 'Select'}</VButton>
    </>
  )
}

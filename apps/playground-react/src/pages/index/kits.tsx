import type { VTableColumn, VTableSort } from '@varo-ui/react'
import {
  VBreadcrumb,
  VButton,
  VCascader,
  VCol,
  VCollapse,
  VCollapseItem,
  VEmpty,
  VGrid,
  VGridItem,
  VIndicator,
  VMenu,
  VMenuItem,
  VNavbar,
  VPagination,
  VRow,
  VSafeArea,
  VSticky,
  VTable,
} from '@varo-ui/react'
import { Text, View } from '@weapp-vite/react'
import { useMemo, useState } from 'react'

const water = { name: '饮用水', weight: 500, description: '500 毫升一瓶' }
const sunscreen = { name: '防晒霜', weight: 60, description: '随身补涂装' }
const tissues = { name: '纸巾', weight: 25, description: '便携小包' }
const bandages = { name: '创可贴', weight: 10, description: '防水型五片' }

const groups = [
  {
    label: '户外出行',
    value: 'outdoors',
    children: [
      {
        label: '山野徒步',
        value: 'hike',
        gear: [
          { name: '登山杖', weight: 240, description: '伸缩单杖' },
          { name: '防晒帽', weight: 80, description: '宽檐透气款' },
          { name: '冲锋衣', weight: 360, description: '防风防雨外层' },
          { name: '头灯', weight: 100, description: '含备用电池' },
        ],
        supplies: [
          water,
          { name: '能量棒', weight: 45, description: '独立包装一支' },
          { name: '驱蚊液', weight: 60, description: '小瓶喷雾' },
          bandages,
        ],
      },
      {
        label: '海边度假',
        value: 'beach',
        gear: [
          { name: '泳衣', weight: 180, description: '速干款一套' },
          { name: '遮阳帽', weight: 120, description: '可折叠大帽檐' },
          { name: '防水袋', weight: 70, description: '收纳湿衣物' },
          { name: '沙滩鞋', weight: 300, description: '防滑鞋一双' },
        ],
        supplies: [
          sunscreen,
          water,
          { name: '湿巾', weight: 80, description: '便携十片装' },
          { name: '晒后修复乳', weight: 110, description: '保湿乳小瓶装' },
        ],
      },
    ],
  },
  {
    label: '城市出行',
    value: 'city',
    children: [
      {
        label: '商务出差',
        value: 'work',
        gear: [
          { name: '笔记本电脑', weight: 1250, description: '不含电源适配器' },
          { name: '转接头', weight: 40, description: '投影连接用' },
          { name: '充电器', weight: 160, description: '含充电线' },
          { name: '耳机', weight: 55, description: '含充电盒' },
        ],
        supplies: [
          { name: '名片', weight: 30, description: '会面用十张' },
          { name: '签字笔', weight: 15, description: '黑色中性笔' },
          { name: '便签纸', weight: 50, description: '随身记录本' },
          tissues,
        ],
      },
      {
        label: '城市漫游',
        value: 'walk',
        gear: [
          { name: '相机', weight: 460, description: '含镜头和电池' },
          { name: '移动电源', weight: 220, description: '含短充电线' },
          { name: '折叠雨伞', weight: 190, description: '晴雨两用' },
          { name: '单肩包', weight: 320, description: '空包重量' },
        ],
        supplies: [water, tissues, sunscreen, bandages],
      },
    ],
  },
]
const categories = ['全部物品', '装备', '消耗品'].map((text, value) => ({ text, value }))
const statuses = ['全部状态', '未添加', '已添加'].map((text, value) => ({ text, value }))
const pageSize = 4

interface KitRow {
  name: string
  weight: number
  description: string
  added: boolean
}

const columns: VTableColumn<KitRow>[] = [
  {
    key: 'name',
    title: '物品',
    render: ({ name, description }) => (
      <View>
        <Text className="kit-item-name">{name}</Text>
        <Text className="kit-item-description">{description}</Text>
      </View>
    ),
  },
  { key: 'weight', title: '参考重量', width: 96, align: 'right', sorter: 'remote', render: row => `${row.weight} g` },
  { key: 'added', title: '状态', width: 68, align: 'center', render: row => row.added ? '已添加' : '未添加' },
]

interface Batch {
  selected: string[]
  sort: VTableSort | null
  receipt?: string[]
}

const emptyBatch: Batch = { selected: [], sort: null }

interface PackingKitsProps {
  items: readonly string[]
  onAdd: (names: readonly string[]) => void
  onBack: () => void
}

export function PackingKits({ items, onAdd, onBack }: PackingKitsProps) {
  const [group, setGroup] = useState(groups[0])
  const [kit, setKit] = useState(groups[0].children[0])
  const [choosing, setChoosing] = useState(false)
  const [category, setCategory] = useState(0)
  const [status, setStatus] = useState(0)
  const [page, setPage] = useState(0)
  const [batch, setBatch] = useState<Batch>()
  const contents = useMemo(() => [...kit.gear, ...kit.supplies], [kit])
  const source = category === 1 ? kit.gear : category === 2 ? kit.supplies : contents
  const sort = batch?.sort
  const matches = useMemo(() => {
    const rows: KitRow[] = []
    for (const item of source) {
      const added = items.includes(item.name)
      if (status === 0 || added === (status === 2)) { rows.push({ ...item, added }) }
    }
    // Sort the entire filtered kit before giving VTable the current page.
    if (sort) {
      const direction = sort.order === 'asc' ? 1 : -1
      rows.sort((left, right) => direction * (left.weight - right.weight))
    }
    return rows
  }, [items, source, status, sort])
  const total = Math.ceil(matches.length / pageSize)
  const current = Math.max(0, Math.min(page, total - 1))
  const visible = matches.slice(current * pageSize, (current + 1) * pageSize)
  const available = visible.reduce((count, row) => row.added ? count : count + 1, 0)
  const added = contents.reduce((count, item) => count + Number(items.includes(item.name)), 0)

  return (
    <>
      <VSticky zIndex={3}>
        <VNavbar
          title="出行套装"
          leftArrow
          leftText="返回"
          onClickLeft={onBack}
          rightText={choosing ? undefined : '换套装'}
          onClickRight={() => setChoosing(true)}
        />
      </VSticky>
      {choosing
        ? (
            <VCascader
              visible
              className="kit-picker"
              title="选择套装"
              options={groups}
              value={[group.value, kit.value]}
              onVisibleChange={setChoosing}
              onChange={([parent, child]) => {
                const next = groups.find(item => item.value === parent)!
                setGroup(next)
                setKit(next.children.find(item => item.value === child)!)
                if (batch) { setBatch(emptyBatch) }
                setCategory(0)
                setStatus(0)
                setPage(0)
              }}
            />
          )
        : (
            <>
              <VBreadcrumb
                className="kit-path"
                items={['物品库', group.label, kit.label]}
                onSelect={({ index }) => index === 0 ? onBack() : setChoosing(true)}
              />
              <VMenu>
                <VMenuItem
                  name="category"
                  title={categories[category].text}
                  value={category}
                  options={categories}
                  onChange={(value) => { setCategory(Number(value)); setPage(0) }}
                />
                <VMenuItem
                  name="status"
                  title={statuses[status].text}
                  value={status}
                  options={statuses}
                  onChange={(value) => { setStatus(Number(value)); setPage(0) }}
                />
              </VMenu>
              <VSafeArea edges={['left', 'right']}>
                <VRow align="middle" gutter={8} className="kit-summary">
                  <VCol span={14}>
                    <Text className="kit-count">{`已添加 ${added}/${contents.length}`}</Text>
                    <Text>{batch ? '可跨页勾选，横滑看状态' : '点按物品加入清单'}</Text>
                  </VCol>
                  <VCol className="kit-mode" span={10}>
                    <VButton
                      className="kit-batch-toggle"
                      variant="outline"
                      size="sm"
                      onClick={() => { setBatch(batch ? undefined : emptyBatch); setPage(0) }}
                    >
                      {batch ? '取消批量' : '批量添加'}
                    </VButton>
                  </VCol>
                </VRow>
              </VSafeArea>
              {batch
                ? (
                    <>
                      <VTable
                        className="kit-table"
                        data={visible}
                        columns={columns}
                        rowKey={row => row.name}
                        scrollX={344}
                        striped
                        selectable
                        isRowDisabled={row => row.added}
                        selectedKeys={batch.selected}
                        onSelectionChange={selected => setBatch({ selected, sort: batch.sort })}
                        sort={batch.sort}
                        onSortChange={(sort) => { setBatch({ ...batch, sort }); setPage(0) }}
                        emptyText="没有符合条件的物品，请切换筛选条件"
                        summary={visible.length ? `本页可选 ${available} 件 · 点按参考重量排序` : undefined}
                      />
                      {total > 1 && (
                        <VPagination
                          className="kit-pagination"
                          mode="simple"
                          value={current + 1}
                          pageCount={total}
                          onChange={value => setPage(value - 1)}
                        />
                      )}
                      {(batch.receipt || batch.selected.length > 0) && (
                        <Text className="kit-batch-detail">
                          {batch.receipt ? `已加入清单：${batch.receipt.join('、')}` : `已选：${batch.selected.join('、')}`}
                        </Text>
                      )}
                      <VButton
                        className="kit-batch-submit"
                        block
                        disabled={!batch.selected.length}
                        onClick={() => {
                          onAdd(batch.selected)
                          setBatch({ selected: [], sort: batch.sort, receipt: batch.selected })
                        }}
                      >
                        {`加入清单（已选 ${batch.selected.length} 件）`}
                      </VButton>
                    </>
                  )
                : (
                    <>
                      {total === 0
                        ? <VEmpty description="没有符合条件的物品，请切换筛选条件" />
                        : (
                            <VGrid clickable columnNum={2} gutter={10}>
                              {visible.map(({ name, added }) => (
                                <VGridItem key={name} text={name} disabled={added} onClick={() => onAdd([name])}>
                                  <Text className="kit-action">{added ? '已添加' : '加入清单'}</Text>
                                </VGridItem>
                              ))}
                            </VGrid>
                          )}
                      {total > 1 && <VIndicator current={current} total={total} type="line" className="kit-pages" onChange={setPage} />}
                    </>
                  )}
              <VCollapse accordion className="kit-help">
                <VCollapseItem value="add" title="可以混合多个套装吗？">可以。切换套装不会清空已添加的物品，同名物品只需添加一次。</VCollapseItem>
                <VCollapseItem value="save" title="如何保留清单？">回到我的清单，填写目的地后选择保存清单。数据仅保存在本机。</VCollapseItem>
              </VCollapse>
            </>
          )}
    </>
  )
}

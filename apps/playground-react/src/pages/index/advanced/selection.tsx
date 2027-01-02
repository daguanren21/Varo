import type { CascaderLoadContext } from '@varo-ui/react'
import { VButton, VCascader, VTreeSelect } from '@varo-ui/react'
import { Text } from '@weapp-vite/react'
import { useState } from 'react'

const interests = [
  { value: '自然', label: '自然', children: ['湖泊', '山林', '海岸'].map(label => ({ label, value: label })) },
  { value: '人文', label: '人文', children: ['博物馆', '古镇', '剧院'].map(label => ({ label, value: label })) },
]
const districts: Record<string, string[]> = {
  杭州: ['西湖区', '拱墅区'],
  宁波: ['海曙区', '鄞州区'],
  南京: ['鼓楼区', '玄武区'],
  苏州: ['姑苏区', '吴中区'],
}
const provinces = [
  { label: '浙江', cities: ['杭州', '宁波'] },
  { label: '江苏', cities: ['南京', '苏州'] },
].map(({ label, cities }) => ({
  label,
  value: label,
  children: cities.map(city => ({ label: city, value: city, hasChildren: true })),
}))

async function loadDistricts({ path }: CascaderLoadContext) {
  return districts[path[1]].map(label => ({ label, value: label }))
}

export function SelectionDemo() {
  const [active, setActive] = useState<string | number>('自然')
  const [selected, setSelected] = useState(['湖泊'])
  const [visible, setVisible] = useState(true)
  const [destination, setDestination] = useState('')
  return (
    <>
      <Text>
        旅行偏好（最多两项）：
        {selected.join('、') || '未选择'}
      </Text>
      <VTreeSelect
        options={interests}
        active={active}
        onActiveChange={setActive}
        multiple
        max={2}
        value={selected}
        onChange={setSelected}
      />
      {!visible && (
        <VButton block plain style={{ minHeight: 44 }} onClick={() => setVisible(true)}>
          {destination ? `更改目的地：${destination}` : '选择目的地'}
        </VButton>
      )}
      <VCascader
        title="目的地"
        visible={visible}
        onVisibleChange={setVisible}
        options={provinces}
        searchable
        searchPlaceholder="搜索省市或已加载的区"
        loadChildren={loadDistricts}
        onConfirm={({ labels }) => setDestination(labels.join(' / '))}
      />
    </>
  )
}

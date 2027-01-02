import type { ImagePickerItem, UploaderFile } from '@varo-ui/react'
import {
  VAvatarGroup,
  VDatePicker,
  VFileType,
  VFixedNav,
  VIcon,
  VImagePicker,
  VNavbar,
  VPopoverClose,
  VPopoverContent,
  VPopoverRoot,
  VPopoverTrigger,
  VSegmented,
  VSideNavbar,
  VSideNavbarItem,
  VUploader,
  VWatermark,
} from '@varo-ui/react'
import { Text, View } from '@weapp-vite/react'
import { useState } from 'react'
import { FolderCollaborators, sampleCollaborators } from './folder-collaborators'

const sections = [
  { title: '交通', example: '行程单.pdf', hint: '车次、航班与出发时间' },
  { title: '住宿', example: '预订确认单.png', hint: '酒店地址与入住日期' },
  { title: '其他', example: '出行备忘.txt', hint: '当地交通与活动安排' },
]
const empty: UploaderFile[] = []
const photoSources = [
  { label: '相册或拍照', value: 'media' },
  { label: '微信会话', value: 'message' },
] as const

interface TravelFolderProps {
  date: string
  people: number
  purpose: string
  onBack: () => void
}

export function TravelFolder({ date, people, purpose, onBack }: TravelFolderProps) {
  const [category, setCategory] = useState(0)
  const [attachments, setAttachments] = useState<Record<number, UploaderFile[]>>({})
  const [photos, setPhotos] = useState<ImagePickerItem[]>([])
  const [source, setSource] = useState<'media' | 'message'>('media')
  const [card, setCard] = useState(false)
  const [actions, setActions] = useState(false)
  const [calendar, setCalendar] = useState(false)
  const [reviewDate, setReviewDate] = useState(date)
  const [collaborators, setCollaborators] = useState(sampleCollaborators)
  const [managing, setManaging] = useState(false)
  if (managing) {
    return <FolderCollaborators people={collaborators} onChange={setCollaborators} onBack={() => setManaging(false)} />
  }
  const section = sections[category]
  const members = Array.from({ length: people }, (_, index) => ({ id: index, fallback: index ? String(index + 1) : '我' }))

  return (
    <>
      <VNavbar
        title="随行资料"
        leftArrow
        leftText="行程"
        onClickLeft={onBack}
        rightText="协作者"
        onClickRight={() => { setActions(false); setManaging(true) }}
      />
      <VWatermark className="folder-card" content="本机预览" gapX={120} gapY={64} fontSize={12} opacity={0.08}>
        <Text className="trip-title">{`${purpose} · ${people} 人`}</Text>
        <VAvatarGroup items={members} max={3} size={32} overlap={6} />
        <Text className="folder-date">{`核对日：${reviewDate || '未标记'}`}</Text>
      </VWatermark>
      {calendar
        ? (
            <VDatePicker visible value={reviewDate} onChange={setReviewDate} onVisibleChange={setCalendar} closeText="收起" />
          )
        : (
            <>
              <View className="folder-heading">
                <Text className="trip-title">按类别整理</Text>
                <VPopoverRoot>
                  <VPopoverTrigger>
                    <VIcon name="info" />
                    附件说明
                  </VPopoverTrigger>
                  <VPopoverContent align="end">
                    <Text>从微信会话选择文件，也可在照片分类里从相册选择或拍照。每类最多 3 个，不上传，也不随清单保存。</Text>
                    <VPopoverClose>知道了</VPopoverClose>
                  </VPopoverContent>
                </VPopoverRoot>
              </View>
              <View className="folder-categories">
                <VSideNavbar value={category} onChange={(name) => { setActions(false); setCategory(Number(name)) }}>
                  {sections.map(({ title }, index) => (
                    <VSideNavbarItem key={title} name={index} title={title} badge={attachments[index]?.length || undefined} />
                  ))}
                  <VSideNavbarItem name={sections.length} title="照片" badge={photos.length || undefined} />
                </VSideNavbar>
                {section
                  ? (
                      <View className="folder-example">
                        <VFileType filename={section.example} size="lg" />
                        <Text className="folder-filename">{`示例：${section.example}`}</Text>
                        <Text>{section.hint}</Text>
                      </View>
                    )
                  : (
                      <View className="folder-example">
                        <Text className="trip-title">{`随行照片 ${photos.length} / 3`}</Text>
                        <Text>{photos.length ? '点照片可查看大图' : '添加车票、酒店或集合点照片'}</Text>
                        <VSegmented block options={photoSources} value={source} onChange={setSource} />
                      </View>
                    )}
              </View>
              {section
                ? (
                    <VUploader
                      key={category}
                      value={attachments[category] ?? empty}
                      onChange={files => setAttachments(current => ({ ...current, [category]: files }))}
                      maxCount={3}
                      multiple
                      uploadText={`选择${section.title}文件`}
                      listType={card ? 'card' : 'list'}
                      errorText="无法打开微信文件选择器，请在微信内重试"
                    />
                  )
                : (
                    <VImagePicker
                      value={photos}
                      onChange={setPhotos}
                      source={source}
                      maxCount={3}
                      addText={source === 'media' ? '添加照片' : '从会话选图'}
                      errorText={source === 'media' ? '无法打开相册或相机，请在微信内检查权限，或改从会话选图。' : '请选择图片，且不要超过剩余张数。'}
                    />
                  )}
              <Text className="trip-note">仅本页临时查看，离开资料夹后清空。</Text>
              {section && (
                <VFixedNav
                  visible={actions}
                  onVisibleChange={setActions}
                  activeText={actions ? '收起' : '操作'}
                  navList={[
                    { id: 'date', text: '标记核对日', icon: 'check' },
                    { id: 'view', text: card ? '使用列表视图' : '使用卡片视图', icon: 'menu' },
                  ]}
                  onSelect={(item) => {
                    setActions(false)
                    if (item.id === 'date') { setCalendar(true) }
                    else { setCard(current => !current) }
                  }}
                />
              )}
            </>
          )}
    </>
  )
}

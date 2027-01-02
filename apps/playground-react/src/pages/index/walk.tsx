import type { SignatureStroke } from '@varo-ui/react'
import {
  createTheme,
  VButton,
  VElevator,
  VImage,
  VImagePreview,
  VMap,
  VNavbar,
  VPullRefresh,
  VRange,
  VSignature,
  VSwipeCell,
  VSwiper,
  VSwiperItem,
  VTab,
  VTabs,
  VTextarea,
  VThemeProvider,
} from '@varo-ui/react'
import { useReactPage } from '@varo-ui/react/page'
import { Text, View } from '@weapp-vite/react'
import { useEffect, useState } from 'react'

const day = createTheme({ primary: '#07c160', success: '#13b248', warning: '#fa9200', error: '#eb3437', neutral: '#303133' })
const night = createTheme({ ...day.seed, mode: 'dark', primary: '#59dcb2' })

const places = [
  { title: '西湖', items: [
    { text: '断桥残雪', latitude: 30.2599, longitude: 120.1482 },
    { text: '曲院风荷', latitude: 30.2498, longitude: 120.1279 },
    { text: '柳浪闻莺', latitude: 30.238, longitude: 120.1532 },
  ] },
  { title: '运河', items: [
    { text: '拱宸桥', latitude: 30.3199, longitude: 120.1384 },
    { text: '小河直街', latitude: 30.3097, longitude: 120.1399 },
    { text: '武林门码头', latitude: 30.2762, longitude: 120.1592 },
  ] },
  { title: '老城', items: [
    { text: '河坊街', latitude: 30.2384, longitude: 120.168 },
    { text: '吴山广场', latitude: 30.2371, longitude: 120.1628 },
  ] },
]
const stops: (typeof places)[number]['items'] = []
for (const group of places) { stops.push(...group.items) }
const coverHeight = 'clamp(110px, 31vw, 220px)'
const landscape = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 200">
<rect width="640" height="200" fill="#d6efe4"/><circle cx="481" cy="53" r="31" fill="#ffca81"/>
<path d="M0 107Q95 28 190 91T370 88T550 94L640 49V200H0" fill="#8acbbe"/>
<path d="M0 50Q87 67 133 117L224 163H0M640 87Q577 68 477 148H640" fill="#3d9482"/>
<path d="M0 136H640V200H0" fill="#afe1dc"/><path d="M92 152h112m260 14h112m-284 14h72" stroke="#f9ffff" stroke-width="4" stroke-linecap="round"/>
<path d="M96 136H215Q222 78 312 78T409 136H550M312 52V18m-25 32h50m-47 18h44" fill="none" stroke="#215b54" stroke-width="7"/>
<path d="M300 43h24v35h-24zM278 43l34-17 34 17z" fill="#215b54"/></svg>`)}`

const covers = [
  { src: landscape, alt: '西湖拱桥与远山' },
  {
    alt: '运河两岸的白墙与乌篷船',
    src: `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 200">
<rect width="640" height="200" fill="#dceef9"/><circle cx="397" cy="57" r="30" fill="#fff8d8"/>
<path d="M0 81Q102 37 247 77T480 80L640 36V131H0" fill="#a7cddf"/>
<path d="M0 64h120v20h64V48h93v78H0M436 85h70V51h78v18h56v61H436" fill="#fff8e8"/>
<path d="M0 66l70-37 67 37M165 86l57-25 64 25M420 85l50-21 53 21M486 53l56-29 60 29M584 71l38-22 39 22" fill="#315578"/>
<path d="M0 123h640v77H0z" fill="#77b9d2"/><path d="M300 140q44-50 86 0h-86M248 140h183l-18 15H263" fill="#213e60"/>
<path d="M103 137h105m210 33h57m-320 7h109" stroke="#effcfe" stroke-width="4" stroke-linecap="round"/></svg>`)}`,
  },
  {
    alt: '夕照下的老城楼阁',
    src: `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 200">
<rect width="640" height="200" fill="#ffe3bf"/><circle cx="429" cy="66" r="35" fill="#ef9672"/>
<path d="M0 58Q198 149 345 98T640 54V200H0" fill="#e2a478"/>
<path d="M0 126l97-44 82 43 94-26 143 37 106-56 118 44v76H0z" fill="#aa6254"/>
<path d="M226 200v-68h31V96h18V58h12v37h73V58h13v38h16v36h31v68M238 61l85-41 85 41-36 3H273M214 100l109-37 109 37M185 136l138-34 138 34" fill="#673f47"/>
<path d="M302 200v-30a21 21 0 0 1 42 0v30" fill="#ffe3bf"/><path d="M273 146h-23m145 0h-23" stroke="#f6b472" stroke-width="6"/></svg>`)}`,
  },
]
const firstStop = places.map(group => stops.indexOf(group.items[0]))

export function WalkPlanner({ onBack }: { onBack: () => void }) {
  const { visible, ready } = useReactPage()
  const [tab, setTab] = useState<string | number>('walk')
  const [stop, setStop] = useState(0)
  const [refreshing, setRefreshing] = useState(false)
  const [distance, setDistance] = useState(5)
  const [nightMode, setNightMode] = useState(false)
  const [note, setNote] = useState('')
  const [sketch, setSketch] = useState<SignatureStroke[]>([])
  const [canvasError, setCanvasError] = useState(false)
  const [mapOpen, setMapOpen] = useState(false)
  const [previewIndex, setPreviewIndex] = useState<number | null>(null)
  const previewOpen = previewIndex !== null
  const place = stops[stop]
  const district = place ? places.findIndex(group => group.items.includes(place)) : 0

  // The new suggestion is local. End the native refresh once that render commits.
  useEffect(() => {
    if (refreshing) { setRefreshing(false) }
  }, [refreshing])

  function select(index: number) {
    if (previewOpen) { return }
    setStop(index)
    setMapOpen(false)
    setTab('walk')
  }

  return (
    <>
      <VNavbar title="杭州漫步" leftArrow leftText="清单" onClickLeft={onBack} />
      <VTabs className="trip-tabs" type="card" active={tab} onChange={setTab}>
        <VTab name="walk" title="漫步计划" />
        <VTab name="places" title="选地点" />
        <VTab name="sketch" title="画路线" />
      </VTabs>
      {tab === 'places'
        ? (
            <VElevator
              indexes={places}
              onClickItem={(item) => {
                const index = stops.findIndex(place => place === item)
                if (index >= 0) { select(index) }
              }}
            />
          )
        : tab === 'sketch'
          ? (
              <>
                <Text className="trip-note">画下集合路线。草图只在当前计划中保留。</Text>
                <VSignature
                  value={sketch}
                  onChange={setSketch}
                  showHistory
                  height={224}
                  clearText="清空草图"
                  ariaLabel="路线草图"
                  onError={() => setCanvasError(true)}
                />
                <Text className="trip-note walk-ink">{canvasError ? '当前环境无法打开画布' : `已画 ${sketch.length} 笔`}</Text>
              </>
            )
          : (
              <>
                <VPullRefresh
                  className="walk-cover"
                  disabled={previewOpen}
                  loading={refreshing}
                  height={coverHeight}
                  onRefresh={() => {
                    setRefreshing(true)
                    select((stop + 1) % stops.length)
                  }}
                >
                  <VSwiper
                    current={district}
                    height={coverHeight}
                    ariaLabel="选择漫步区域"
                    indicator
                    loop
                    onChange={index => select(firstStop[index])}
                  >
                    {covers.map(({ src, alt }, index) => (
                      <VSwiperItem key={places[index].title} onClick={previewOpen ? undefined : () => setPreviewIndex(index)}>
                        <VImage src={src} width="100%" height="100%" fit="cover" alt={alt} loadingText="加载区域插画" />
                      </VSwiperItem>
                    ))}
                  </VSwiper>
                </VPullRefresh>
                <View className="walk-cover-actions">
                  <Text className="trip-note walk-area">{`${places[district].title} · 滑动切换，下拉换地点`}</Text>
                  <VButton className="walk-preview" variant="text" size="sm" disabled={previewOpen} onClick={() => setPreviewIndex(district)}>查看大图</VButton>
                </View>
                {place
                  ? (
                      <VSwipeCell
                        key={place.text}
                        className="walk-stop"
                        rightWidth={76}
                        right={<VButton className="walk-remove" tone="danger" onClick={() => select(-1)}>移除</VButton>}
                      >
                        <View className="walk-stop-row" onTap={() => setMapOpen(current => !current)}>
                          <Text className="trip-title">{place.text}</Text>
                          <Text className="walk-map-action">{mapOpen ? '收起地图' : '查看地图'}</Text>
                        </View>
                      </VSwipeCell>
                    )
                  : <VButton block variant="outline" className="walk-choose" onClick={() => setTab('places')}>重新选地点</VButton>}
                {visible && ready && !previewOpen && mapOpen && place && (
                  <VMap mapId="walkMap" latitude={place.latitude} longitude={place.longitude} ariaLabel={place.text} enableScroll={false} enableZoom={false} />
                )}
                <VThemeProvider className="walk-journal" theme={nightMode ? night : day}>
                  <View className="walk-journal-heading">
                    <Text className="trip-label walk-distance">{`步行上限：${distance} 公里`}</Text>
                    <VButton className="walk-theme" variant="text" size="sm" onClick={() => setNightMode(current => !current)}>
                      {nightMode ? '日间模式' : '夜间模式'}
                    </VButton>
                  </View>
                  <VRange min={1} max={20} step={1} ariaLabel="步行上限（公里）" value={distance} onChange={setDistance} />
                  {!previewOpen && (
                    <VTextarea
                      className="walk-note"
                      label="集合备忘"
                      placeholder="写下时间和集合点"
                      rows={2}
                      maxLength={100}
                      showWordLimit
                      clearable
                      value={note}
                      onChange={setNote}
                    />
                  )}
                </VThemeProvider>
                <VImagePreview
                  images={covers}
                  visible={visible && previewOpen}
                  current={previewIndex ?? 0}
                  onChange={setPreviewIndex}
                  onClose={() => setPreviewIndex(null)}
                />
              </>
            )}
    </>
  )
}

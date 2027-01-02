import { createReactPage } from '@varo-ui/react/page'
import { shareMessage } from './advanced/share'
import { TripChecklist } from './view'

Page({
  ...createReactPage(TripChecklist, { pageScroll: true }),
  onShareAppMessage({ from }) {
    return from === 'button' ? { ...shareMessage } : { title: 'Varo · 行前清单', path: '/pages/index/index' }
  },
})

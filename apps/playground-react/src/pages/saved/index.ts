import { createReactPage } from '@varo-ui/react/page'
import { SavedChecklist } from './view'

Page(createReactPage(SavedChecklist, { pullDownRefresh: true, reachBottom: true }))

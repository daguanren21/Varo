import { describe, expect, it } from 'vitest'
import {
  calculateFocusProgress,
  canTriggerFocusAction,
  countCheckedInBuddies,
  formatCountdown,
} from './focus-checkin/focus-checkin-actions'
import {
  calculateQuizProgress,
  canNavigateQuiz,
} from './quiz-flow/quiz-flow-actions'
import {
  calculateQuoteTotal,
  toggleQuoteAddon,
} from './service-quote/service-quote-actions'
import {
  calculateMonthlySavings,
  swapStations,
} from './transit-planner/transit-planner-actions'

describe('community block actions', () => {
  it('formats countdown, progress, buddy count, and focus guards', () => {
    expect(formatCountdown(1084)).toBe('18:04')
    expect(formatCountdown(-5)).toBe('00:00')
    expect(calculateFocusProgress(1080, 1500)).toBe(28)
    expect(calculateFocusProgress(0, 0)).toBe(0)
    expect(countCheckedInBuddies([
      { id: '1', name: '林知行', statusLabel: '已打卡', checkedIn: true },
      { id: '2', name: '陈思远', statusLabel: '专注中', checkedIn: false },
    ])).toBe(1)
    expect(canTriggerFocusAction('reset', 1500, 1500, false)).toBe(false)
    expect(canTriggerFocusAction('reset', 1200, 1500, false)).toBe(true)
    expect(canTriggerFocusAction('toggle', 0, 1500, false)).toBe(false)
    expect(canTriggerFocusAction('checkin', 1200, 1500, true)).toBe(false)
  })

  it('swaps stations and calculates monthly threshold commute savings', () => {
    expect(swapStations('静安寺', '陆家嘴')).toEqual({ fromStation: '陆家嘴', toStation: '静安寺' })
    const est = calculateMonthlySavings(3, 44, 70, 0.9)
    expect(est.standardTotal).toBe(132)
    expect(est.discountedTotal).toBe(126)
    expect(est.savings).toBe(6)
    expect(calculateMonthlySavings(3, 0)).toEqual({ standardTotal: 0, discountedTotal: 0, savings: 0 })
  })

  it('computes quiz progress and guards prev/next navigation', () => {
    expect(calculateQuizProgress(11, 20)).toBe(60)
    expect(calculateQuizProgress(0, 0)).toBe(0)
    expect(canNavigateQuiz(0, 20, true, 'prev', false)).toBe(false)
    expect(canNavigateQuiz(1, 20, false, 'prev', false)).toBe(true)
    expect(canNavigateQuiz(1, 20, false, 'next', false)).toBe(false)
    expect(canNavigateQuiz(1, 20, true, 'next', false)).toBe(true)
    expect(canNavigateQuiz(1, 20, true, 'next', true)).toBe(false)
  })

  it('calculates itemized service quotes and toggles add-on selections', () => {
    const addons = [
      { id: 'bat', title: '高容电池', detail: '循环 0 次', price: 159 },
      { id: 'seal', title: '防水胶', detail: '原厂密封', price: 0 },
    ]
    expect(calculateQuoteTotal(380, addons, ['bat'])).toBe(539)
    expect(calculateQuoteTotal(380, addons, [])).toBe(380)
    expect(toggleQuoteAddon(['bat'], 'bat')).toEqual([])
    expect(toggleQuoteAddon([], 'bat')).toEqual(['bat'])
  })
})

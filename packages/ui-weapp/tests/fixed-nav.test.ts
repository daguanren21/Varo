import type { FixedNavItem } from '../native/src/components/ui/fixed-nav.types'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick, reactive } from 'vue'
import VFixedNav from '../native/src/components/ui/v-fixed-nav.vue'

enableAutoUnmount(afterEach)

const triggerSelector = 'button.varo-fixed-nav__trigger'
const listSelector = '.varo-fixed-nav__list'
const firstRowSelector = 'button.varo-fixed-nav__item[data-index="0"]'

const staleRowCases: Array<{
  name: string
  items: FixedNavItem[]
  update: (items: FixedNavItem[]) => void
}> = [
  {
    name: 'changing an ID in place',
    items: [{ id: 'old', text: 'Inbox' }],
    update: (items) => { items[0].id = 'new' },
  },
  {
    name: 'replacing an ID-less row with an identically labeled row',
    items: [{ text: 'Inbox' }],
    update: (items) => { items[0] = { text: 'Inbox' } },
  },
  {
    name: 'reordering ID-less rows',
    items: [{ text: 'Inbox' }, { text: 'Help' }],
    update: (items) => { items.reverse() },
  },
]

describe('native fixed navigation', () => {
  it('opens and closes with an omitted visible prop and the default Chinese trigger', async () => {
    const wrapper = mount(VFixedNav, { props: { navList: [{ text: '首页' }] } })
    const trigger = wrapper.get(triggerSelector)
    expect(trigger.text()).toBe('导航')
    expect(trigger.attributes('aria-expanded')).toBe('false')
    expect(wrapper.attributes('data-position')).toBe('right')
    expect(wrapper.attributes('data-visible')).toBe('false')
    expect(wrapper.find(listSelector).exists()).toBe(false)

    await trigger.trigger('click')
    expect(trigger.attributes('aria-expanded')).toBe('true')
    expect(wrapper.attributes('data-visible')).toBe('true')
    expect(wrapper.get(`${listSelector}[role="group"]`).attributes('aria-label')).toBe('导航')
    expect(wrapper.get(firstRowSelector).text()).toBe('首页')

    await trigger.trigger('click')
    expect(trigger.attributes('aria-expanded')).toBe('false')
    expect(wrapper.find(listSelector).exists()).toBe(false)
    expect(wrapper.emitted('update:visible')).toEqual([[true], [false]])
    expect(wrapper.emitted('visibleChange')).toEqual([[true], [false]])
  })

  it('treats native null as uncontrolled and samples defaultVisible only initially', async () => {
    const wrapper = mount(VFixedNav, {
      props: { visible: null as unknown as undefined, defaultVisible: true },
    })
    const trigger = wrapper.get(triggerSelector)
    expect(trigger.attributes('aria-expanded')).toBe('true')
    await wrapper.setProps({ defaultVisible: false })
    expect(trigger.attributes('aria-expanded')).toBe('true')
    await trigger.trigger('click')
    expect(trigger.attributes('aria-expanded')).toBe('false')
    expect(wrapper.find(listSelector).exists()).toBe(false)
  })

  it('requests controlled changes in order without adopting them when the parent refuses', async () => {
    const changes: Array<[string, boolean]> = []
    const wrapper = mount(VFixedNav, {
      props: {
        'visible': false,
        'defaultVisible': true,
        'activeText': 'Quick links',
        'position': 'left',
        'onUpdate:visible': (value: boolean) => changes.push(['update:visible', value]),
        'onVisibleChange': (value: boolean) => changes.push(['visibleChange', value]),
      },
    })
    const trigger = wrapper.get(triggerSelector)
    expect(trigger.text()).toBe('Quick links')
    expect(wrapper.attributes('data-position')).toBe('left')
    expect(trigger.attributes('aria-expanded')).toBe('false')
    await trigger.trigger('click')
    expect(wrapper.find(listSelector).exists()).toBe(false)
    expect(trigger.attributes('aria-expanded')).toBe('false')

    await wrapper.setProps({ visible: true })
    expect(wrapper.get(listSelector).attributes('aria-label')).toBe('Quick links')
    await trigger.trigger('click')
    expect(trigger.attributes('aria-expanded')).toBe('true')
    expect(wrapper.attributes('data-visible')).toBe('true')
    expect(changes).toEqual([
      ['update:visible', true],
      ['visibleChange', true],
      ['update:visible', false],
      ['visibleChange', false],
    ])
  })

  it('preserves zero and string badges and selects with one tuple without closing', async () => {
    const navList: FixedNavItem[] = [
      { id: 'home', text: 'Home' },
      { id: 'inbox', text: 'Inbox', icon: '!', num: 0 },
      { id: 'alerts', text: 'Alerts', num: '99+' },
    ]
    const wrapper = mount(VFixedNav, { props: { defaultVisible: true, navList } })
    const [home, inbox, alerts] = wrapper.findAll('button.varo-fixed-nav__item')
    expect(home.find('.varo-fixed-nav__badge').exists()).toBe(false)
    expect(inbox.get('.varo-fixed-nav__badge').text()).toBe('0')
    expect(inbox.get('.varo-fixed-nav__icon').attributes('aria-hidden')).toBe('true')
    expect(inbox.attributes('aria-label')).toBe('Inbox 0')
    expect(alerts.get('.varo-fixed-nav__badge').text()).toBe('99+')
    expect(alerts.attributes('aria-label')).toBe('Alerts 99+')

    await inbox.trigger('click')
    expect(wrapper.emitted('select')).toEqual([[[navList[1], 1]]])
    expect(wrapper.get(triggerSelector).attributes('aria-expanded')).toBe('true')
    expect(wrapper.emitted('update:visible')).toBeUndefined()
    expect(wrapper.emitted('visibleChange')).toBeUndefined()
  })
  it.each(staleRowCases)('ignores a queued tap after $name', async ({ items, update }) => {
    const navList = reactive(items.map(item => ({ ...item })))
    const wrapper = mount(VFixedNav, { props: { defaultVisible: true, navList } })
    const previousRow = wrapper.get<HTMLButtonElement>(firstRowSelector)

    update(navList)
    // The host can still dispatch a tap from the old rendered row before it repaints.
    previousRow.element.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(wrapper.emitted('select')).toBeUndefined()

    await nextTick()
    await wrapper.get(firstRowSelector).trigger('click')
    expect(wrapper.emitted('select')).toEqual([[[navList[0], 0]]])
  })
})

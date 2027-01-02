// @vitest-environment node
import { act } from 'react'
import { expect, it, vi } from 'vitest'
import { VMap } from '../src'
import { mount } from './host'

it('forwards native map data and events without requesting current location by default', () => {
  const onMarkerTap = vi.fn()
  const onPointTap = vi.fn()
  const onRegionChange = vi.fn()
  const center = { latitude: 0, longitude: 0 }
  const markers = [{ ...center, id: 0, iconPath: '/pin.png' }]
  const props = { ...center, markers, onMarkerTap, onPointTap, onRegionChange, minScale: 4, maxScale: 15, scale: 30 }
  const page = mount(<VMap {...props} mapId="meeting" />)
  const old = page.nodes()[0]
  expect(old.p?.value).toMatchObject({ ...center, markers, scale: 15, showLocation: false })
  const tap = (sid: string, type: string) => page.root.dispatchEvent({ type, currentTarget: { dataset: { sid } }, detail: { markerId: 0 } })
  tap(old.sid, 'begin')
  tap(old.sid, 'end')
  expect(onRegionChange.mock.calls.map(([event]) => event.type)).toEqual(['begin', 'end'])
  tap(old.sid, 'markertap')
  expect(onMarkerTap).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ detail: { markerId: 0 } }))
  page.root.render(<VMap {...props} mapId="station" showLocation />)
  expect(page.nodes()[0].p?.value).toMatchObject({ showLocation: true })
  tap(old.sid, 'poitap')
  expect(onPointTap).not.toHaveBeenCalled()
  tap(page.nodes()[0].sid, 'poitap')
  expect(onPointTap).toHaveBeenCalledOnce()
})

it.each([{ latitude: -91, longitude: 0 }, { latitude: 0, longitude: Infinity }])('rejects invalid map coordinates %o', (point) => {
  expect(() => act(() => { mount(<VMap mapId="test" {...point} />) })).toThrow(RangeError)
})

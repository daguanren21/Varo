// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { VaroRobotChatPlugin } from '../src'
import { act, Activity, StrictMode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { VRobotChat, VRobotOperateCard } from '../src'
import { mount } from './host'

function installRobot() {
  const controller = { send: vi.fn(), backHome: vi.fn(), inputVoiceStart: vi.fn(), inputVoiceEnd: vi.fn() }
  const init = vi.fn<VaroRobotChatPlugin['init']>()
  const plugin: VaroRobotChatPlugin = { init, getChatComponent: () => controller }
  const load = vi.fn<(name: string) => VaroRobotChatPlugin>(() => plugin)
  vi.stubGlobal('requirePlugin', load)
  return { controller, init, load }
}

function part(page: { nodes: () => SerializedHostNode[] }, name: string) {
  const child = page.nodes()[0].cn?.find(node => node.cl?.split(' ').includes(name))
  if (!child) { throw new Error(`Missing ${name}`) }
  return child
}

afterEach(() => { vi.unstubAllGlobals() })

describe('WeChat React robot chat', () => {
  it('initializes once for equivalent inline options, keeps credentials off the host, and forwards native events', async () => {
    const { init, load } = installRobot()
    const onQueryCallback = vi.fn()
    const onBackHome = vi.fn()
    const onError = vi.fn()
    const before = vi.fn()
    const ready = vi.fn()
    const render = (onReady: () => void, ariaLabel: string) => (
      <StrictMode>
        <VRobotChat
          id="support"
          className="service"
          ariaLabel={ariaLabel}
          loadingText="Connecting"
          options={{ appid: ' private-robot ', openid: 'private-user', guideList: [{ title: 'private-guide' }], history: true }}
          onReady={onReady}
          onError={onError}
          onQueryCallback={onQueryCallback}
          onBackHome={onBackHome}
        />
      </StrictMode>
    )
    const page = mount(render(before, 'First'))
    expect(part(page, 'varo-robot-chat__loading').cn![0].v).toBe('Connecting')
    expect(JSON.stringify(page.nodes())).not.toContain('private-')
    await vi.waitFor(() => expect(init).toHaveBeenCalledOnce())
    expect(load).toHaveBeenCalledExactlyOnceWith('varoRobot')
    const [request] = init.mock.calls[0]
    expect(request).toMatchObject({ appid: 'private-robot', openid: 'private-user', operateCardHeight: 72, history: true })
    page.root.render(render(ready, 'Support'))
    request.success()
    request.success()
    request.fail(new Error('late failure'))
    await vi.waitFor(() => expect(page.nodes()[0].nn).toBe('varo-robot-chat'))
    expect(ready).toHaveBeenCalledOnce()
    expect(before).not.toHaveBeenCalled()
    expect(onError).not.toHaveBeenCalled()
    const chat = page.nodes()[0]
    expect(chat.cl).toContain('service')
    expect(chat.p).toEqual({ id: 'support', value: { ariaLabel: 'Support' } })
    expect(JSON.stringify(page.nodes())).not.toContain('private-')
    page.root.render(render(ready, 'Updated'))
    expect(page.nodes()[0].sid).toBe(chat.sid)
    expect(page.nodes()[0].p?.value).toEqual({ ariaLabel: 'Updated' })
    const detail = { query: '订单', answer: '处理中' }
    const currentTarget = { dataset: { sid: chat.sid } }
    page.root.dispatchEvent({ type: 'query-callback', currentTarget, detail })
    page.root.dispatchEvent({ type: 'back-home', currentTarget, detail: { source: 'card' } })
    expect(onQueryCallback).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ type: 'query-callback', detail }))
    expect(onBackHome).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ type: 'back-home', detail: { source: 'card' } }))
    expect(init).toHaveBeenCalledOnce()
  })

  it('keeps the first failure, retries once, and disconnects the previous host on option changes', async () => {
    const { init } = installRobot()
    const props = { onReady: vi.fn(), onError: vi.fn(), onBackHome: vi.fn(), retryText: 'Again', errorText: 'Unavailable' }
    const options = { appid: 'robot', operateCardHeight: 84, guideList: [{ title: 'Shipping' }] }
    const page = mount(<VRobotChat {...props} options={options} />)
    await vi.waitFor(() => expect(init).toHaveBeenCalledOnce())
    const error = { code: 13 }
    const [first] = init.mock.calls[0]
    first.fail(error)
    first.fail(new Error('duplicate'))
    first.success()
    await vi.waitFor(() => expect(part(page, 'varo-robot-chat__error').cn![0].v).toBe('Unavailable'))
    expect(props.onError).toHaveBeenCalledOnce()
    expect(props.onError.mock.calls[0][0]).toBe(error)
    const retry = part(page, 'varo-robot-chat__retry')
    expect(JSON.stringify(retry.cn)).toContain('Again')
    page.dispatch(retry)
    page.dispatch(retry)
    await vi.waitFor(() => expect(init).toHaveBeenCalledTimes(2))
    first.success()
    expect(props.onReady).not.toHaveBeenCalled()
    const [second] = init.mock.calls[1]
    expect(second.operateCardHeight).toBe(84)
    second.success()
    await vi.waitFor(() => expect(page.nodes()[0].nn).toBe('varo-robot-chat'))
    const previous = page.nodes()[0]
    page.root.render(<VRobotChat {...props} options={{ ...options, guideList: [{ title: 'Returns' }] }} />)
    page.dispatch(previous, 'back-home')
    expect(props.onBackHome).not.toHaveBeenCalled()
    await vi.waitFor(() => expect(init).toHaveBeenCalledTimes(3))
    expect(init.mock.calls[2][0].guideList).toEqual([{ title: 'Returns' }])
    expect(props.onReady).toHaveBeenCalledOnce()
  })

  it('does not start a plugin session for a mount discarded before initialization', async () => {
    const { load } = installRobot()
    const page = mount(<VRobotChat options={{ appid: 'discarded' }} />)
    page.root.render(null)
    await Promise.resolve()
    expect(load).not.toHaveBeenCalled()
  })

  it('drops late success and failure after replacement and unmount', async () => {
    const { init } = installRobot()
    const props = { onReady: vi.fn(), onError: vi.fn() }
    const page = mount(<VRobotChat {...props} options={{ appid: 'first' }} />)
    await vi.waitFor(() => expect(init).toHaveBeenCalledOnce())
    page.root.render(<VRobotChat {...props} options={{ appid: 'second' }} />)
    await vi.waitFor(() => expect(init).toHaveBeenCalledTimes(2))
    init.mock.calls[0][0].success()
    await Promise.resolve()
    expect(part(page, 'varo-robot-chat__loading')).toBeDefined()
    page.root.render(null)
    init.mock.calls[1][0].fail(new Error('after unmount'))
    await Promise.resolve()
    expect(props.onReady).not.toHaveBeenCalled()
    expect(props.onError).not.toHaveBeenCalled()
  })

  it('reserves the singleton across roots until the active session is unmounted', async () => {
    const { init } = installRobot()
    const first = mount(<VRobotChat options={{ appid: 'first' }} />)
    const onError = vi.fn()
    const second = mount(<VRobotChat options={{ appid: 'second' }} onError={onError} />)
    await vi.waitFor(() => expect(part(second, 'varo-robot-chat__retry')).toBeDefined())
    expect(onError).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ message: expect.stringContaining('active session') }))
    expect(init).toHaveBeenCalledOnce()
    init.mock.calls[0][0].success()
    await vi.waitFor(() => expect(first.nodes()[0].nn).toBe('varo-robot-chat'))
    second.dispatch(part(second, 'varo-robot-chat__retry'))
    await vi.waitFor(() => expect(part(second, 'varo-robot-chat__retry')).toBeDefined())
    expect(init).toHaveBeenCalledOnce()
    first.root.render(null)
    second.dispatch(part(second, 'varo-robot-chat__retry'))
    await vi.waitFor(() => expect(init).toHaveBeenCalledTimes(2))
    expect(init.mock.calls[1][0].appid).toBe('second')
  })

  it('releases a hidden Activity, ignores its queued events and reconnects only after reacquiring the controller', async () => {
    const { init } = installRobot()
    const onBackHome = vi.fn()
    const onQueryCallback = vi.fn()
    const render = (mode: 'visible' | 'hidden') => (
      <Activity mode={mode}>
        <VRobotChat options={{ appid: 'first' }} onBackHome={onBackHome} onQueryCallback={onQueryCallback} />
      </Activity>
    )
    const first = mount(render('visible'))
    await vi.waitFor(() => expect(init).toHaveBeenCalledOnce())
    init.mock.calls[0][0].success()
    await vi.waitFor(() => expect(first.nodes()[0].nn).toBe('varo-robot-chat'))
    const stale = first.nodes()[0]
    first.root.render(render('hidden'))
    expect(first.nodes()[0].p?.hidden).toBe(true)
    const other = mount(<VRobotChat options={{ appid: 'second' }} />)
    await vi.waitFor(() => expect(init).toHaveBeenCalledTimes(2))
    first.dispatch(stale, 'back-home')
    first.dispatch(stale, 'query-callback')
    expect(onBackHome).not.toHaveBeenCalled()
    expect(onQueryCallback).not.toHaveBeenCalled()
    first.root.render(render('visible'))
    expect(first.nodes()[0].nn).toBe('view')
    await vi.waitFor(() => expect(part(first, 'varo-robot-chat__retry')).toBeDefined())
    other.root.render(null)
    first.dispatch(part(first, 'varo-robot-chat__retry'))
    await vi.waitFor(() => expect(init).toHaveBeenCalledTimes(3))
    init.mock.calls[2][0].success()
    await vi.waitFor(() => expect(first.nodes()[0].nn).toBe('varo-robot-chat'))
    first.dispatch(first.nodes()[0], 'back-home')
    expect(onBackHome).toHaveBeenCalledOnce()
  })

  it('rejects an empty robot ID before loading the plugin', () => {
    const { load } = installRobot()
    const page = mount(null)
    expect(() => act(() => { page.root.render(<VRobotChat options={{ appid: '  ' }} />) })).toThrow(/options.appid/)
    // Drain React's captured render error scope before asynchronous tests run.
    act(() => { page.root.render(null) })
    expect(load).not.toHaveBeenCalled()
  })

  it('reports an unavailable runtime and a synchronous plugin exception without creating a fake chat', async () => {
    vi.stubGlobal('requirePlugin', undefined)
    const onError = vi.fn()
    const page = mount(<VRobotChat options={{ appid: 'robot' }} onError={onError} />)
    await vi.waitFor(() => expect(part(page, 'varo-robot-chat__retry')).toBeDefined())
    expect(onError.mock.calls[0][0].message).toContain('requirePlugin')
    const denied = new Error('Access denied')
    const { init } = installRobot()
    init.mockImplementation(() => { throw denied })
    page.dispatch(part(page, 'varo-robot-chat__retry'))
    await vi.waitFor(() => expect(onError).toHaveBeenLastCalledWith(denied))
    expect(page.nodes()[0].nn).toBe('view')
  })
})

it('edits and replaces native card drafts, rejects blank sends, and routes send and back through the controller', () => {
  const { controller, load } = installRobot()
  const page = mount(<VRobotOperateCard focus height={40} inputText="   " />)
  const input = () => part(page, 'varo-robot-operate-card__input')
  const send = () => part(page, 'varo-robot-operate-card__send')
  expect(page.nodes()[0].st).toContain('min-height:56px')
  expect(input().nn).toBe('varo-text-input')
  expect(input().p?.value).toMatchObject({ focus: true, text: '   ', confirmType: 'send', ariaLabel: '对话内容' })
  expect(send().p?.disabled).toBe(true)
  page.dispatch(send())
  page.dispatch(input(), 'confirm', '   ')
  expect(load).not.toHaveBeenCalled()
  page.dispatch(input(), 'input', '  订单  ')
  page.root.render(<VRobotOperateCard height={80} inputing inputText="   " />)
  expect(input().p?.value).toMatchObject({ focus: false, text: '  订单  ' })
  expect(page.nodes()[0].st).toContain('min-height:80px')
  expect(send().p?.disabled).toBe(false)
  page.dispatch(send())
  expect(controller.send).toHaveBeenCalledExactlyOnceWith('订单')
  expect(input().p?.value).toMatchObject({ text: '' })
  expect(send().p?.disabled).toBe(true)
  page.root.render(<VRobotOperateCard inputText="Updated" />)
  expect(input().p?.value).toMatchObject({ text: 'Updated' })
  page.dispatch(input(), 'confirm', '  Updated question  ')
  expect(controller.send.mock.calls).toEqual([['订单'], ['Updated question']])
  expect(send().p?.disabled).toBe(true)
  page.dispatch(part(page, 'varo-robot-operate-card__back'))
  expect(controller.backHome).toHaveBeenCalledOnce()
  expect(load).toHaveBeenLastCalledWith('varoRobot')
})

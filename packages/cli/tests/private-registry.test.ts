// @vitest-environment node
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { exportRegistryItem, installRegistryItems, resolveRegistryItems } from '../src/index.ts'
import { registryFetch } from '../src/remote-registry.ts'

const root = 'https://registry.example.test/team/private'
const document = `${root}/entry.json`
const registryToken = 'fixture.Token_~+-/=='

function intercept(routes: Record<string, Response> = {}) {
  const requests: Request[] = []
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    const request = new Request(url, init)
    requests.push(request)
    return routes[request.url] ?? new Response(null, { status: 404 })
  })
  return requests
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('private registry transport', () => {
  it('authenticates native manifests and source bytes without persisting credentials in the plan', async () => {
    const manifest = `${root}/components/entry/registry.json`
    const source = `${root}/components/entry/h5.ts`
    const requests = intercept({
      [manifest]: Response.json({
        name: 'entry',
        type: 'component',
        title: 'Entry',
        description: 'Private entry',
        docs: '/components/entry',
        targets: ['h5'],
        registryDependencies: [],
        files: [{ target: 'h5', from: 'registry/components/entry/h5.ts', to: 'src/entry.ts' }],
      }),
      [source]: new Response('export const entry = 1\n'),
    })
    const projectRoot = mkdtempSync(join(tmpdir(), 'varo-private-'))
    try {
      const plan = await installRegistryItems(['entry'], { registryRoot: root, registryToken, projectRoot, target: 'h5' })
      expect(readFileSync(join(projectRoot, 'src/entry.ts'), 'utf8')).toBe('export const entry = 1\n')
      expect(JSON.stringify(plan)).not.toContain(registryToken)
      expect(requests.map(request => request.url)).toEqual([manifest, source])
      for (const request of requests) {
        expect(request.headers.get('authorization')).toBe(`Bearer ${registryToken}`)
      }
    }
    finally {
      rmSync(projectRoot, { force: true, recursive: true })
    }
  })

  it('rechecks destination parents if the source download took place after preflight', async () => {
    const projectRoot = mkdtempSync(join(tmpdir(), 'varo-link-'))
    const outside = join(projectRoot, 'outside')
    mkdirSync(outside)
    vi.stubGlobal('fetch', async (url: string) => {
      if (url === document) {
        return Response.json({
          name: 'entry',
          type: 'registry:file',
          files: [{ path: 'entry.ts', type: 'registry:file', target: '~/src/entry.ts' }],
        })
      }
      symlinkSync(outside, join(projectRoot, 'src'), 'dir')
      return new Response('export const entry = 1')
    })
    try {
      await expect(installRegistryItems(['entry'], { registryRoot: document, registryToken, projectRoot, force: true })).rejects.toThrow(/symbolic link/)
      expect(readdirSync(outside)).toEqual([])
    }
    finally { rmSync(projectRoot, { recursive: true, force: true }) }
  })

  it('scopes standard sibling and URL dependencies and their files to the document directory', async () => {
    const sibling = `${root}/helper.json`
    const nested = `${root}/nested/lib.json`
    const source = `${root}/nested/lib%20source.ts`
    const requests = intercept({
      [document]: Response.json({ name: 'entry', type: 'registry:block', registryDependencies: ['helper'] }),
      [sibling]: Response.json({ name: 'helper', type: 'registry:item', registryDependencies: [nested] }),
      [nested]: Response.json({
        name: 'lib',
        type: 'registry:file',
        files: [{ path: 'lib source.ts', type: 'registry:file', target: '~/src/lib.ts' }],
      }),
      [source]: new Response('export const lib = 2\n'),
    })
    const item = await exportRegistryItem('entry', { registryRoot: document, registryToken })
    expect(item.files.map(file => file.content)).toEqual(['export const lib = 2\n'])
    expect(JSON.stringify(item)).not.toContain(registryToken)
    expect(requests.map(request => request.url)).toEqual([document, sibling, nested, source])
    for (const request of requests) {
      expect(request.headers.get('authorization')).toBe(`Bearer ${registryToken}`)
    }
  })

  it('keeps private and anonymous resolutions independent, even on the same host', async () => {
    const anonymous = registryFetch(root)
    const authenticated = registryFetch(root, registryToken)
    const publicFile = 'https://registry.example.test/public/file.ts'
    const requests = intercept({ [publicFile]: new Response('public'), [document]: new Response('private') })
    await Promise.all([authenticated(document), anonymous(publicFile)])
    expect(requests.map(request => request.headers.get('authorization'))).toEqual([`Bearer ${registryToken}`, null])
  })

  it('refuses missing, local, insecure and unsafe roots before any request without quoting credentials', async () => {
    const requests = intercept()
    for (const registryRoot of [
      undefined,
      './registry',
      'http://registry.example.test/private',
      `https://${registryToken.split('/')[0]}@registry.example.test/private`,
      `${root}?token=${registryToken}`,
      `${root}#${registryToken}`,
      `${root}/%2e%2e`,
      `${root}/bad%`,
      `${root}/.. `,
      `${root}/%2e%2e `,
    ]) {
      const result = resolveRegistryItems(['entry'], { registryRoot, registryToken })
      await expect(result).rejects.toThrow(/registry|HTTPS/i)
      await expect(result).rejects.not.toThrow('fixture.Token')
    }
    expect(requests).toEqual([])
  })

  it('rejects empty or invalid bearer values without quoting them', async () => {
    const requests = intercept()
    for (const token of ['', ' ', `${registryToken}\r\nInjected: yes`, 'fixture.Token\0', 'fixture.Token\x7F', 'fixture.Token invalid']) {
      const result = resolveRegistryItems(['entry'], { registryRoot: root, registryToken: token })
      await expect(result).rejects.toThrow(/token/i)
      await expect(result).rejects.not.toThrow('fixture.Token')
    }
    expect(requests).toEqual([])
  })

  it.each([
    'https://other.example.test/team/private/lib.json',
    'https://registry.example.test:8443/team/private/lib.json',
    `${root}-other/lib.json`,
    `${root}/sub/%2e%2E/lib.json`,
    `${root}/%2f..%2flib.json`,
    `${root}/..%5clib.json`,
    `${root}/%252e%252e/lib.json`,
  ])('never requests an out-of-scope or ambiguous dependency: %s', async (dependency) => {
    const requests = intercept({
      [document]: Response.json({ name: 'entry', type: 'registry:block', registryDependencies: [dependency] }),
    })
    await expect(resolveRegistryItems(['entry'], { registryRoot: document, registryToken })).rejects.toThrow(/outside|unsafe/i)
    expect(requests.map(request => request.url)).toEqual([document])
  })

  it('rejects a nested escape in a standard file path before downloading the file', async () => {
    const requests = intercept({
      [document]: Response.json({
        name: 'entry',
        type: 'registry:file',
        files: [{ path: '%2e%2e/private.ts', type: 'registry:file', target: '~/src/lib.ts' }],
      }),
    })
    await expect(exportRegistryItem('entry', { registryRoot: document, registryToken })).rejects.toThrow(/unsafe/i)
    expect(requests.map(request => request.url)).toEqual([document])
  })

  it('does not follow redirects or reveal the response location', async () => {
    const requests = intercept({ [document]: Response.redirect(`https://other.example.test/?token=${registryToken}`, 307) })
    const result = resolveRegistryItems(['entry'], { registryRoot: document, registryToken })
    await expect(result).rejects.toThrow(/HTTP 307/)
    await expect(result).rejects.not.toThrow(registryToken)
    expect(requests.map(request => [request.url, request.redirect])).toEqual([[document, 'manual']])
  })

  it('does not surface transport exceptions containing authorization headers', async () => {
    vi.stubGlobal('fetch', async () => { throw new Error(`Authorization: Bearer ${registryToken}`) })
    const result = resolveRegistryItems(['entry'], { registryRoot: document, registryToken })
    await expect(result).rejects.toThrow(/failed to fetch/i)
    await expect(result).rejects.not.toThrow(registryToken)
    await expect(result).rejects.not.toHaveProperty('cause')
  })
})

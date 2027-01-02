import { Buffer } from 'node:buffer'

const maximumResponseBytes = 10 * 1024 * 1024

export function getRemoteRegistryRoot(root: string): URL | undefined {
  // A drive-letter path is local; other explicit schemes must be HTTP(S).
  if (!/^[a-z][a-z\d+.-]*:/i.test(root) || /^[a-z]:[\\/]/i.test(root)) { return }
  const url = new URL(root)
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('Remote registry must use HTTP or HTTPS')
  }
  if (url.username || url.password || url.search || url.hash) {
    throw new Error('Registry URL must not contain credentials, query parameters, or a fragment')
  }
  if (!url.pathname.endsWith('/')) { url.pathname += '/' }
  return url
}

export function registryUrl(root: URL, path: string): string {
  // Manifest paths are validated before use. Encode literal URL delimiters in file names.
  return new URL(path.split('/').map(encodeURIComponent).join('/'), root).href
}

function privateRegistryUrl(value: string): URL {
  const url = URL.parse(value)
  if (!url || value.trim() !== value || !/^https:\/\/[^/@\\\s]+(?:\/|$)/i.test(value) || /[?#\\\p{Cc}]/u.test(value)) {
    throw new Error('A registry token requires an HTTPS registry URL without credentials, query parameters, or a fragment')
  }

  // Check the original path: URL parsing folds dot segments, including encoded ones.
  for (const segment of value.slice('https://'.length).split('/')) {
    let decoded: string
    try {
      decoded = decodeURIComponent(segment)
    }
    catch {
      throw new Error('Invalid private registry URL encoding')
    }
    if (/^\.{1,2}(?:;|$)/.test(decoded) || /[/\\%?#\p{Cc}]/u.test(decoded)) {
      throw new Error('Unsafe private registry URL path')
    }
  }
  return url
}

export function registryFetch(registryRoot: string, token?: string): typeof fetchRegistryFile {
  if (token === undefined) { return fetchRegistryFile }
  if (typeof token !== 'string' || !/^[\w.~+/-]+=*$/.test(token)) {
    throw new Error('Invalid registry bearer token')
  }

  const root = privateRegistryUrl(registryRoot)
  const prefix = root.pathname.endsWith('.json')
    ? new URL('.', root).pathname
    : root.pathname.endsWith('/') ? root.pathname : `${root.pathname}/`
  const headers = { Authorization: `Bearer ${token}` }
  return async (value) => {
    const url = privateRegistryUrl(value)
    if (url.origin !== root.origin || !url.pathname.startsWith(prefix)) {
      throw new Error('Private registry request is outside the selected registry root')
    }
    try {
      return await requestRegistryFile(url.href, headers)
    }
    catch (error) {
      // Only our own diagnostics are safe: transport errors can include request headers.
      if (error instanceof RegistryResponseError) { throw error }
      throw new Error('Failed to fetch private registry file')
    }
  }
}

class RegistryResponseError extends Error {}

export function fetchRegistryFile(url: string): Promise<Buffer> {
  return requestRegistryFile(url)
}

async function requestRegistryFile(url: string, headers?: HeadersInit): Promise<Buffer> {
  const response = await fetch(url, {
    headers,
    redirect: 'manual',
    signal: AbortSignal.timeout(30_000),
  })
  if (!response.ok || !response.body) {
    await response.body?.cancel()
    const label = headers ? 'private registry file' : `registry file ${url}`
    throw new RegistryResponseError(`Failed to fetch ${label}: HTTP ${response.status}; redirects are not followed`)
  }

  const reader = response.body.getReader()
  const chunks: Uint8Array[] = []
  let length = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) { break }
      length += value.byteLength
      if (length > maximumResponseBytes) {
        throw new RegistryResponseError(`Registry response exceeds 10 MiB${headers ? '' : `: ${url}`}`)
      }
      chunks.push(value)
    }
  }
  finally {
    await reader.cancel()
    reader.releaseLock()
  }
  return Buffer.concat(chunks, length)
}

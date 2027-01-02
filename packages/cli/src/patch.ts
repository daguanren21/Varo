import { Buffer, isUtf8 } from 'node:buffer'
import { createTwoFilesPatch, FILE_HEADERS_ONLY } from 'diff'

const maximumFileBytes = 256 * 1024
const maximumPatchBytes = 64 * 1024
const terminalControls = /[\p{Cc}\p{Bidi_Control}\u2028\u2029]/gu

function escapeControl(char: string): string {
  if (char === '\r') { return '\\r' }
  if (char === '\n') { return '\\n' }
  if (char === '\t') { return '\\t' }
  return `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`
}

export function terminalText(value: string): string {
  return value.replace(terminalControls, escapeControl)
}

function isBinary(bytes: Buffer): boolean {
  return bytes.includes(0) || !isUtf8(bytes)
}

export function previewPatch(path: string, local: Buffer | undefined, incoming: Buffer): { patch?: string, summary?: string } {
  if (local?.equals(incoming)) { return {} }
  const localSize = local?.length ?? 0
  function omitted(reason: string) {
    return { summary: `Diff omitted: ${reason} (bytes: ${localSize} -> ${incoming.length})` }
  }

  if (localSize > maximumFileBytes || incoming.length > maximumFileBytes) { return omitted('file too large') }
  if ((local && isBinary(local)) || isBinary(incoming)) { return omitted('binary or invalid UTF-8') }
  if (path.length > maximumPatchBytes) { return omitted('patch too large') }

  const name = terminalText(path)
  const diff = createTwoFilesPatch(
    local ? `a/${name}` : '/dev/null',
    `b/${name}`,
    local?.toString('utf8') ?? '',
    incoming.toString('utf8'),
    undefined,
    undefined,
    { headerOptions: FILE_HEADERS_ONLY, context: 3, maxEditLength: 1024, timeout: 100 },
  )
  if (diff === undefined) { return omitted('edit or time limit exceeded') }
  if (diff.length > maximumPatchBytes) { return omitted('patch too large') }

  // Diff the original lines first so escaping controls cannot hide a change.
  const patch = diff.replace(terminalControls, char => char === '\n' || char === '\t' ? char : escapeControl(char))
  if (Buffer.byteLength(patch) > maximumPatchBytes) { return omitted('patch too large') }
  return { patch }
}

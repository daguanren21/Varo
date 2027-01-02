// @vitest-environment node
import { Buffer } from 'node:buffer'
import { describe, expect, it } from 'vitest'
import { previewPatch, terminalText } from '../src/patch.ts'

describe('registry patch preview', () => {
  it('shows additions from /dev/null and distinguishes a missing final newline', () => {
    const text = Buffer.from('hello')
    expect(previewPatch('file', undefined, text).patch).toBe(
      '--- /dev/null\n+++ b/file\n@@ -0,0 +1,1 @@\n+hello\n\\ No newline at end of file\n',
    )
    expect(previewPatch('file', text, Buffer.from('hello\n')).patch).toContain(
      '-hello\n\\ No newline at end of file\n+hello\n',
    )
    expect(previewPatch('file', text, Buffer.from('hello'))).toEqual({})
  })

  it('preserves context, tabs and trailing spaces and makes CRLF changes visible', () => {
    const local = Buffer.from('before\n\tline \r\nafter\n')
    const incoming = Buffer.from('before\n\tline\nafter\n')
    expect(previewPatch('file', local, incoming).patch).toBe(
      '--- a/file\n+++ b/file\n@@ -1,3 +1,3 @@\n before\n-\tline \\r\n+\tline\n after\n',
    )
  })

  it('keeps hostile names on one line and escapes terminal controls in hunks', () => {
    const name = 'x\n--- forged\t\u202Ey'
    expect(terminalText(name)).toBe('x\\n--- forged\\t\\u202ey')
    const { patch } = previewPatch(name, undefined, Buffer.from('a\r\x1B[2J\u009B31m\u2028b\n'))
    expect(patch).toContain('+++ b/x\\n--- forged\\t\\u202ey\n')
    expect(patch).toContain('+a\\r\\u001b[2J\\u009b31m\\u2028b\n')
  })

  it('withholds both sides when either contains NUL or invalid UTF-8', () => {
    const text = Buffer.from('secret')
    expect(previewPatch('file', Buffer.from('a\0b'), text)).toEqual({
      summary: 'Diff omitted: binary or invalid UTF-8 (bytes: 3 -> 6)',
    })
    expect(previewPatch('file', text, Buffer.from([0xFF]))).toEqual({
      summary: 'Diff omitted: binary or invalid UTF-8 (bytes: 6 -> 1)',
    })
  })

  it('summarizes excessive input, edit distance and rendered byte size without partial content', () => {
    expect(previewPatch('file', undefined, Buffer.alloc(1024 * 1024, 'a'))).toEqual({
      summary: expect.stringMatching(/file too large.*bytes: 0 -> 1048576/),
    })
    expect(previewPatch('file', undefined, Buffer.from('line\n'.repeat(5000)))).toEqual({
      summary: expect.stringMatching(/edit.*bytes: 0 -> 25000/),
    })
    expect(previewPatch('file', undefined, Buffer.from('\x1B'.repeat(12000)))).toEqual({
      summary: expect.stringMatching(/patch too large.*bytes: 0 -> 12000/),
    })
  })
})

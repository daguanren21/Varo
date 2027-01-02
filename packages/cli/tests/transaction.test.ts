import type * as FileSystem from '../src/file-system.ts'
import type { FileWrite } from '../src/transaction.ts'
import { Buffer } from 'node:buffer'
import {
  chmodSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { rename as moveFile, open as openFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { open, rename } from '../src/file-system.ts'
import { commitFiles } from '../src/transaction.ts'

// Introduce filesystem changes at the actual asynchronous boundaries.
vi.mock('../src/file-system.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof FileSystem>()
  return { ...actual, open: vi.fn(actual.open), rename: vi.fn(actual.rename) }
})

let root: string
let src: string

beforeEach(() => {
  root = realpathSync(mkdtempSync(join(tmpdir(), 'varo-transaction-')))
  src = join(root, 'src')
  mkdirSync(src)
})

afterEach(() => {
  vi.resetAllMocks()
  rmSync(root, { force: true, recursive: true })
})

function plan(to: string, next: string, original?: string): FileWrite {
  const targetPath = join(root, to)
  const previous = original === undefined ? undefined : Buffer.from(original)
  if (previous) { writeFileSync(targetPath, previous) }
  return { targetPath, to, previous, sourceBytes: Buffer.from(next) }
}

function backupIn(directory: string) {
  const backups = readdirSync(directory).filter(name => name.startsWith('.varo-backup-'))
  expect(backups).toHaveLength(1)
  return join(directory, backups[0]!)
}

describe('registry write transaction', () => {
  it.skipIf(process.platform === 'win32')('retains access bits and removes backups after success', async () => {
    const source = plan('src/button.ts', 'replacement', 'original')
    chmodSync(source.targetPath, 0o770)
    await expect(commitFiles(root, [source])).resolves.toEqual([])
    expect(lstatSync(source.targetPath).mode & 0o777).toBe(0o770)
    expect(readFileSync(source.targetPath, 'utf8')).toBe('replacement')
    expect(readdirSync(src)).toEqual(['button.ts'])
  })

  it('refuses a changed destination even when the new bytes have the same length', async () => {
    const source = plan('src/button.ts', 'replacement', 'base')
    writeFileSync(source.targetPath, 'edit')
    await expect(commitFiles(root, [source])).rejects.toThrow(/changed.*src\/button.ts/)
    expect(readFileSync(source.targetPath, 'utf8')).toBe('edit')
    expect(readdirSync(src)).toEqual(['button.ts'])
  })

  it('does not follow a symlink with matching contents', async () => {
    const source = plan('src/button.ts', 'replacement', 'base')
    const original = join(root, 'original')
    renameSync(source.targetPath, original)
    symlinkSync(original, source.targetPath)
    await expect(commitFiles(root, [source])).rejects.toThrow(/regular file/)
    expect(lstatSync(source.targetPath).isSymbolicLink()).toBe(true)
    expect(readFileSync(original, 'utf8')).toBe('base')
  })

  it('restores a newer edit caught by inspecting the moved original', async () => {
    const source = plan('src/button.ts', 'replacement', 'base')
    vi.mocked(rename).mockImplementationOnce(async (from, to) => {
      writeFileSync(from, 'edit')
      await moveFile(from, to)
    })
    await expect(commitFiles(root, [source])).rejects.toThrow(/changed.*src\/button.ts/)
    expect(readFileSync(source.targetPath, 'utf8')).toBe('edit')
    expect(readdirSync(src)).toEqual(['button.ts'])
  })

  it('rolls back replacements and new directories when the lock appears late', async () => {
    const source = plan('src/button.ts', 'replacement', 'base')
    const added = plan('src/new/nested/helper.ts', 'new helper')
    const lock = plan('varo.lock.json', 'new lock')
    vi.mocked(open).mockImplementation(async (path, flags, mode) => {
      if (path === lock.targetPath) { writeFileSync(path, 'racing lock') }
      return openFile(path, flags, mode)
    })
    await expect(commitFiles(root, [source, added, lock])).rejects.toMatchObject({ code: 'EEXIST' })
    expect(readFileSync(lock.targetPath, 'utf8')).toBe('racing lock')
    expect(readFileSync(source.targetPath, 'utf8')).toBe('base')
    expect(readdirSync(src)).toEqual(['button.ts'])
  })

  it('restores both originals after a partial write to the existing lock', async () => {
    const source = plan('src/button.ts', 'replacement', 'base')
    const lock = plan('varo.lock.json', 'new lock', 'old lock')
    vi.mocked(open).mockImplementation(async (path, flags, mode) => {
      const handle = await openFile(path, flags, mode)
      if (path === lock.targetPath) {
        vi.spyOn(handle, 'writeFile').mockImplementationOnce(async () => {
          await handle.write('new')
          throw new Error('Interrupted lock write')
        })
      }
      return handle
    })
    await expect(commitFiles(root, [source, lock])).rejects.toThrow('Interrupted lock write')
    expect(readFileSync(lock.targetPath, 'utf8')).toBe('old lock')
    expect(readFileSync(source.targetPath, 'utf8')).toBe('base')
    expect(readdirSync(src)).toEqual(['button.ts'])
    expect(readdirSync(root).sort()).toEqual(['src', 'varo.lock.json'])
  })

  it('does not restore over a racing destination, even a dangling symlink', async () => {
    const source = plan('src/button.ts', 'replacement', 'base')
    vi.mocked(rename).mockImplementationOnce(async (from, to) => {
      await moveFile(from, to)
      symlinkSync('missing', from)
    })
    await expect(commitFiles(root, [source])).rejects.toThrow(/recovery data preserved at .*\.varo-backup-/)
    expect(lstatSync(source.targetPath).isSymbolicLink()).toBe(true)
    expect(readFileSync(backupIn(src), 'utf8')).toBe('base')
  })

  it.each(['edited', 'replaced'])('keeps a file %s by someone else before rollback', async (action) => {
    const source = plan('src/button.ts', 'next', 'base')
    const lock = plan('varo.lock.json', 'new lock')
    vi.mocked(open).mockImplementation(async (path, flags, mode) => {
      if (path === lock.targetPath) {
        if (action === 'edited') {
          writeFileSync(source.targetPath, 'mine')
        }
        else {
          const copy = join(root, 'copy')
          writeFileSync(copy, 'next')
          renameSync(copy, source.targetPath)
        }
        writeFileSync(path, 'racing lock')
      }
      return openFile(path, flags, mode)
    })
    await expect(commitFiles(root, [source, lock])).rejects.toThrow(/recovery data preserved at .*\.varo-backup-/)
    expect(readFileSync(source.targetPath, 'utf8')).toBe(action === 'edited' ? 'mine' : 'next')
    expect(readFileSync(backupIn(src), 'utf8')).toBe('base')
  })

  it('keeps a directory substituted for one created by the transaction', async () => {
    const added = plan('src/new/button.ts', 'replacement')
    const lock = plan('varo.lock.json', 'new lock')
    const directory = join(src, 'new')
    const moved = join(root, 'moved')
    vi.mocked(open).mockImplementation(async (path, flags, mode) => {
      if (path === lock.targetPath) {
        renameSync(directory, moved)
        mkdirSync(directory)
        writeFileSync(path, 'racing lock')
      }
      return openFile(path, flags, mode)
    })
    await expect(commitFiles(root, [added, lock])).rejects.toThrow(/rollback was incomplete/)
    expect(readdirSync(directory)).toEqual([])
    expect(readFileSync(join(moved, 'button.ts'), 'utf8')).toBe('replacement')
  })

  it('stops before writing when an opened file’s parent is redirected', async () => {
    const source = plan('src/button.ts', 'replacement', 'base')
    const held = join(root, 'held')
    const other = join(root, 'other')
    mkdirSync(other)
    writeFileSync(join(other, 'button.ts'), 'untouched')
    vi.mocked(open).mockImplementationOnce(async (path, flags, mode) => {
      const handle = await openFile(path, flags, mode)
      renameSync(src, held)
      symlinkSync(other, src, 'dir')
      return handle
    })
    await expect(commitFiles(root, [source])).rejects.toThrow(/rollback was incomplete/)
    expect(readFileSync(join(other, 'button.ts'), 'utf8')).toBe('untouched')
    expect(readFileSync(join(held, 'button.ts'), 'utf8')).toBe('')
    expect(readFileSync(backupIn(held), 'utf8')).toBe('base')
  })
})

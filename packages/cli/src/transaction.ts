import type { Buffer } from 'node:buffer'
import type { Stats } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { existsSync, fchmodSync, fstatSync, linkSync, lstatSync, readFileSync, realpathSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { mkdir, open, rename, rm, rmdir } from './file-system.ts'

export interface FileWrite {
  targetPath: string
  sourceBytes: Buffer
  previous: Buffer | undefined
  to: string
}

interface FileChange {
  write: FileWrite
  backup?: { path: string, file: Stats }
  created?: { file: Stats, bytes: Buffer }
}

// A download can outlive the destination check. Revalidate at every destructive
// boundary, including recovery, rather than following a redirected parent.
export function checkDirectory(directory: string): void {
  if (realpathSync(directory) !== directory) {
    throw new Error(`Project directory changed or contains a symbolic link: ${directory}`)
  }
}

function checkPrevious(path: string, file: Stats, previous: Buffer, to: string) {
  if (!file.isFile()) { throw new Error(`Registry target must be a regular file: ${to}`) }
  if (file.size !== previous.length || !readFileSync(path).equals(previous)) {
    throw new Error(`Registry target changed during installation: ${to}`)
  }
}

function checkSnapshot(path: string, file: Stats) {
  const current = lstatSync(path)
  if (!current.isFile() || current.dev !== file.dev || current.ino !== file.ino
    || current.size !== file.size || current.mode !== file.mode || current.mtimeMs !== file.mtimeMs) {
    throw new Error(`Registry file changed during installation: ${path}`)
  }
}

async function replaceFile(change: FileChange) {
  const { targetPath, sourceBytes, previous, to } = change.write
  const directory = dirname(targetPath)
  checkDirectory(directory)
  let mode: number | undefined
  if (previous !== undefined) {
    const file = lstatSync(targetPath)
    checkPrevious(targetPath, file, previous, to)
    const path = resolve(directory, `.varo-backup-${randomUUID()}`)
    await rename(targetPath, path)
    change.backup = { path, file }
    checkDirectory(directory)
    // The rename may have picked up a newer edit than the one we checked.
    change.backup.file = lstatSync(path)
    checkPrevious(path, change.backup.file, previous, to)
    mode = change.backup.file.mode & 0o777
  }

  const handle = await open(targetPath, 'wx', mode)
  try {
    const opened = fstatSync(handle.fd)
    if (opened.size !== 0) { throw new Error(`Registry target changed during installation: ${to}`) }
    let complete = false
    try {
      checkDirectory(directory)
      // Keep the original access bits even when the current umask is stricter.
      if (mode !== undefined && (opened.mode & 0o777) !== mode) { fchmodSync(handle.fd, mode) }
      await handle.writeFile(sourceBytes)
      complete = true
    }
    finally {
      // Snapshot the descriptor, not a path that could now name someone else's file.
      const file = fstatSync(handle.fd)
      change.created = { file, bytes: complete ? sourceBytes : sourceBytes.subarray(0, file.size) }
    }
    if (change.created.file.size !== sourceBytes.length) {
      throw new Error(`Registry target changed during installation: ${to}`)
    }
  }
  finally {
    await handle.close()
  }
}

async function rollbackFile(change: FileChange) {
  const { targetPath } = change.write
  const { created, backup } = change
  if (created) {
    checkDirectory(dirname(targetPath))
    checkSnapshot(targetPath, created.file)
    if (!readFileSync(targetPath).equals(created.bytes)) {
      throw new Error(`Cannot remove changed registry file: ${targetPath}`)
    }
    await rm(targetPath, { force: true })
    change.created = undefined
  }
  if (!backup) { return }

  checkDirectory(dirname(backup.path))
  checkSnapshot(backup.path, backup.file)
  // Unlike rename, linking the original back can never replace a racing entry,
  // including a dangling symbolic link. Retain the backup if restoration fails.
  try {
    linkSync(backup.path, targetPath)
  }
  catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'EEXIST') {
      throw new Error(`Cannot restore registry backup because target exists: ${targetPath}`, { cause: error })
    }
    throw error
  }
  await rm(backup.path, { force: true })
  change.backup = undefined
}

/** Commit preflighted destinations in order, keeping originals until all writes succeed. */
export async function commitFiles(canonicalProjectRoot: string, writes: readonly FileWrite[]): Promise<string[]> {
  const changes: FileChange[] = []
  const createdDirectories: { path: string, directory: Stats }[] = []
  try {
    for (const write of writes) {
      if (write.previous === undefined) {
        const missingDirectories: string[] = []
        let directory = dirname(write.targetPath)
        while (directory !== canonicalProjectRoot && !existsSync(directory)) {
          missingDirectories.push(directory)
          directory = dirname(directory)
        }
        for (let index = missingDirectories.length - 1; index >= 0; index -= 1) {
          const path = missingDirectories[index]
          checkDirectory(dirname(path))
          await mkdir(path)
          createdDirectories.push({ path, directory: lstatSync(path) })
        }
      }
      const change = { write }
      changes.push(change)
      await replaceFile(change)
    }

    for (const { write, created } of changes) {
      checkDirectory(dirname(write.targetPath))
      checkSnapshot(write.targetPath, created!.file)
    }
  }
  catch (installError) {
    const rollbackErrors: unknown[] = []
    for (let index = changes.length - 1; index >= 0; index -= 1) {
      try {
        await rollbackFile(changes[index])
      }
      catch (rollbackError) {
        rollbackErrors.push(rollbackError)
      }
    }
    for (let index = createdDirectories.length - 1; index >= 0; index -= 1) {
      try {
        const { path, directory } = createdDirectories[index]
        checkDirectory(dirname(path))
        const current = lstatSync(path)
        if (!current.isDirectory() || current.dev !== directory.dev || current.ino !== directory.ino) {
          throw new Error(`Cannot remove changed registry directory: ${path}`)
        }
        await rmdir(path)
      }
      catch (rollbackError) {
        const code = rollbackError !== null && typeof rollbackError === 'object' && 'code' in rollbackError
          ? rollbackError.code
          : undefined
        if (code !== 'ENOENT' && code !== 'ENOTEMPTY') { rollbackErrors.push(rollbackError) }
      }
    }
    if (rollbackErrors.length > 0) {
      const recoveryPaths: string[] = []
      for (const { write, created, backup } of changes) {
        if (created) { recoveryPaths.push(write.targetPath) }
        if (backup) { recoveryPaths.push(backup.path) }
      }
      const recoveryMessage = recoveryPaths.length > 0
        ? `; recovery data preserved at ${recoveryPaths.join(', ')}`
        : ''
      throw new AggregateError(
        [installError, ...rollbackErrors],
        `Registry installation failed and rollback was incomplete${recoveryMessage}`,
        { cause: installError },
      )
    }
    throw installError
  }

  const warnings: string[] = []
  for (const { backup } of changes) {
    if (!backup) { continue }
    try {
      checkDirectory(dirname(backup.path))
      checkSnapshot(backup.path, backup.file)
      await rm(backup.path, { force: true })
    }
    catch (cleanupError) {
      const reason = cleanupError instanceof Error ? cleanupError.message : String(cleanupError)
      warnings.push(`Registry files were installed, but backup cleanup failed at ${backup.path}: ${reason}`)
    }
  }
  return warnings
}

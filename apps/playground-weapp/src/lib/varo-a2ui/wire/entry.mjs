import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { renderWireModule } from './template.mjs'

export const wireCompilerContract = Object.freeze({
  packageName: '@a2ui/web_core',
  version: '0.16.1',
  packageJsonSha256: '66431b3d03c74b92abe3797c214ad7c30c3ad914bdb50b6d14eee9ccf01e4e81',
  schemaSha256: 'b260050b87d91e30977f58918d05023da974f3fe91f8289a0f5a8ca6f1852766',
  schemaPath: 'src/v1_0/schema/agent-to-renderer.js',
})

function sha256(content) {
  return createHash('sha256').update(content).digest('hex')
}

async function readPinnedCore(coreRoot) {
  if (typeof coreRoot !== 'string' || coreRoot.trim() === '') {
    throw new TypeError('compileWire requires a nonempty coreRoot path')
  }
  const root = resolve(coreRoot)
  const packageJsonPath = resolve(root, 'package.json')
  const schemaPath = resolve(root, wireCompilerContract.schemaPath)
  const [packageJsonSource, schemaSource] = await Promise.all([
    readFile(packageJsonPath),
    readFile(schemaPath),
  ])
  const packageJson = JSON.parse(packageJsonSource.toString('utf8'))
  if (packageJson.name !== wireCompilerContract.packageName || packageJson.version !== wireCompilerContract.version) {
    throw new Error(
      `A2UI wire compiler requires ${wireCompilerContract.packageName}@${wireCompilerContract.version}; received ${packageJson.name ?? '(unknown)'}@${packageJson.version ?? '(unknown)'}`,
    )
  }
  if (sha256(packageJsonSource) !== wireCompilerContract.packageJsonSha256) {
    throw new Error('A2UI Core package metadata fingerprint changed; update and revalidate the wire compiler')
  }
  if (sha256(schemaSource) !== wireCompilerContract.schemaSha256) {
    throw new Error('A2UI 1.0 wire schema fingerprint changed; update and revalidate the wire compiler')
  }
}

export async function compileWire({ coreRoot } = {}) {
  await readPinnedCore(coreRoot)
  return renderWireModule()
}

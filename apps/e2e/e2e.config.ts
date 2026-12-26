import type { E2EConfig, Target, TargetApp } from 'e2e'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { varoWeb } from './engines/web.ts'
import { wechat } from './engines/wechat/index.ts'

const suite = process.env.VARO_E2E_SUITE ?? 'web'
const output = process.env.VARO_E2E_OUTPUT ?? '.e2e/direct'
if (!['web', 'weapp', 'devtools'].includes(suite)) {
  throw new Error('VARO_E2E_SUITE must be web, weapp, or devtools')
}

function browserApp(name: 'h5' | 'weapp-preview', providedUrl: string | undefined): TargetApp {
  if (providedUrl) {
    const url = new URL(providedUrl)
    if (!['http:', 'https:'].includes(url.protocol)
      || !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)) {
      throw new Error(`${name} E2E URL must address a local playground`)
    }
    return { url: providedUrl, identity: `varo-${name}`, environment: 'test' }
  }
  const cwd = name === 'h5' ? '../playground-h5' : '../playground-weapp-preview'
  const appRequire = createRequire(new URL(`${cwd}/package.json`, import.meta.url))
  const viteManifestPath = appRequire.resolve('vite/package.json')
  const viteManifest = appRequire(viteManifestPath) as { bin: { vite: string } }
  // App processes have a restricted environment; starting them must not reinstall dependencies.
  return {
    url: 'http://127.0.0.1:0/',
    identity: `varo-${name}`,
    environment: 'test',
    command: {
      executable: process.execPath,
      args: [resolve(dirname(viteManifestPath), viteManifest.bin.vite), '--host', '127.0.0.1', '--port', '{port}', '--strictPort'],
      cwd,
      startupTimeout: 60_000,
      shutdownTimeout: 10_000,
      log: `${output}/${name}-app.log`,
    },
  }
}

function nativeTarget(mode: 'headless' | 'devtools'): Target {
  const engine = wechat({
    mode,
    ...(mode === 'devtools' && { endpoint: process.env.WECHAT_AUTOMATION_ENDPOINT }),
  })
  // Platform selection alone does not check the native suite's required capabilities.
  if (!engine.capabilities.has('miniProgram')) {
    throw new Error(`The ${mode} target requires the miniProgram fixture`)
  }
  if (mode === 'devtools' && !engine.capabilities.has('artifacts')) {
    throw new Error('The DevTools target requires screenshot artifacts')
  }
  return {
    name: `weapp-${mode}`,
    engine,
    app: {
      appPath: '../playground-weapp/devtools/build',
      identity: 'varo-weapp',
      environment: 'test',
    },
  }
}

const targets: Target[] = suite === 'web'
  ? [
      {
        name: 'h5',
        engine: varoWeb({ platform: 'h5', browser: 'chromium' }),
        app: browserApp('h5', process.env.VARO_E2E_H5_URL),
      },
      {
        name: 'weapp-preview',
        engine: varoWeb({ platform: 'weapp-preview', browser: 'chromium', fullPageScreenshots: true }),
        app: browserApp('weapp-preview', process.env.VARO_E2E_PREVIEW_URL),
      },
    ]
  : [nativeTarget(suite === 'weapp' ? 'headless' : 'devtools')]

export default {
  projectId: 'varo-e2e',
  targets,
  tests: suite === 'web'
    ? ['tests/h5/**/*.e2e.ts', 'tests/weapp-preview/**/*.e2e.ts']
    : ['tests/weapp-native/**/*.e2e.ts'],
  output,
  workers: 1,
  retries: 0,
  failOnSkippedFailure: true,
  timeout: 120_000,
  launchTimeout: 90_000,
  actionTimeout: 15_000,
  assertionTimeout: 10_000,
  cleanupTimeout: 10_000,
  cache: 'off',
  trace: 'retain-on-failure',
  video: 'off',
  reporters: ['list', 'junit', 'markdown'],
} satisfies E2EConfig

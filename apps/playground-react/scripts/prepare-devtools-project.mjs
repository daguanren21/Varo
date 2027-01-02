import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { relative, resolve } from 'node:path'
import { isDeepStrictEqual, parseArgs } from 'node:util'

const { values: { check } } = parseArgs({ options: { check: { type: 'boolean' } } })
const root = resolve(import.meta.dirname, '..')
const localPath = resolve(root, '../playground-weapp/project.local.json')
const projectRoot = resolve(root, 'devtools/build')
const projectPath = resolve(projectRoot, 'project.config.json')
const miniprogramRoot = 'mp-weixin/'
const indexPage = 'pages/index/index'

async function readJson(path) {
  try {
    return JSON.parse(await readFile(path, 'utf8'))
  }
  catch (error) {
    if (path === localPath && error.code === 'ENOENT') { return undefined }
    // JSON.parse diagnostics may include the developer's AppID.
    if (error instanceof SyntaxError) { throw new Error(`Invalid JSON in ${relative(root, path)}`) }
    throw error
  }
}

// A standalone check reads the generated project, never another app's local settings.
const existing = check ? await readJson(projectPath) : undefined
const appid = process.env.WEAPP_APP_ID ?? (check ? existing?.appid : (await readJson(localPath))?.appid)
if (typeof appid !== 'string' || !/^wx[0-9a-f]{16}$/i.test(appid) || /^wx([0-9a-f])\1{15}$/i.test(appid)) {
  throw new Error('Provide a registered mini-program AppID via WEAPP_APP_ID or ../playground-weapp/project.local.json (appid) and run build:devtools')
}
const template = await readJson(resolve(root, 'project.config.json'))
const project = {
  ...template,
  appid,
  miniprogramRoot,
  srcMiniprogramRoot: miniprogramRoot,
  setting: { ...template.setting, es6: false, enhance: false },
  condition: {
    miniprogram: {
      list: [
        { name: '真机检查', pathName: indexPage, query: 'screen=device' },
        { name: '组件体验', pathName: indexPage, query: 'screen=advanced' },
        { name: '行前清单', pathName: indexPage, query: '' },
        { name: '已保存清单', pathName: 'pages/saved/index', query: '' },
      ],
    },
  },
}
if (check) {
  if (!isDeepStrictEqual(existing, project)) { throw new Error('DevTools project configuration differs; run build:devtools') }
  const { verifyArtifact } = await import('./verify-artifact.mjs')
  await verifyArtifact(resolve(projectRoot, miniprogramRoot), { devtools: true })
}
else {
  await mkdir(projectRoot, { recursive: true })
  await writeFile(projectPath, `${JSON.stringify(project, null, 2)}\n`, { mode: 0o600 })
}

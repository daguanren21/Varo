import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { readdir, readFile, stat } from 'node:fs/promises'
import { artifactFromProject, createTestProject } from 'weapp-vite/test'

if (process.argv.includes('--package')) {
  const hooks = await import('@varo-ui/react/hooks')
  for (const name of ['use-request', 'use-pagination', 'use-infinite-scroll', 'use-upload']) {
    const leaf = await import(`@varo-ui/react/hooks/${name}`)
    const key = name.replace(/-([a-z])/g, (_, c) => c.toUpperCase())
    assert.equal(typeof leaf[key], 'function')
    assert.equal(hooks[key], leaf[key])
  }
  const controls = await import('@varo-ui/react')
  const { VButton } = await import('@varo-ui/react/components/button')
  assert.equal(controls.VButton, VButton)
}

const styles = await readFile('dist/app.wxss', 'utf8')
assert.equal(styles.match(/--varo-ui-primary\s*:/g)?.length, 1, 'Shared theme must be included exactly once')
for (const name of ['button', 'list', 'loading']) { assert.match(styles, new RegExp(`\\.varo-${name}\\b`)) }
assert.doesNotMatch(styles, /\.varo-(?:robot-chat|calendar|image-preview|uploader|virtual-list)\b/)
const bytes = Buffer.byteLength(styles)
assert(bytes < 32 * 1024, `Unexpected WXSS payload: ${bytes} B`)
let js = 0
for (const path of await readdir('dist', { recursive: true })) {
  if (path.endsWith('.js')) { js += (await stat(`dist/${path}`)).size }
}
// Includes the React reconciler, native host, class merger, two controls and their dependencies.
assert(js < 680 * 1024, `Unexpected JavaScript payload: ${js} B`)
const project = createTestProject({ artifact: artifactFromProject(process.cwd()) })
try {
  const page = await project.renderPage('/pages/index/index')
  const more = page.getBySelector('.varo-list__more')
  const submit = page.getBySelector('.varo-button')
  assert.equal(await page.getByText('Tent').count(), 0)
  await more.tap()
  await page.getByText('Lamp').waitFor()
  assert.equal(await page.getByText('Cup').count(), 0)
  await more.tap()
  await page.getByText('Complete').waitFor()
  for (const name of ['Tent', 'Lamp', 'Cup']) { assert.equal(await page.getByText(name).count(), 1) }
  assert.equal(await more.count(), 0)
  await submit.tap()
  await page.getByText('Selected 3').waitFor()
  assert.equal(await page.getByText(/\[React\] (?:Children omitted|Unsupported host)/).count(), 0)
  console.log(`Verified on-demand React controls and hooks: ${js} JS bytes, ${bytes} WXSS bytes`)
}
finally { await project.close() }

import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { artifactFromProject, createTestProject } from 'weapp-vite/test'

const styles = (await Promise.all((await readdir('dist', { recursive: true }))
  .filter(path => path.endsWith('.wxss')).map(path => readFile(`dist/${path}`, 'utf8')))).join('\n')
assert.match(styles, /\.inline-flex\s*\{[^}]*display:\s*inline-flex/)
assert.match(styles, /\.px-6\s*\{/)
assert.doesNotMatch(styles, /\.varo-button\b/)
const project = createTestProject({ artifact: artifactFromProject(process.cwd()) })
try {
  const page = await project.renderPage('/pages/index/index')
  const native = await page.page.$('v-brand-button')
  async function button() {
    return native ? (await page.page.$('v-brand-button')).$('button') : page.getBySelector('.brand-button')
  }
  async function check(label, color) {
    await page.getByText(label).waitFor()
    const classes = (await (await button()).attr('class')).split(/\s+/)
    assert(classes.includes('inline-flex') && classes.includes('px-6') && !classes.includes('px-4'), `Incorrect class merge: ${classes}`)
    const filled = classes.find(name => name.startsWith('sx') && new RegExp(`\\.${name}\\s*\\{[^}]*background-color:\\s*${color}`, 'i').test(styles))
    assert(filled, `Missing ${color} StyleX variant on ${classes}`)
    return filled
  }
  const initial = await check('收藏路线', '#075985')
  await (await button()).tap()
  const selected = await check('已收藏', '#e0f2fe')
  assert.notEqual(selected, initial)
  await (await button()).tap()
  assert.equal(await check('收藏路线', '#075985'), initial)
  console.log('Verified local button: Tailwind utilities, class override, StyleX states and tap')
}
finally { await project.close() }

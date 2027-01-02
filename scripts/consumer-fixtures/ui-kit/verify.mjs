import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { runInContext } from 'node:vm'

const entry = process.argv[2]
const postcss = entry ? (await import('weapp-tailwindcss/core')).postcss : (await import('postcss')).default
const { style } = JSON.parse(await readFile('varo.json', 'utf8'))
const tailwind = style === 'hybrid' || style === 'tailwind'
const styles = await readFile('linked.css', 'utf8')
if (tailwind) {
  assert.match(styles, /\.inline-flex\s*\{[^}]*display:\s*inline-flex/)
  assert.match(styles, /\.px-6\s*\{/)
}
assert.doesNotMatch(styles, /\.varo-button\b/)

// Match the rendered classes to their actual declarations, not a generated hash.
const rules = postcss.parse(styles)
const primary = { 'background-color': '#075985', 'color': '#ffffff' }
const quiet = { 'background-color': '#e0f2fe', 'color': '#0c4a6e' }
const darkPrimary = { 'background-color': '#7dd3fc', 'color': '#082f49' }
const darkQuiet = { 'background-color': '#0c4a6e', 'color': '#e0f2fe' }

function resolveColor(palette, key) {
  const value = palette.get(key)?.value
  const variable = /^var\((--color-brand-[\w-]+)\)$/.exec(value)
  if (variable) { return resolveColor(palette, variable[1]) }
  return value === '#fff' ? '#ffffff' : value
}

function checkPalette(classes, base, overrides) {
  // The templates emit atomic classes and, in Tailwind, inherited color tokens.
  // At equal specificity the last matching declaration wins.
  const light = new Map()
  const dark = new Map()
  rules.walkRules((rule) => {
    let specificity = -1
    for (const selector of rule.selectors) {
      if ([':root', ':host', 'page'].includes(selector)) { specificity = Math.max(specificity, 0) }
      if (!/^(?:\.[\w-]+)+$/.test(selector)) { continue }
      const names = selector.slice(1).split('.')
      if (names.every(name => classes.includes(name))) { specificity = Math.max(specificity, names.length) }
    }
    if (specificity < 0) { return }
    let media = false
    for (let parent = rule.parent; parent.type === 'atrule'; parent = parent.parent) {
      if (parent.name === 'media') {
        assert.match(parent.params, /^\(prefers-color-scheme:\s*dark\)$/)
        media = true
      }
    }
    rule.walkDecls(/^(?:background-color|color|--color-brand-[\w-]+)$/, ({ prop, value, important }) => {
      if (media) { assert(overrides, 'Fixed appearance inherited a system theme override') }
      const priority = important ? specificity + 1000 : specificity
      for (const palette of media ? [dark] : [light, dark]) {
        if ((palette.get(prop)?.priority ?? 0) <= priority) { palette.set(prop, { priority, value }) }
      }
    })
  })
  for (const key of ['background-color', 'color']) {
    assert.equal(resolveColor(light, key), base[key], `Light ${key} for ${classes}`)
    assert.equal(resolveColor(dark, key), (overrides ?? base)[key], `Dark ${key} for ${classes}`)
  }
}

async function exercise(button) {
  async function check(label, base, overrides) {
    const action = await button(0)
    assert.equal(action.label, label)
    const classes = action.classes
    assert(action.labelClasses.includes('kit-label'), `Lost label classes for ${label}`)
    assert.equal(action.labelClasses.includes('brand-button__label--emphasis'), label === '收藏路线')
    assert(!classes.includes('kit-label'), 'Label override leaked onto the button')
    if (tailwind) {
      assert(classes.includes('inline-flex') && classes.includes('px-6') && !classes.includes('px-4'), `Incorrect class merge: ${classes}`)
    }
    else {
      assert(classes.includes('save-route'), `Missing consumer class: ${classes}`)
    }
    checkPalette(classes, base, overrides)
    // The second button omits scheme. It must stay light through every change.
    const neighbor = await button(1)
    assert(!neighbor.labelClasses.includes('kit-label'), 'Override leaked onto the neighboring label')
    checkPalette(neighbor.classes, quiet)
  }
  async function cycle(label) {
    await (await button(1)).tap()
    assert.equal((await button(1)).label, `外观：${label}`)
  }
  await check('收藏路线', primary, darkPrimary)
  await (await button(0)).tap()
  await check('已收藏', quiet, darkQuiet)
  await cycle('浅色')
  await check('已收藏', quiet)
  await cycle('深色')
  await check('已收藏', darkQuiet)
  await (await button(0)).tap()
  await check('收藏路线', darkPrimary)
  await cycle('跟随系统')
  await check('收藏路线', primary, darkPrimary)
}

if (entry) {
  const { JSDOM } = await import('jsdom')
  const dom = new JSDOM(await readFile('dist/index.html', 'utf8'), { runScripts: 'outside-only' })
  try {
    runInContext(await readFile(entry, 'utf8'), dom.getInternalVMContext())
    await exercise((index) => {
      const node = dom.window.document.querySelectorAll('button')[index]
      const label = node.querySelector('.brand-button__label')
      return { label: label.textContent.trim(), labelClasses: [...label.classList], classes: [...node.classList], tap: () => node.click() }
    })
  }
  finally { dom.window.close() }
}
else {
  const { artifactFromProject, createTestProject } = await import('weapp-vite/test')
  assert.equal(JSON.parse(await readFile('dist/app.json', 'utf8')).darkmode, true)
  const project = createTestProject({ artifact: artifactFromProject(process.cwd()) })
  try {
    const page = await project.renderPage('/pages/index/index')
    const native = await page.page.$('v-brand-button')
    await exercise(async (index) => {
      const owner = native && (await page.page.$$('v-brand-button'))[index]
      const node = owner ? await owner.$('button') : page.getBySelector('.brand-button').nth(index)
      const label = owner ? await owner.$('.brand-button__label') : page.getBySelector('.brand-button__label').nth(index)
      return {
        label: (await node.text()).trim(),
        labelClasses: (await label.attr('class')).split(/\s+/),
        classes: (await node.attr('class')).split(/\s+/),
        tap: () => node.tap(),
      }
    })
  }
  finally { await project.close() }
}
console.log(`Verified ${style} buttons: linked palettes, system overrides and retained selection`)

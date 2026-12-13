import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { Launcher } from '@weapp-vite/miniprogram-automator'

async function main() {
  const program = await new Launcher().launch({ platform: 'wechat', runtimeProvider: 'headless', projectPath: resolve(process.argv[2] ?? 'devtools/build') })
  try {
    const page = await program.reLaunch('/component-lab/fixed-nav/index?locale=en')
    const all = xpath => page.getElementsByXpath(xpath)
    async function tap(label) {
      for (const button of await all('//button')) {
        if ((await button.text()).trim().startsWith(label)) {
          await button.tap()
          return
        }
      }
      assert.fail(`Missing action: ${label}`)
    }
    const docks = side => all(`//*[contains(concat(" ", normalize-space(@class), " "), " varo-fixed-nav ") and @data-position="${side}"]`)
    const selected = async () => (await all('//*[@data-docs-state="nav-selection"]'))[0].text()
    assert.equal((await docks('right')).length, 1)
    await tap('Quick actions')
    const badges = await all('//*[contains(concat(" ", normalize-space(@class), " ")," varo-fixed-nav__badge ")]')
    assert.deepEqual(await Promise.all(badges.map(badge => badge.text())), ['2', '0'])
    await tap('Messages')
    assert.match(await selected(), /Messages/)
    await tap('Move to left')
    assert.equal((await docks('right')).length, 0)
    assert.equal((await docks('left')).length, 1)
    await tap('Quick actions')
    await tap('Help')
    assert.match(await selected(), /Help/)
    process.stdout.write('Compiled Wevu: expanded a controlled menu, selected two actions with exact badges and moved the dock to the left.\n')
  }
  finally { await program.close() }
}

void main()

import { hash } from 'node:crypto'
import { readdir, readFile } from 'node:fs/promises'
import { relative, resolve, sep } from 'node:path'
import { formatDoctorReport, runDoctor } from 'weapp-vite/doctor'

const root = resolve(import.meta.dirname, '..')
const indexPage = 'pages/index/index'

async function checkDevToolsSyntax(code, name) {
  if (!/\?[.?]/.test(code)) { return }
  const { default: ts } = await import('typescript')
  const source = ts.createSourceFile(name, code, ts.ScriptTarget.Latest, false, ts.ScriptKind.JS)
  function visit(node) {
    if (node.kind === ts.SyntaxKind.QuestionDotToken || node.kind === ts.SyntaxKind.QuestionQuestionToken || node.kind === ts.SyntaxKind.QuestionQuestionEqualsToken) {
      const { line, character } = source.getLineAndCharacterOfPosition(node.getStart(source))
      throw new Error(`Unsupported DevTools syntax ${node.getText(source)} in ${name}:${line + 1}:${character + 1}`)
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
}

export async function verifyArtifact(outputRoot, { devtools = false } = {}) {
  // This fixture has one main package. Device debugging has a tighter budget than a normal WeChat build.
  const packageLimit = devtools ? 1_500_000 : 2 * 1024 * 1024
  const missing = new Set([
    'app.js',
    'app.json',
    'app.wxss',
    'runtime/base.wxml',
    `${indexPage}.js`,
    `${indexPage}.json`,
    `${indexPage}.wxml`,
  ])
  const files = []
  let bytes = 0
  for (const entry of await readdir(outputRoot, { recursive: true, withFileTypes: true })) {
    if (entry.isDirectory()) { continue }
    const path = resolve(entry.parentPath, entry.name)
    const name = relative(outputRoot, path).split(sep).join('/')
    if (!entry.isFile()) { throw new Error(`Unsupported compiled artifact: ${name}`) }
    const data = await readFile(path)
    const text = /\.(?:js|json|wxs|wxml|wxss)$/.test(name) ? data.toString('utf8') : undefined
    bytes += data.length
    if (data.length) { missing.delete(name) }
    if (devtools && name.endsWith('.js')) { await checkDevToolsSyntax(text, name) }
    files.push({ path: name, size: data.length, sha256: hash('sha256', data), text })
  }
  if (missing.size) { throw new Error(`Missing or empty React assets: ${[...missing].join(', ')}`) }
  const app = JSON.parse(files.find(file => file.path === 'app.json').text)
  if (app.darkmode !== true) { throw new Error('React color scheme detection requires darkmode in app.json') }
  if (app.pages?.[0] !== indexPage) { throw new Error(`Expected ${indexPage} as the launch page`) }

  // A directory-only Doctor scan has no budget metadata. Check exactly the files the host will run.
  const report = await runDoctor({ cwd: root, build: true }, {
    build: async () => ({
      files,
      origin: 'existing',
      freshness: 'unverified',
      capturedAt: new Date().toISOString(),
      budgets: {
        source: 'config',
        warningRatio: 0.85,
        mainBytes: packageLimit,
        totalBytes: packageLimit,
        subPackageBytes: packageLimit,
        independentBytes: packageLimit,
      },
    }),
  })
  console.log(formatDoctorReport(report))
  if (report.exitCode !== 0) { throw new Error('WeChat React artifact checks failed or are incomplete') }
  if (report.diagnostics.some(({ ruleId }) => ruleId.includes('/mini-program/'))) {
    throw new Error('WeChat React requires explicit host capabilities; resolve the runtime API warnings above')
  }
  console.log(`Verified React ${devtools ? 'DevTools' : 'dist'} package: ${bytes}/${packageLimit} bytes`)
}

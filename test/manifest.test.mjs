import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const mod = await import(pathToFileURL(path.join(ROOT, 'sustain.js')).href)
const read = (file) => readFileSync(path.join(ROOT, file), 'utf8')
const json = (file) => JSON.parse(read(file))

function scalar(text) {
  if (text === 'true') return true
  if (text === 'false') return false
  if (/^-?\d+(?:\.\d+)?$/.test(text)) return Number(text)
  if ((text.startsWith("'") && text.endsWith("'")) || (text.startsWith('"') && text.endsWith('"'))) return text.slice(1, -1)
  return text
}

function guardConfigs(text) {
  const lines = text.split(/\r?\n/)
  const configs = []
  for (let i = 0; i < lines.length; i++) {
    if (!/^\s*- id: sustain-guard\s*$/.test(lines[i])) continue
    const entryIndent = lines[i].search(/\S/)
    let configIndent = null
    const config = {}
    for (let j = i + 1; j < lines.length; j++) {
      if (!lines[j].trim()) continue
      const indent = lines[j].search(/\S/)
      if (/^\s*config:\s*$/.test(lines[j])) { configIndent = indent; continue }
      if (configIndent === null) { if (indent <= entryIndent) break; continue }
      if (indent <= configIndent) break
      const match = lines[j].match(/^\s*([A-Za-z]\w*):\s*(.*?)\s*$/)
      if (match) config[match[1]] = scalar(match[2])
    }
    configs.push(config)
  }
  return configs
}

function extractObject(source, marker) {
  const start = source.indexOf(marker)
  assert.ok(start >= 0, `literal ${marker} not found`)
  const brace = source.indexOf('{', start + marker.length)
  let depth = 0
  let quote = null
  let escaped = false
  for (let i = brace; i < source.length; i++) {
    const ch = source[i]
    if (quote) {
      if (escaped) { escaped = false; continue }
      if (ch === '\\') { escaped = true; continue }
      if (ch === quote) quote = null
      continue
    }
    if (ch === "'" || ch === '"' || ch === '`') { quote = ch; continue }
    if (ch === '{') depth++
    else if (ch === '}') {
      depth--
      if (depth === 0) return source.slice(brace, i + 1)
    }
  }
  throw new Error(`unterminated literal ${marker}`)
}

test('package manifest is publishable and includes every runtime/release file', () => {
  const pkg = json('package.json')
  assert.equal(pkg.name, 'dsh-sustain-mode')
  assert.equal(pkg.version, '1.3.0')
  assert.match(read('client.js'), new RegExp(`const PLUGIN_VERSION = '${pkg.version.replace(/\./g, '\\.')}'`))
  assert.equal(pkg.license, 'MIT')
  assert.notEqual(pkg.private, true)
  assert.equal(pkg.engines.node, '>=20')
  assert.equal(pkg.engines.dsh, '^0.3.0-rc.1')
  assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml')
  assert.ok(pkg.dsh.client)
  assert.ok(pkg.files.includes('search-core.js'))
  assert.ok(pkg.files.includes('vendor/**'))
  assert.ok(pkg.files.includes('docs'))
  assert.ok(pkg.files.includes('THIRD_PARTY_NOTICES.md'))
  for (const exportPath of Object.values(pkg.exports)) {
    if (exportPath.includes('*')) continue
    assert.ok(existsSync(path.join(ROOT, exportPath.replace(/^\.\//, ''))), `missing export ${exportPath}`)
  }
  for (const file of ['README.md', 'README.en.md', 'CHANGELOG.md', 'CONTRIBUTING.md', 'CODE_OF_CONDUCT.md', 'SECURITY.md', 'LICENSE', 'THIRD_PARTY_NOTICES.md', 'docs/ARCHITECTURE.md', 'docs/PUBLISHING.md', 'docs/ROADMAP.md']) {
    assert.ok(existsSync(path.join(ROOT, file)), `missing release file ${file}`)
  }
})

test('trusted publishing workflow is release-scoped, uses OIDC and provenance, and stores no npm token', () => {
  const workflow = read('.github/workflows/publish.yml')
  assert.match(workflow, /on:\s*\n\s*release:\s*\n\s*types:\s*\[published\]/)
  assert.match(workflow, /permissions:\s*\n\s*contents:\s*read\s*\n\s*id-token:\s*write/)
  assert.match(workflow, /Verify release tag matches package version/)
  assert.match(workflow, /npm publish --access public --provenance/)
  assert.doesNotMatch(workflow, /NODE_AUTH_TOKEN|NPM_TOKEN|secrets\.|_authToken/)
})

test('both presets are mounted with the public package guard and exactly mirror the runtime defaults', () => {
  const patch = read('cordis.patch.yml')
  assert.match(patch, /id: preset-sustain-solo/)
  assert.match(patch, /id: preset-sustain-team/)
  assert.equal((patch.match(/name: 'dsh-sustain-mode\/guard'/g) ?? []).length, 2)
  assert.doesNotMatch(patch, /@local\//)
  const configs = guardConfigs(patch)
  assert.equal(configs.length, 2)
  for (const config of configs) assert.deepEqual(config, mod.resolveDefaults({}))
})

test('locale metadata and the two client dictionaries stay aligned', () => {
  const zhLocale = json('locale/zh.json')
  const enLocale = json('locale/en.json')
  assert.deepEqual(Object.keys(zhLocale), Object.keys(enLocale))
  assert.deepEqual(Object.keys(zhLocale.meta).sort(), Object.keys(enLocale.meta).sort())
  assert.notEqual(zhLocale.meta.title, enLocale.meta.title)
  for (const [locale, meta] of [['zh', zhLocale.meta], ['en', enLocale.meta]]) {
    assert.ok(meta.title.length > 4, `${locale} title is too short`)
    assert.ok(meta.description.length > 100, `${locale} description is too short`)
    assert.match(meta.description, /UAC/)
    assert.match(meta.description, /enhanced_search/)
    assert.ok(!meta.detail, 'no detail document is shipped')
  }

  const client = read('client.js')
  const zh = new Function(`return (${extractObject(client, 'const zh = ')})`)()
  const en = new Function(`return (${extractObject(client, 'const en = ')})`)()
  assert.deepEqual(Object.keys(zh).sort(), Object.keys(en).sort())
  assert.ok(Object.keys(zh).length > 150)
  for (const key of ['categoryLoop', 'categoryPermission', 'categorySearch', 'categoryTeam', 'teamDelegationBoost', 'permissionSystemHint', 'searchPromptMode']) {
    assert.ok(key in zh, `missing zh ${key}`)
    assert.ok(key in en, `missing en ${key}`)
  }
})

test('release docs, license and vendoring notes are present and no local-only paths leak', () => {
  assert.match(read('LICENSE'), /^MIT License/)
  assert.match(read('CHANGELOG.md'), /^# Changelog/m)
  assert.match(read('CHANGELOG.md'), /## \[1\.0\.0\] - 2026-12-19/)
  assert.match(read('CHANGELOG.md'), /## \[1\.2\.0\] - 2026-12-24/)
  assert.match(read('CHANGELOG.md'), /## \[1\.3\.0\] - 2026-12-26/)
  assert.match(read('THIRD_PARTY_NOTICES.md'), /dsh-free-search 1\.3\.3/)
  assert.match(read('vendor/dsh-free-search/LICENSE'), /MIT License/)
  assert.match(read('README.md'), /持续 · 多线/)
  assert.match(read('README.en.md'), /Sustain mode/)
  assert.ok(read('README.en.md').length > 30000, 'English README should have full parity with the settings and safety docs')
  assert.match(read('README.en.md'), /Reviewer provenance/i)
  assert.match(read('README.en.md'), /search cache/i)
  assert.doesNotMatch(read('README.md'), /当前实现是单线模式|\.\.\/sustain-mode-upgrade-design/)
  for (const file of ['sustain.js', 'client.js', 'search-core.js', 'index.js', 'cordis.patch.yml', 'README.md', 'README.en.md', 'docs/ARCHITECTURE.md', 'docs/PUBLISHING.md']) {
    const text = read(file)
    assert.ok(!text.includes('Sakura_Vvs1T'), `local username leaked in ${file}`)
    assert.ok(!text.includes('C:\\Users\\'), `absolute user path leaked in ${file}`)
    assert.ok(!text.includes('@local/dsh-sustain-mode'), `local package name leaked in ${file}`)
  }
})

test('relative Markdown links resolve to files shipped in the package', () => {
  const files = ['README.md', 'README.en.md', 'CHANGELOG.md', 'CONTRIBUTING.md', 'CODE_OF_CONDUCT.md', 'SECURITY.md', 'THIRD_PARTY_NOTICES.md', 'docs/ARCHITECTURE.md', 'docs/PUBLISHING.md', 'docs/ROADMAP.md']
  const missing = []
  for (const file of files) {
    const text = read(file)
    for (const match of text.matchAll(/\]\(([^)]+)\)/g)) {
      const target = match[1].trim().replace(/^<|>$/g, '')
      if (/^(?:https?:|#|mailto:)/i.test(target)) continue
      const [relativePath] = target.split('#')
      if (!relativePath) continue
      const resolved = path.resolve(path.dirname(path.join(ROOT, file)), relativePath)
      if (!existsSync(resolved)) missing.push(`${file} -> ${target}`)
    }
  }
  assert.deepEqual(missing, [])
})

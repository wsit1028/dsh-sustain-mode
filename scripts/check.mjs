#!/usr/bin/env node
// Offline syntax and local-manifest sanity checks for contributors and CI.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const JS_ENTRIES = ['index.js', 'sustain.js', 'search-core.js', 'client.js']

function fail(message) {
  console.error(`check: ${message}`)
  process.exitCode = 1
}

for (const file of JS_ENTRIES) {
  try {
    execFileSync(process.execPath, ['--check', path.join(ROOT, file)], { stdio: 'inherit' })
    console.log(`ok syntax ${file}`)
  } catch {
    fail(`syntax check failed for ${file}`)
  }
}

for (const file of ['package.json', 'locale/zh.json', 'locale/en.json']) {
  try {
    JSON.parse(readFileSync(path.join(ROOT, file), 'utf8'))
    console.log(`ok json ${file}`)
  } catch (error) {
    fail(`${file}: ${error.message}`)
  }
}

let pkg
try {
  pkg = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8'))
} catch {
  pkg = null
}
if (pkg) {
  if (!pkg.name || !pkg.version || !pkg.license) fail('package.json needs name, version and license')
  if (pkg.private === true) fail('package.json must not be private for a public release')
  if (!pkg.engines || !pkg.engines.dsh) fail('package.json needs engines.dsh')
  if (!pkg.dsh || !pkg.dsh.bundle || !pkg.dsh.bundle.patch) fail('package.json needs dsh.bundle.patch')
  for (const file of ['LICENSE', 'README.md', 'README.en.md', 'CHANGELOG.md', 'SECURITY.md', 'CONTRIBUTING.md', 'THIRD_PARTY_NOTICES.md']) {
    if (!existsSync(path.join(ROOT, file))) fail(`missing release file ${file}`)
  }
  for (const exportPath of Object.values(pkg.exports ?? {})) {
    if (exportPath.includes('*')) continue
    if (!existsSync(path.join(ROOT, exportPath.replace(/^\.\//, '')))) fail(`missing export ${exportPath}`)
  }
  console.log(`ok manifest ${pkg.name}@${pkg.version}`)
}

if (!process.exitCode) console.log('check: passed')

#!/usr/bin/env node
/** 装配 GitHub Release 目录与 ZIP；不执行发布。 */
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const outArg = process.argv.slice(2).find((arg) => arg.startsWith('--out='))
const OUT = path.resolve(outArg ? outArg.slice('--out='.length) : path.join(ROOT, 'out'))
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/u, ''))
const plugin = readJson(path.join(ROOT, 'plugin', 'package.json'))
const version = plugin.version
const releaseName = `dsh-workspace-groups-${version}`
const releaseRoot = path.join(OUT, releaseName)
const zipPath = path.join(OUT, `${releaseName}.zip`)

if (path.dirname(releaseRoot) !== OUT) throw new Error(`拒绝清理非预期目录：${releaseRoot}`)
fs.mkdirSync(OUT, { recursive: true })
fs.rmSync(releaseRoot, { recursive: true, force: true })
fs.mkdirSync(releaseRoot, { recursive: true })

const copy = (from, to) => fs.cpSync(path.join(ROOT, from), path.join(releaseRoot, to), { recursive: true })
const copyFile = (from, to) => fs.copyFileSync(path.join(ROOT, from), path.join(releaseRoot, to))

for (const item of ['lib', 'cordis.patch.yml', 'locale', 'icon.svg', 'package.json', 'README.md', 'LICENSE', 'NOTICE.md', 'SECURITY.md']) {
  copy(`plugin/${item}`, `dsh-workspace-groups/${item}`)
}
for (const item of ['lib', 'package.json', 'README.md', 'LICENSE']) {
  copy(`fork/${item}`, `dsh-workspace-groups-fork/${item}`)
}
for (const item of ['install.bat', 'install.ps1', 'rollback.bat', 'rollback.ps1', 'README.md', 'LICENSE', 'NOTICE.md', 'SECURITY.md']) {
  copyFile(item, item)
}

// 归档内两个包是兄弟目录，依赖指向解压后的实际目录名。
const releasePluginPath = path.join(releaseRoot, 'dsh-workspace-groups', 'package.json')
const releasePlugin = readJson(releasePluginPath)
releasePlugin.dependencies['@deepseek-ai/dsh-client-ui-workspace'] = 'file:../dsh-workspace-groups-fork'
fs.writeFileSync(releasePluginPath, `${JSON.stringify(releasePlugin, null, 2)}\n`, 'utf8')

fs.rmSync(zipPath, { force: true })
const quote = (value) => `'${value.replaceAll("'", "''")}'`
const compress = spawnSync('pwsh', [
  '-NoProfile',
  '-Command',
  `Compress-Archive -LiteralPath ${quote(releaseRoot)} -DestinationPath ${quote(zipPath)} -CompressionLevel Optimal`,
], { stdio: 'inherit' })
if (compress.status !== 0) throw new Error(`ZIP 打包失败，退出码 ${compress.status}`)

console.log(`\n发布产物目录：${releaseRoot}`)
console.log(`发布归档：${zipPath}`)
console.log(`版本：${plugin.name}@${version}`)

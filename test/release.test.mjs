#!/usr/bin/env node
/** 发布清单与归档装配的零依赖验收。 */
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = join(fileURLToPath(new URL('..', import.meta.url)))
const readJson = (file) => JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/u, ''))
const plugin = readJson(join(ROOT, 'plugin', 'package.json'))
const fork = readJson(join(ROOT, 'fork', 'package.json'))

assert.equal(plugin.name, '@lzb354411/dsh-workspace-groups')
assert.equal(plugin.version, '0.2.0')
assert.notEqual(plugin.private, true)
assert.equal(plugin.dependencies['@deepseek-ai/dsh-client-ui-workspace'], 'file:../fork')
assert.equal(plugin.engines.dsh, '^0.3.0-rc.1')
assert.equal(plugin.peerDependencies['@deepseek-ai/dsh'], '^0.3.0-rc.1')
assert.equal(plugin.dsh.manifestVersion, 1)
assert.ok(plugin.dsh.capabilities.includes('fs:read'))
assert.ok(plugin.dsh.capabilities.includes('fs:write'))
assert.ok(plugin.dsh.capabilities.includes('network:ingress'))
assert.ok(plugin.dsh.labels.includes('remote-access'))
assert.ok(plugin.dsh.labels.includes('mirror'))

assert.equal(fork.name, '@deepseek-ai/dsh-client-ui-workspace')
assert.equal(fork.version, '0.3.0-rc.1+wsg.4')
assert.equal(fork.engines.dsh, '^0.3.0-rc.1')
// 0.3.0 的客户端注入面：官方 0.3.0-rc.1 的 dsh.client.inject 共 14 项（含 session-status 与 context-menu）
assert.ok(fork.dsh.client.inject.includes('@deepseek-ai/dsh-client-ui-context-menu'), 'fork 的客户端注入面要覆盖 0.3.0 的上下文菜单包')
assert.ok(fork.dsh.client.inject.includes('@deepseek-ai/dsh-client-ui-session-status'), 'fork 的客户端注入面要覆盖 0.3.0 的会话状态包')
assert.equal(fork.types, undefined)
assert.deepEqual(Object.keys(fork.exports).sort(), ['.', './client', './package.json'])
assert.ok(fork.files.includes('lib'))
assert.ok(fork.files.includes('README.md'))
assert.ok(fork.files.includes('LICENSE'))

const temp = mkdtempSync(join(tmpdir(), 'wsg-release-'))
try {
  const out = join(temp, 'out')
  const packed = spawnSync(process.execPath, [join(ROOT, 'tools', 'package-release.mjs'), `--out=${out}`], {
    cwd: ROOT,
    encoding: 'utf8',
  })
  assert.equal(packed.status, 0, packed.stderr || packed.stdout)

  const releaseRoot = join(out, 'dsh-workspace-groups-0.2.0')
  const releasePlugin = readJson(join(releaseRoot, 'dsh-workspace-groups', 'package.json'))
  assert.equal(releasePlugin.dependencies['@deepseek-ai/dsh-client-ui-workspace'], 'file:../dsh-workspace-groups-fork')
  assert.ok(existsSync(join(out, 'dsh-workspace-groups-0.2.0.zip')), '应生成 GitHub Release 用的 ZIP')

  for (const file of [
    'install.bat', 'install.ps1', 'rollback.bat', 'rollback.ps1', 'README.md', 'LICENSE', 'NOTICE.md',
    'dsh-workspace-groups/lib/index.js', 'dsh-workspace-groups/lib/client.js', 'dsh-workspace-groups/lib/state-store.js',
    'dsh-workspace-groups/cordis.patch.yml', 'dsh-workspace-groups/locale/en.json', 'dsh-workspace-groups/locale/zh.json',
    'dsh-workspace-groups/icon.svg', 'dsh-workspace-groups/README.md', 'dsh-workspace-groups/LICENSE',
    'dsh-workspace-groups-fork/lib/client.js', 'dsh-workspace-groups-fork/lib/index.js',
    'dsh-workspace-groups-fork/package.json', 'dsh-workspace-groups-fork/README.md', 'dsh-workspace-groups-fork/LICENSE',
  ]) assert.ok(existsSync(join(releaseRoot, file)), `发布归档缺少 ${file}`)

  console.log('PASS  发布 manifest 与归档装配')
} finally {
  rmSync(temp, { recursive: true, force: true })
}

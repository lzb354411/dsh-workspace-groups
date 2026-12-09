#!/usr/bin/env node
/** `build-fork --check` 必须在产物缺失或过期时失败，不能假装通过。 */
import assert from 'node:assert/strict'
import { cpSync, mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = join(fileURLToPath(new URL('..', import.meta.url)))
const temp = mkdtempSync(join(tmpdir(), 'wsg-build-check-'))
const repo = join(temp, 'repo')

try {
  for (const dir of ['tools', 'src', 'fork']) cpSync(join(ROOT, dir), join(repo, dir), { recursive: true })
  const script = join(repo, 'tools', 'build-fork.mjs')
  const product = join(repo, 'fork', 'lib', 'client.js')
  const run = () => spawnSync(process.execPath, [script, '--check'], { cwd: repo, encoding: 'utf8' })

  writeFileSync(product, `${readFileSync(product, 'utf8')}\n// stale product\n`, 'utf8')
  const stale = run()
  assert.notEqual(stale.status, 0, '产物过期时 --check 必须非零退出')
  assert.match(stale.stdout, /不一致/u, '应明确指出产物过期')

  unlinkSync(product)
  const missing = run()
  assert.notEqual(missing.status, 0, '产物缺失时 --check 必须非零退出')
  assert.match(missing.stdout, /不存在/u, '应明确指出产物缺失')

  console.log('PASS  build-fork --check 对过期与缺失产物均返回非零')
} finally {
  rmSync(temp, { recursive: true, force: true })
}

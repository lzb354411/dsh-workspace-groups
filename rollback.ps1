[CmdletBinding(SupportsShouldProcess = $true)]
param()

$ErrorActionPreference = 'Stop'
$profileDir = if ($env:DSH_PROFILE_DIR) { $env:DSH_PROFILE_DIR } else { Join-Path $env:USERPROFILE '.dsh\profiles\desktop' }
$dshHome = if ($env:DSH_HOME) { $env:DSH_HOME } else { Join-Path $env:USERPROFILE '.dsh' }
$profilePackage = Join-Path $profileDir 'package.json'
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$backupRoot = Join-Path (Join-Path $dshHome '_backup') "$stamp-dsh-workspace-groups-rollback"
$utf8 = [System.Text.UTF8Encoding]::new($false)

if (-not (Test-Path -LiteralPath $profilePackage)) { throw "找不到 profile 配置：$profilePackage" }
if (-not (Get-Command pnpm -ErrorAction SilentlyContinue)) { throw '找不到 pnpm，请先修复运行环境。' }
if (-not $PSCmdlet.ShouldProcess($profileDir, '从 profile 移除 dsh-workspace-groups')) { return }

New-Item -ItemType Directory -Path $backupRoot -Force | Out-Null
Copy-Item -LiteralPath $profilePackage -Destination (Join-Path $backupRoot 'package.json') -Force
$profile = Get-Content -LiteralPath $profilePackage -Raw -Encoding utf8 | ConvertFrom-Json
if ($null -ne $profile.dsh.profile.bundles) {
  $kept = @($profile.dsh.profile.bundles | Where-Object { $_ -ne 'dsh-workspace-groups' -and $_ -ne '@lzb354411/dsh-workspace-groups' })
  if ($profile.dsh.profile.PSObject.Properties.Name -contains 'bundles') { $profile.dsh.profile.bundles = $kept }
  else { $profile.dsh.profile | Add-Member -NotePropertyName bundles -NotePropertyValue $kept }
}
foreach ($name in @('dsh-workspace-groups', '@lzb354411/dsh-workspace-groups')) {
  if ($profile.dependencies.PSObject.Properties.Name -contains $name) {
    $profile.dependencies.PSObject.Properties.Remove($name)
  }
}
[System.IO.File]::WriteAllText($profilePackage, (($profile | ConvertTo-Json -Depth 100) + [Environment]::NewLine), $utf8)

Push-Location $profileDir
try {
  & pnpm install --config.auto-install-peers=false
  if ($LASTEXITCODE -ne 0) { throw "pnpm install 失败，退出码 $LASTEXITCODE" }
} catch {
  Copy-Item -LiteralPath (Join-Path $backupRoot 'package.json') -Destination $profilePackage -Force
  throw
} finally {
  Pop-Location
}

Write-Host '已从 profile 移除插件，官方工作区列表会在重启后恢复。'
Write-Host "备份位置：$backupRoot"
Write-Host '分组数据文件保留不动；需要时可在备份后手动删除。'

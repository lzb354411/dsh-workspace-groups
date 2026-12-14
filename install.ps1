[CmdletBinding(SupportsShouldProcess = $true)]
param(
[string]$Version = '0.2.0'
)

$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$profileDir = if ($env:DSH_PROFILE_DIR) { $env:DSH_PROFILE_DIR } else { Join-Path $env:USERPROFILE '.dsh\profiles\desktop' }
$dshHome = if ($env:DSH_HOME) { $env:DSH_HOME } else { Join-Path $env:USERPROFILE '.dsh' }
$profilePackage = Join-Path $profileDir 'package.json'
$targetParent = Join-Path (Join-Path $profileDir '_packages') $Version
$targetPlugin = Join-Path $targetParent 'dsh-workspace-groups'
$targetFork = Join-Path $targetParent 'dsh-workspace-groups-fork'
$sourcePlugin = if (Test-Path (Join-Path $here 'dsh-workspace-groups\package.json')) { Join-Path $here 'dsh-workspace-groups' } else { Join-Path $here 'plugin' }
$sourceFork = if (Test-Path (Join-Path $here 'dsh-workspace-groups-fork\package.json')) { Join-Path $here 'dsh-workspace-groups-fork' } else { Join-Path $here 'fork' }
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$backupRoot = Join-Path (Join-Path $dshHome '_backup') "$stamp-dsh-workspace-groups"
$utf8 = [System.Text.UTF8Encoding]::new($false)

function Set-JsonProp($Target, [string]$Name, $Value) {
  if ($Target.PSObject.Properties.Name -contains $Name) {
    $Target.$Name = $Value
  } else {
    $Target | Add-Member -NotePropertyName $Name -NotePropertyValue $Value
  }
}

function Read-JsonFile([string]$Path) {
  return Get-Content -LiteralPath $Path -Raw -Encoding utf8 | ConvertFrom-Json
}

function Write-JsonFile([string]$Path, $Value) {
  [System.IO.File]::WriteAllText($Path, (($Value | ConvertTo-Json -Depth 100) + [Environment]::NewLine), $utf8)
}

function Copy-Package([string]$Source, [string]$Target, [string[]]$Items) {
  if (Test-Path -LiteralPath $Target) {
    Copy-Item -LiteralPath $Target -Destination (Join-Path $backupRoot (Split-Path $Target -Leaf)) -Recurse -Force
    Remove-Item -LiteralPath $Target -Recurse -Force
  }
  New-Item -ItemType Directory -Path $Target -Force | Out-Null
  foreach ($item in $Items) {
    Copy-Item -LiteralPath (Join-Path $Source $item) -Destination $Target -Recurse -Force
  }
}

if (-not (Test-Path -LiteralPath $profilePackage)) { throw "找不到 profile 配置：$profilePackage" }
if (-not (Test-Path -LiteralPath (Join-Path $sourcePlugin 'package.json'))) { throw "找不到插件包：$sourcePlugin" }
if (-not (Test-Path -LiteralPath (Join-Path $sourceFork 'package.json'))) { throw "找不到 fork 包：$sourceFork" }
if (-not (Get-Command pnpm -ErrorAction SilentlyContinue)) { throw '找不到 pnpm，请先修复运行环境。' }

$pluginManifest = Read-JsonFile (Join-Path $sourcePlugin 'package.json')
$forkManifest = Read-JsonFile (Join-Path $sourceFork 'package.json')
if ($pluginManifest.name -ne '@lzb354411/dsh-workspace-groups') { throw "插件包名不正确：$($pluginManifest.name)" }
if ($forkManifest.name -ne '@deepseek-ai/dsh-client-ui-workspace') { throw "fork 包名不正确：$($forkManifest.name)" }
if ($pluginManifest.version -ne $Version) { throw "插件包版本 $($pluginManifest.version) 与 -Version $Version 不一致（归档内版本对不上）" }

# 宿主版本闸：0.2.0 起只支持 DSH 0.3.0-rc.1 线；装的宿主不对就当场停，别装完才发现插件被拒载
$installRoot = if ($env:DSH_INSTALL_DIR) { Split-Path -Parent (Split-Path -Parent (Split-Path -Parent $env:DSH_INSTALL_DIR)) } else { $null }
if ($installRoot) {
  $hostExe = Join-Path $installRoot 'DeepSeek Harness.exe'
  if (Test-Path -LiteralPath $hostExe) {
    $hostVersion = (Get-Item -LiteralPath $hostExe).VersionInfo.FileVersion
    if ($hostVersion -and ($hostVersion -notlike '0.3.*')) {
      throw "宿主版本 $hostVersion 不在本插件支持的范围内（需要 DSH 0.3.0-rc.1 及 0.3.x）。请先升级 DSH，或改用对应版本的插件归档。"
    }
  }
}

if (-not $PSCmdlet.ShouldProcess($profileDir, "安装 dsh-workspace-groups $Version 到实装侧")) { return }

New-Item -ItemType Directory -Path $backupRoot -Force | Out-Null
Copy-Item -LiteralPath $profilePackage -Destination (Join-Path $backupRoot 'package.json') -Force
Copy-Package $sourcePlugin $targetPlugin @('lib', 'cordis.patch.yml', 'locale', 'icon.svg', 'package.json', 'README.md', 'LICENSE', 'NOTICE.md', 'SECURITY.md')
Copy-Package $sourceFork $targetFork @('lib', 'package.json', 'README.md', 'LICENSE')

$installedPluginPath = Join-Path $targetPlugin 'package.json'
$installedPlugin = Read-JsonFile $installedPluginPath
$installedPlugin.dependencies.'@deepseek-ai/dsh-client-ui-workspace' = 'file:../dsh-workspace-groups-fork'
Write-JsonFile $installedPluginPath $installedPlugin

$profile = Read-JsonFile $profilePackage
if ($null -eq $profile.dsh) { Set-JsonProp $profile 'dsh' ([pscustomobject]@{}) }
if ($null -eq $profile.dsh.profile) { Set-JsonProp $profile.dsh 'profile' ([pscustomobject]@{}) }
$bundles = @($profile.dsh.profile.bundles | Where-Object { $_ -ne 'dsh-workspace-groups' -and $_ -ne '@lzb354411/dsh-workspace-groups' })
$bundles += '@lzb354411/dsh-workspace-groups'
Set-JsonProp $profile.dsh.profile 'bundles' $bundles
if ($null -eq $profile.dependencies) { Set-JsonProp $profile 'dependencies' ([pscustomobject]@{}) }
Set-JsonProp $profile.dependencies '@lzb354411/dsh-workspace-groups' ('file:' + ($targetPlugin -replace '\\', '/'))
if ($profile.dependencies.PSObject.Properties.Name -contains 'dsh-workspace-groups') {
  $profile.dependencies.PSObject.Properties.Remove('dsh-workspace-groups')
}
Write-JsonFile $profilePackage $profile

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

Write-Host "安装完成：$targetPlugin"
Write-Host "备份位置：$backupRoot"
Write-Host '请重启 DSH，然后在侧栏确认「＋ 新建分组」可见。'

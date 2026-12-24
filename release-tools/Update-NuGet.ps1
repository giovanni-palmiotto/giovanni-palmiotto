[CmdletBinding()]
param([Parameter(Mandatory)][string]$Solution)

$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$matrix = 'Directory.Packages.props'
if (!(Test-Path -LiteralPath $matrix -PathType Leaf)) { throw 'Run this command from a .NET repository root.' }

dotnet restore $Solution --locked-mode
$report = dotnet package list --project $Solution --outdated --no-restore --format json --output-version 1 | ConvertFrom-Json
if ($report.version -ne 1) { throw 'Unknown dotnet package list schema.' }
$latest = @{}
foreach ($project in $report.projects) {
    foreach ($framework in $project.frameworks) {
        foreach ($dependency in $framework.topLevelPackages) {
            if ($dependency.latestVersion -match '^\d+(\.\d+){1,3}$') {
                $candidate = [version]$dependency.latestVersion
                if (!$latest.ContainsKey($dependency.id) -or $candidate -lt [version]$latest[$dependency.id]) {
                    $latest[$dependency.id] = $dependency.latestVersion
                }
            }
        }
    }
}

$document = [Xml.XmlDocument]::new()
$document.PreserveWhitespace = $true
$document.Load((Resolve-Path -LiteralPath $matrix).Path)
$changed = $false
$packages = $document.SelectNodes('/Project/ItemGroup/PackageVersion')
foreach ($pattern in 'OpenCvSharp4*','Whisper.net*') {
    $group = @($packages | Where-Object { $_.GetAttribute('Include') -like $pattern })
    $candidateVersions = @($group | ForEach-Object {
        $id = $_.GetAttribute('Include')
        if ($latest.ContainsKey($id)) { $latest[$id] } else { $_.GetAttribute('Version') }
    } | Select-Object -Unique)
    if ($candidateVersions.Count -gt 1) {
        Write-Host "Waiting for matching releases for $pattern."
        foreach ($member in $group) { $latest.Remove($member.GetAttribute('Include')) }
    }
}
foreach ($package in $packages) {
    $id = $package.GetAttribute('Include')
    $current = $package.GetAttribute('Version')
    if (!$latest.ContainsKey($id)) { continue }
    if ($current -notmatch '^\d+(\.\d+){1,3}$') {
        Write-Host "$id has a managed version property. Latest stable candidate: $($latest[$id])."
        continue
    }
    if ([version]$latest[$id] -gt [version]$current) {
        Write-Host "$id $current -> $($latest[$id])"
        $package.SetAttribute('Version', $latest[$id])
        $changed = $true
    }
}

if (!$changed) {
    Write-Host 'No automatic stable updates are available.'
    return
}
$document.Save((Resolve-Path -LiteralPath $matrix).Path)
dotnet restore $Solution --force-evaluate -p:RestoreLockedMode=false
dotnet restore $Solution --locked-mode

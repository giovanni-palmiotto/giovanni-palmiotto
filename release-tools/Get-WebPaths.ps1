# Enumerate a single checkout, using Git spelling even on case-insensitive disks.
[CmdletBinding()]
param([Parameter(Mandatory)][string]$Repository)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath $Repository).ProviderPath
if (!(Test-Path -LiteralPath (Join-Path $root '.git'))) {
    throw "Use a repository root for the naming check. Received $root"
}

$raw = git -C $root ls-files -z --cached --others --exclude-standard
if ($LASTEXITCODE) { throw "Cannot list files in $root." }
$paths = ($raw -join [char]10).Split([char]0, [StringSplitOptions]::RemoveEmptyEntries)
$projects = @{}
foreach ($path in $paths) {
    if ($path -cmatch '^([^/]+)/[^/]+\.csproj$') { $projects[$Matches[1]] = $true }
}
foreach ($path in $paths) {
    # Ignore removed files and nested tool checkouts, including the CI helper repo.
    if ($path.EndsWith('/') -or !(Test-Path -LiteralPath (Join-Path $root $path) -PathType Leaf)) { continue }
    $parts = $path.Split('/')
    if ($parts[0].StartsWith('.') -or $path -ceq 'NuGet.Config') { continue }

    # .NET folders and Razor/component names have separate conventions. Apply the
    # web rules inside wwwroot and to standalone frontend sources and tooling.
    $relative = $path
    if ($projects.Count -and $path -cmatch '^tests/TestAssets/(.+)$') {
        # A shared .NET fixture directory, outside the public web roots.
        $relative = $Matches[1]
    } elseif ($projects.ContainsKey($parts[0])) {
        if ($path -match '^[^/]+/(wwwroot/.+)$') {
            $relative = $Matches[1]
        } elseif ($path -match '\.(?:css|scss|sass|less|[cm]?[jt]sx?|html?)$' -and
                  $path -notmatch '\.(?:razor|cshtml)\.(?:js|css)$') {
            if ($parts[0] -match '\.Tests$' -and $parts[1] -eq 'Fixtures') { continue }
            $relative = $parts[-1]
        } else {
            continue
        }
    }
    [pscustomobject]@{
        Path = $path
        Relative = $relative
        Name = $parts[-1]
        Extension = [IO.Path]::GetExtension($parts[-1]).ToLowerInvariant()
    }
}

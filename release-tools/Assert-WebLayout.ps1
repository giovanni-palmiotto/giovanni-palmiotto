[CmdletBinding()]
param([string]$Repository = '.')

$ErrorActionPreference = 'Stop'
$errorsFound = [Collections.Generic.SortedSet[string]]::new([StringComparer]::Ordinal)
$count = 0
$kebab = '[a-z0-9]+(?:-[a-z0-9]+)*'
$folders = [Collections.Generic.HashSet[string]]::new([StringComparer]::Ordinal)

foreach ($entry in (& "$PSScriptRoot/Get-WebPaths.ps1" -Repository $Repository)) {
    $parts = $entry.Relative.Split('/')
    for ($i = 0; $i -lt $parts.Length - 1; $i++) {
        $folder = $parts[$i]
        if ($folders.Add($folder) -and $folder -cnotmatch "^$kebab$") {
            [void]$errorsFound.Add("Use lowercase kebab-case for folder '$folder' in $($entry.Path)")
        }
    }

    $pattern = switch -Regex ($entry.Extension) {
        '^\.(?:[cm]?[jt]sx?|html?|css|scss|sass|less|svelte|vue|astro|sh|bat|ya?ml|webmanifest|config|graphql)$' {
            # Permit .test.ts, .config.ts, .module.css, .d.ts and similar qualifiers.
            "^$kebab(?:\.$kebab)+$"
        }
        '^\.md$' {
            # These published release-tool guides share the existing lowercase URLs.
            if ($entry.Path -cnotmatch '^release-tools/(?:dotnet-layout|web-layout|asset-naming)\.md$') {
                '^[A-Z0-9]+(?:-[A-Z0-9]+)*\.md$'
            }
        }
        '^\.ps1$' { '^[A-Z][a-z]+-[A-Z][A-Za-z0-9]*\.ps1$' }
        '^\.py$'  { '^(?:[a-z][a-z0-9]*(?:_[a-z0-9]+)*|__init__|__main__)\.py$' }
    }
    if (!$pattern) { continue }
    $count++
    if ($entry.Name -cnotmatch $pattern) {
        [void]$errorsFound.Add("Invalid web source, script or document name '$($entry.Path)'")
    }
}
if ($errorsFound.Count) {
    throw ("See web-layout.md." + [Environment]::NewLine + ($errorsFound -join [Environment]::NewLine))
}
Write-Host "Web layout verified for $count source, script and documentation files."

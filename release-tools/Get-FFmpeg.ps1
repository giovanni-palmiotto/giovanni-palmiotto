[CmdletBinding()]
param([string]$Destination, [switch]$ProbeOnly)

$ErrorActionPreference = 'Stop'
$manifestPath = Join-Path $PSScriptRoot 'ffmpeg.json'
$manifest = Get-Content -LiteralPath $manifestPath -Raw | ConvertFrom-Json
if ([System.Runtime.InteropServices.RuntimeInformation]::OSArchitecture -ne 'X64' -or
    ![System.Runtime.InteropServices.RuntimeInformation]::IsOSPlatform([System.Runtime.InteropServices.OSPlatform]::Windows)) {
    throw 'The shared FFmpeg manifest currently supports Windows x64.'
}
$release = $manifest.platforms.'win-x64'
$cache = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) "AppDev/FFmpeg/$($release.sha256)"
$null = New-Item -ItemType Directory -Path $cache -Force
$files = [ordered]@{
    'ffmpeg.exe' = 'bin/ffmpeg.exe'
    'ffprobe.exe' = 'bin/ffprobe.exe'
    'FFmpeg-LICENSE.txt' = 'LICENSE'
}

function Get-Checksum([string]$File) {
    $stream = [IO.File]::OpenRead($File)
    $algorithm = [Security.Cryptography.SHA256]::Create()
    try { return [BitConverter]::ToString($algorithm.ComputeHash($stream)).Replace('-', '') }
    finally {
        $algorithm.Dispose()
        $stream.Dispose()
    }
}

function Test-Checksum([string]$File, [string]$Expected) {
    return (Test-Path -LiteralPath $File -PathType Leaf) -and
        (Get-Checksum $File) -eq $Expected
}

$mutex = [Threading.Mutex]::new($false, "Local\AppDev-FFmpeg-$($release.sha256)")
$held = $false
try {
    try { $held = $mutex.WaitOne([TimeSpan]::FromMinutes(15)) }
    catch [Threading.AbandonedMutexException] { $held = $true }
    if (!$held) { throw 'Timed out while waiting for FFmpeg provisioning.' }
    $invalid = @($files.Keys | Where-Object {
        !(Test-Checksum (Join-Path $cache $_) $release.files.($files[$_]))
    })
    if ($invalid.Count) {
        $archive = Join-Path $cache 'download.zip'
        try {
            if (!(Test-Checksum $archive $release.sha256)) {
                [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
                $download = [Net.WebClient]::new()
                try { $download.DownloadFile($release.url, $archive) }
                finally { $download.Dispose() }
                if (!(Test-Checksum $archive $release.sha256)) { throw 'FFmpeg archive checksum mismatch.' }
            }
            Add-Type -AssemblyName System.IO.Compression.FileSystem
            $zip = [IO.Compression.ZipFile]::OpenRead($archive)
            try {
                foreach ($name in $invalid) {
                    $relative = $files[$name]
                    $entry = $zip.GetEntry("$($release.root)/$relative")
                    if ($null -eq $entry) { throw "Missing $relative in the FFmpeg archive." }
                    $target = Join-Path $cache $name
                    $staged = "$target.partial"
                    try {
                        [IO.Compression.ZipFileExtensions]::ExtractToFile($entry, $staged, $true)
                        if (!(Test-Checksum $staged $release.files.$relative)) { throw "$relative checksum mismatch." }
                        [IO.File]::Copy($staged, $target, $true)
                    }
                    finally { if ([IO.File]::Exists($staged)) { [IO.File]::Delete($staged) } }
                }
            }
            finally { $zip.Dispose() }
        }
        finally { if ([IO.File]::Exists($archive)) { [IO.File]::Delete($archive) } }
    }

    if ($Destination) {
        $null = New-Item -ItemType Directory -Force -Path $Destination
        foreach ($name in $files.Keys) {
            if ($ProbeOnly -and $name -eq 'ffmpeg.exe') { continue }
            $target = Join-Path $Destination $name
            if (!(Test-Checksum $target $release.files.($files[$name]))) {
                Copy-Item -LiteralPath (Join-Path $cache $name) -Destination $target -Force
            }
        }
        Copy-Item -LiteralPath $manifestPath -Destination (Join-Path $Destination 'ffmpeg.json') -Force
    }

    $cache
}
finally {
    if ($held) { $mutex.ReleaseMutex() }
    $mutex.Dispose()
}

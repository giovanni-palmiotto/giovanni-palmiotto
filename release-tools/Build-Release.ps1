[CmdletBinding()]
param(
    [Parameter(Mandatory)]
    [ValidateSet('VideoScrubber','InkTrace','AssetHangar','RightlyNamedAI','TrueBeatsAI','CafeOlimpico','WorldscaleRailworks')]
    [string]$Project,
    [string]$OutputDirectory,
    [switch]$ValidateOnly
)

$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$originalTools = $env:APPDEV_RELEASE_TOOLS
$originalInkTraceChecks = $env:INKTRACE_CHECKS_DIR
$repo = (Get-Location).Path
$web = $Project -in 'CafeOlimpico','WorldscaleRailworks'
$dotnet = if (!$web) { (Get-Command dotnet -CommandType Application).Source }
$archiveRoot = if ($OutputDirectory) { [IO.Path]::GetFullPath($OutputDirectory) }
               else { Join-Path $repo "artifacts/release/$([Guid]::NewGuid().ToString('N'))" }

$work = [IO.Directory]::CreateTempSubdirectory("AppDev-$Project-")
$originalPath = $env:PATH
$originalProbe = $env:FFprobe__Executable

function Test-BundledFFmpeg([string]$Path, [switch]$ProbeOnly) {
    $bundle = Join-Path $Path 'ffmpeg'
    $manifestFile = Join-Path $bundle 'ffmpeg.json'
    $manifest = Get-Content -LiteralPath $manifestFile -Raw | ConvertFrom-Json
    $expected = Get-FileHash -LiteralPath (Join-Path $PSScriptRoot 'ffmpeg.json')
    if ((Get-FileHash -LiteralPath $manifestFile).Hash -ne $expected.Hash) {
        throw 'Published FFmpeg manifest differs from the build manifest.'
    }
    $null = Get-Item -LiteralPath (Join-Path $bundle 'FFmpeg-LICENSE.txt')
    $names = if ($ProbeOnly) { @('ffprobe.exe') } else { @('ffmpeg.exe','ffprobe.exe') }
    if ($ProbeOnly -and (Test-Path -LiteralPath (Join-Path $bundle 'ffmpeg.exe'))) {
        throw 'This package needs only ffprobe.'
    }
    foreach ($name in $names) {
        $path = Join-Path $bundle $name
        if ((Get-FileHash -LiteralPath $path).Hash -ne $manifest.platforms.'win-x64'.files."bin/$name") {
            throw "Published $name hash mismatch."
        }
        $versionLine = & $path -version | Select-Object -First 1
        if ($versionLine -notmatch "version $([regex]::Escape($manifest.version))[- ]") {
            throw "Unexpected version in $path"
        }
        Write-Host $versionLine
    }
}

function Publish-Dotnet([string]$App, [string]$Target, [string[]]$Properties = @()) {
    & $dotnet publish $App -c Release -r win-x64 --self-contained true '-p:RestoreLockedMode=true' -o $Target @Properties
}

try {
    $env:APPDEV_RELEASE_TOOLS = $PSScriptRoot
    # Remove ambient executable installations while preserving the SDK and build tools.
    $env:PATH = ($originalPath -split [IO.Path]::PathSeparator | Where-Object {
        $folder = $_.Trim('"')
        $folder -and !(Test-Path -LiteralPath (Join-Path $folder 'ffmpeg.exe') -PathType Leaf) -and
            !(Test-Path -LiteralPath (Join-Path $folder 'ffprobe.exe') -PathType Leaf)
    }) -join [IO.Path]::PathSeparator
    Remove-Item Env:FFprobe__Executable -ErrorAction SilentlyContinue
    if (Get-Command ffmpeg.exe,ffprobe.exe -CommandType Application -ErrorAction SilentlyContinue) {
        throw 'An ambient FFmpeg installation is visible to the release tests.'
    }

    $tool = if ($Project -ne 'RightlyNamedAI') { & (Join-Path $PSScriptRoot 'Get-FFmpeg.ps1') }
    if ($web) {
        npm ci
        npm test
        npm run package
    } else {
        & $dotnet restore "$Project.slnx" --locked-mode
        & $dotnet build "$Project.slnx" -c Release --no-restore --nologo
        switch ($Project) {
            'AssetHangar' {
                & $dotnet test --solution AssetHangar.slnx -c Release --no-build
                & $dotnet format AssetHangar.slnx --verify-no-changes
                & ./build/Test-BuildChecks.ps1
            }
            'RightlyNamedAI' { & $dotnet test RightlyNamedAI.slnx -c Release --no-build --nologo }
            'InkTrace' {
                $env:INKTRACE_CHECKS_DIR = Join-Path $work.FullName 'inktrace-checks'
                $checks = if (Test-Path -LiteralPath 'InkTrace.Tests/InkTrace.Tests.csproj') { 'InkTrace.Tests' }
                          else { 'tests/InkTrace.Tests' }
                & $dotnet run --project $checks -c Release --no-build -- --extended --export
            }
            'VideoScrubber' {
                $sample = Join-Path $work.FullName 'test-pattern.mp4'
                & (Join-Path $tool 'ffmpeg.exe') -v error -f lavfi -i 'testsrc2=size=320x240:rate=30:duration=6' -an -c:v libx264 -g 15 -pix_fmt yuv420p $sample
                $checks = if (Test-Path -LiteralPath 'VideoScrubber.Tests/VideoScrubber.Tests.csproj') { 'VideoScrubber.Tests' }
                          else { 'tools/VideoScrubber.Verify' }
                & $dotnet run --project $checks -c Release --no-build -- --selftest $work.FullName $sample
            }
            'TrueBeatsAI' {
                $mp3 = Join-Path $work.FullName 'silence.mp3'
                $decoded = Join-Path $work.FullName 'decoded.wav'
                & (Join-Path $tool 'ffmpeg.exe') -v error -f lavfi -i 'anullsrc=r=44100:cl=stereo' -t 2 -c:a libmp3lame $mp3
                & $dotnet 'TrueBeatsAI.Ui.Desktop/bin/Release/net10.0-windows/win-x64/TrueBeatsAI.dll' --audio prepare $mp3 $decoded | Out-Null
                $codec = & (Join-Path $tool 'ffprobe.exe') -v error -select_streams a:0 -show_entries stream=codec_name -of 'default=noprint_wrappers=1:nokey=1' $decoded
                if ($codec -ne 'pcm_s16le') { throw 'TrueBeatsAI did not decode the MP3 fixture to PCM.' }
            }
        }
    }
    if ($ValidateOnly) { return }
    if (Test-Path -LiteralPath $archiveRoot) { throw "Choose a new output directory: $archiveRoot" }
    $null = New-Item -ItemType Directory -Path $archiveRoot

    $targets = switch ($Project) {
        'AssetHangar' { 'AssetHangar.Ui.Web'; 'AssetHangar.Ui.Desktop' }
        default { if (!$web) { "$Project.Ui.Desktop" } else { $Project } }
    }
    foreach ($app in $targets) {
        $stage = Join-Path $work.FullName $app
        switch ($Project) {
            'AssetHangar' {
                Publish-Dotnet $app $stage
                Test-BundledFFmpeg $stage -ProbeOnly
            }
            'VideoScrubber' {
                Publish-Dotnet $app $stage
                Test-BundledFFmpeg $stage
            }
            'InkTrace' {
                # Older InkTrace tags also pull the latest shared release tools.
                $publishScript = './build/Publish-InkTrace.ps1'
                if (!(Test-Path -LiteralPath $publishScript -PathType Leaf)) {
                    $publishScript = './build/Publish.ps1'
                }
                & $publishScript -OutputDirectory $stage
                Test-BundledFFmpeg $stage
            }
            'RightlyNamedAI' { Publish-Dotnet $app $stage }
            'TrueBeatsAI' { Publish-Dotnet $app $stage @('-p:BundleKilohearts=false') }
            default {
                $stage = Join-Path $repo "artifacts/publish/$app"
                if (!(Test-Path -LiteralPath (Join-Path $stage 'index.html'))) {
                    throw "Could not find the packaged site in $stage"
                }
            }
        }
        $suffix = if ($web) { 'web' } else { 'win-x64' }
        $archive = Join-Path $archiveRoot "$app-$suffix.zip"
        [IO.Compression.ZipFile]::CreateFromDirectory($stage, $archive, [IO.Compression.CompressionLevel]::Fastest, $false)
        Write-Host "Package: $archive"
    }
}
finally {
    $env:PATH = $originalPath
    $env:FFprobe__Executable = $originalProbe
    $env:APPDEV_RELEASE_TOOLS = $originalTools
    $env:INKTRACE_CHECKS_DIR = $originalInkTraceChecks
    if ($work.Parent.FullName -eq [IO.Path]::TrimEndingDirectorySeparator([IO.Path]::GetTempPath()) -and
        $work.Name.StartsWith("AppDev-$Project-") -and !$work.LinkTarget) {
        $work.Delete($true)
    }
}

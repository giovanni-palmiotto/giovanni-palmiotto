[CmdletBinding()]
param([string]$Repository = '.')

$ErrorActionPreference = 'Stop'
# Exact external filenames. Preserve LDraw aliases, face-api lookup keys and
# the original upstream font file. Keep this list synchronized with asset-naming.md.
$fixedNames = @(
    'public/samples/sample_brick_2x3.dat'
    'public/samples/sample_model.mpd'
    'FamQuest.Ui.Web/wwwroot/portrait/face_landmark_68_model.bin'
    'FamQuest.Ui.Web/wwwroot/portrait/face_landmark_68_model-weights_manifest.json'
    'FamQuest.Ui.Web/wwwroot/portrait/tiny_face_detector_model.bin'
    'FamQuest.Ui.Web/wwwroot/portrait/tiny_face_detector_model-weights_manifest.json'
    'PatinLibreMtl.Ui.Web/wwwroot/fonts/DSEG7Classic-Bold.woff2'
)
$errorsFound = [Collections.Generic.List[string]]::new()
$count = 0
foreach ($entry in (& "$PSScriptRoot/Get-WebPaths.ps1" -Repository $Repository)) {
    if ($entry.Extension -notmatch '^\.(?:avif|gif|ico|jpe?g|png|svgz?|webp|bmp|tiff?|exr|hdr|dds|ktx2?|psd|mp[34]|m4[av]|aac|flac|mov|wav|ogg|opus|webm|woff2?|ttf|otf|eot|blend|gltf|glb|fbx|obj|mtl|bin|dat|mpd|wasm|csv|json|txt|xml|pdf)$') { continue }
    if ($entry.Path -cin $fixedNames -or $entry.Name -cmatch '^(?:[A-Za-z0-9-]+-)?(?:OFL|LICENSE|NOTICE)\.txt$') { continue }
    if ($entry.Name.StartsWith('.') -or $entry.Path -ceq 'FamQuest-Game-Guide.pdf') { continue }

    $count++
    $stem = [IO.Path]::GetFileNameWithoutExtension($entry.Name)
    if ($entry.Name -cnotmatch '^[a-z0-9]+(?:-[a-z0-9]+)*(?:\.[a-z0-9]+(?:-[a-z0-9]+)*)+$') {
        $errorsFound.Add("Use lowercase kebab-case and lowercase extensions for $($entry.Path)")
    } elseif ($stem -cmatch '-(?:copy|final|new|old)(?:-\d+)?$') {
        $errorsFound.Add("Remove the version label in $($entry.Path)")
    } elseif ($entry.Extension -match '^\.(png|jpe?g|webp|tiff?|ktx2?)$' -and
              $stem -cmatch '-(?:albedo|basecolor|bump|normal|normalgl|normaldx|normal-gl|normal-dx|normal-open-gl|normal-direct-x|ambient-occlusion)(?:-\d+k)?$') {
        $errorsFound.Add("Use the texture suffixes in asset-naming.md for $($entry.Path)")
    }
}
if ($errorsFound.Count) { throw ($errorsFound -join [Environment]::NewLine) }
Write-Host "Asset naming verified for $count files."

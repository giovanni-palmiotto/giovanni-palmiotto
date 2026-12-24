# Shared release tools

The seven consumer repositories use the same Windows x64 release checks and ZIP builder. Clone this repository next to the apps or set `APPDEV_RELEASE_TOOLS` to this directory. From an app repository, run this command with its project name.

```powershell
../giovanni-palmiotto/release-tools/Build-Release.ps1 -Project VideoScrubber
```

Use `-ValidateOnly` to run checks without writing ZIPs. The default destination is a new subfolder under the app's `artifacts/release`. On a destination PC, extract the whole ZIP. The .NET ZIPs are self-contained Windows x64 builds. The two website ZIPs contain static files for the web server. AssetHangar's Windows Desktop host also needs WebView2. TrueBeatsAI's portable ZIP contains the core app. Its separate vendor package process adds the optional licensed effects.

## FFmpeg

`ffmpeg.json` is the single binary manifest. It records the selected build, source, license, archive checksum and the three extracted file hashes. `Get-FFmpeg.ps1` provisions the verified build into a per-user cache. Installers and application startup run no provisioning step.

- VideoScrubber and InkTrace ship ffmpeg and ffprobe in the application folder.
- AssetHangar Desktop and Web ship ffprobe and use it by default.
- CafeOlimpico and WorldscaleRailworks publish static files. Their FFmpeg-based development tools use the shared cache.
- TrueBeatsAI tests MP3 input with the shared tools.
- RightlyNamedAI gets its native OpenCV runtime from NuGet.

Run standalone Python tools that call FFmpeg through `Invoke-WithFFmpeg.ps1`. Change the manifest to move the whole workspace to a newer FFmpeg stable build. Use the vendor release archive and verify the archive and extracted file digests. The files included with the apps contain the vendor license and exact source reference. Supply the applicable corresponding source for the distributed build and its bundled components when distributing an app outside the workspace.

## NuGet and GitHub Actions

The .NET repositories pin direct versions centrally and commit the resolved lock files. The scheduled update workflow selects stable versions, regenerates the whole solution's locks, runs the common build and tests, and opens a pull request. Syncfusion's shared version property is reviewed separately against the applicable license. Release builds restore in locked mode and repeat validation before uploading ZIPs.

The workflows check out `giovanni-palmiotto/giovanni-palmiotto` and record the tooling revision beside the release ZIPs. On GitHub, allow Actions to create pull requests in the .NET repositories, and add the existing Syncfusion key as the `SYNCFUSION_LICENSE_KEY` Actions secret for the RightlyNamedAI PDF tests. Use workflow dispatch or a `v*` tag to build release artifacts. GitHub Actions stores the ZIPs with the run.

## Project layout

See the [.NET naming and folder guide](dotnet-layout.md) for project roles, test locations and the PowerShell layout check.

See [web project layout](web-layout.md) and [asset naming](asset-naming.md) for frontend files, media, compatibility rules and the two PowerShell naming checks.

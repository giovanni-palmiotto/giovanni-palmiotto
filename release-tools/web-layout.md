# Web project layout

Keep source, public files and developer tooling in the directories the application actually uses. Create a directory when it has a purpose. Preserve the host's entry points and published deployment paths.

| Area | Convention | Example |
| --- | --- | --- |
| Frontend code and subdirectories | Lowercase kebab-case | `src/game/crane-auto.ts` |
| Styles and browser scripts | Lowercase kebab-case | `src/build-menu.css`, `wwwroot/js/grid-fit.js` |
| Framework and tooling suffixes | Retain meaningful dot-separated suffixes | `vite.config.ts`, `types.d.ts`, `rail-view.test.ts` |
| Test sources | Follow the source naming convention in `tests/` | `tests/test-special-sound.mjs` |
| Developer tools | Keep the tool's language convention | `tools/export_rocks.py`, `tools/build-profile.mjs` |
| PowerShell | Verb-Noun with PascalCase names | `scripts/windows/Install-MonAgenda.ps1` |
| Markdown | Uppercase words separated by hyphens | `docs/VISUAL-GUIDE.md` |
| Media, models, fonts and data | Follow the [asset guide](asset-naming.md) | `public/station/bench-base-color.webp` |

Use `src/` for application code in a single frontend. A client and server can keep distinct roots such as `client/src/` and `server/`. Use the framework's existing static root, such as `public/`, `client/public/` or `wwwroot/`. Keep reference material out of the published site unless it is intended for users.

## Boundaries

- Follow the [.NET layout](dotnet-layout.md) for project directories, namespaces, Razor components and their colocated styles or scripts. The web rules apply under each project's `wwwroot/` and to standalone frontend filenames.
- Keep framework settings, vendor contracts, existing numbered database migrations and published launcher names stable. Use the existing lowercase URLs for these release-tool guides.
- Update exact casing in static and dynamic imports, CSS URLs, manifests, loaders, service workers, scripts, packaging, test source and documentation. Route old deployed URLs to their canonical targets when clients may still request them.
- Change case through a temporary name with two `git mv` operations on case-insensitive disks. Git needs to record the exact directory and filename spelling.

## Checking a checkout

With the shared tools cloned alongside the application, run both commands in PowerShell 7 from the application repository root.

```powershell
& ../giovanni-palmiotto/release-tools/Assert-WebLayout.ps1
& ../giovanni-palmiotto/release-tools/Assert-AssetNaming.ps1
```

Both accept `-Repository` with a path to a single Git checkout. The checks read tracked paths and unignored new files. They skip deleted files, top-level dot paths and the nested shared-tools checkout. They check spelling only. Review URL compatibility, import resolution and generated packages separately.

On GitHub the checks run for pull requests and manual dispatches. Existing release workflows check names before packaging. Publish changes to the shared scripts on `main` in the tools repository before updating the consumer workflows.

# .NET solution layout

Each app has one `Product.slnx` in the repository root. Use the product spelling already established by its solution. Keep `global.json` and `Directory.Build.props` at the same level. Put shared NuGet versions in `Directory.Packages.props` when the solution uses packages.

## Projects

Name the folder, project file stem and root namespace identically. Keep projects as siblings of the solution file. For example, the domain project is `Product.Domain/Product.Domain.csproj`. An application can retain its published executable name.

| Role | Responsibility |
| --- | --- |
| `.Domain` | Models, invariants, calculations and contracts independent of the host |
| `.Application` | Workflows that coordinate domain logic, when needed |
| `.Infrastructure` | Storage, networking, external programs and operating system services |
| `.AI` | AI integrations, inference and prompts |
| `.Ui.Components` | Reusable controls and UI resources |
| `.Ui.Desktop`, `.Ui.Web` | Desktop and web entry points |
| `.Tests`, `.<Layer>.Tests` | Dedicated test projects, including executable checks |

Keep specialized roles such as Engine, Resources, LanHost, Scraper and Extraction where they serve a distinct purpose. Add a layer only when it has a responsibility. Use PascalCase for .NET files and source folders, `Models` for model groups and `Theme` for WPF resources. Preserve framework entry points, code-behind pairs, generated migrations and external identifiers.

Group test projects under the **virtual** `/Tests/` folder in the solution. Their physical folders sit beside the production projects. A root `tests/` folder may hold fixtures and standalone scripts.

## Support folders

| Directory | Contents |
| --- | --- |
| `build/` | MSBuild support files, compilation, packaging and release checks |
| `tools/` | Standalone developer tools, launchers, sample generators, model training and diagnostics |
| `docs/` | Design decisions, setup and reference material |
| `artifacts/` | Ignored generated outputs, downloads and packages |

## Checking a change

From an app repository with the shared tools checked out alongside it, run the following in PowerShell.

```powershell
& ../giovanni-palmiotto/release-tools/Assert-ProjectLayout.ps1 -Solution Product.slnx
```

Substitute the app's actual solution name. The check reads the solution and Git paths, validates the root configuration, spelling, project roles and test grouping, and reports omitted projects. It does not execute application or test code. Review namespaces, resource links, generated paths and layer responsibilities during code review.

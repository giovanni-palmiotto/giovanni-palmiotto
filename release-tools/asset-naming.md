# Asset naming

Use lowercase words separated by hyphens and a lowercase extension. Keep names descriptive and stable so that a new export can replace the previous file at the same URL. Omit spaces, underscores and working labels such as `-copy`, `-final`, `-new` and `-old`.

Group related assets by purpose under the application's existing public or source directory. Use a shared stem for related files. Put language codes at the end of localized filenames, as in `badge-en.png` and `badge-fr.png`. Keep models, reference captures and Blender source files out of a public directory unless the client loads them.

## Material maps

| Content | Example |
| --- | --- |
| Base color | `bench-base-color.webp` |
| OpenGL normal map | `bench-normal-opengl.webp` |
| DirectX normal map | `bench-normal-directx.webp` |
| Occlusion, roughness and metallic in red, green and blue | `bench-orm.webp` |
| Single-channel maps | `ice-height-4k.png`, `boards-roughness.png`, `rail-metallic.png`, `rail-ao.png` |

Place an optional resolution suffix after the map type. Confirm the normal convention and channel packing from the source or loader before renaming. A filename change leaves the pixel data and embedded model resources unchanged.

## Keeping references valid

- Update source paths, manifests, generator inputs and outputs, catalogs, captions and documentation together. Retain external source URLs and provenance.
- Preserve published links using server mappings or build-time aliases for files already shipped. Keep one source asset per distinct file. Code and new links should use the canonical path.
- Keep identifiers required by importers, vendor model manifests, original font files, license notices and published downloads. The explicit exceptions in [Assert-AssetNaming.ps1](Assert-AssetNaming.ps1) cover LDraw sample IDs, face-api weights and manifests, the upstream display font and a published game guide. Document the reason for any future exception.
- Leave internal references in packed binary files intact. Update the scripts that generate or consume those files and check any external dependencies.

Use the [web layout commands](web-layout.md#checking-a-checkout) to check the names in one checkout. The checks cannot determine map orientation, evaluate application routes or inspect packed file content.

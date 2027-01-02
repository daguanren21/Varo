# @varo-ui/cli

Install editable Varo component and Block source for your target platform.

## Start a component library

```bash
pnpm dlx @varo-ui/cli init my-kit --target weapp-react --style panda
cd my-kit
pnpm install
pnpm build
# After editing src/components/ui:
pnpm dlx @varo-ui/cli export @local/brand-button > brand-button.json
```

`init [directory]` defaults to the current directory, `weapp` and `hybrid`. Use `weapp-react`, `weapp` or `h5` with `tailwind`, `stylex`, `hybrid` (both) or `panda` ([weapp-pandacss](https://panda.weapp.dev/)). New projects include `dev` and `build` scripts, compiler configuration and an interactive example. Panda scripts generate `src/styled-system` first. No packages are installed or scripts executed by `init`. Supply your own WeChat AppID.

With an existing `package.json`, `init` adds only the editable kit sources and registry settings. Keep your existing application and [wire the selected styling tools](https://varo.weapp.dev/en/guide/shadcn-mode#ui-kit). `init` never takes `--force`. For just the component source use `add templates/ui-kit` (hybrid without project settings), `templates/ui-kit-tailwind`, `templates/ui-kit-stylex` or `templates/ui-kit-panda`.

`varo.json` records `target`, `style` and a `registries` map. Explicit `--target` wins. `style` selects the bundled `templates/ui-kit` source; changing it does not rewrite installed components. `@local` points to `varo.registry.json`, a standard item referencing your editable files. Its export includes the component, helpers and styles, not the demo app or build configuration.

With a project `style`, `add` reuses byte-identical files without rewriting shared helpers. A differing file still stops the entire install unless `--force` is set. The programmatic installer offers this as `reuseUnchanged: true` (off by default); preview lists all existing destinations without downloading their content.

## Typed component variants

`varo add --target weapp-react utils/variants` installs the [editable recipe helper](https://varo.weapp.dev/en/guide/shadcn-mode#variants) and target-specific `cn` without any styled component. Use `weapp` for Wevu or `h5` for Vue. `init` includes the helper, `src/components/ui/brand.variants.ts` for choices and compounds, and `brand.styles.ts` for the selected styling system. Button, Input, Card, Badge and Switch install their own recipes and accept `classNames` for part-level customization.

## Usage

```bash
pnpm dlx @varo-ui/cli add --target h5 button input card
pnpm dlx @varo-ui/cli add --target weapp button input card
```

The CLI copies source into your project for that platform's renderer. It keeps existing files unless you pass `--force`, which replaces them without merging local changes. Install the npm dependencies listed in the output yourself.

## Preview and update editable components

```bash
varo diff button input
varo update button input --dry-run --json
varo update button input
varo diff
varo update --all
```

Commit `varo.lock.json` with the installed sources. CLI `init` and `add` record the requested items, their exact profiles, source fingerprints and digests of the installed files **after** import relocation. The lock contains neither file bodies nor registry URLs or bearer tokens. Application entries, compiler configuration and `package.json` are not updated. The programmatic installer and `previewRegistryInstall` retain their existing behavior and do not maintain this CLI lock.

`diff` and `update --dry-run` fetch the current dependency closure without writing files. Text patches run from local to incoming; binary, invalid UTF-8 or excessive changes show a size summary. Patches may contain private source; review before sharing. `--json` returns `target`, `applied`, `blocked`, `files` (path, status and optional patch or summary), `dependencies` and `devDependencies`. A successful preview exits 0 even if `blocked` is true. Real updates exit 1 on a conflict; operational errors also exit 1.

| Status                             | Action                                                                                                            |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `unchanged`, `adopt`               | Keep identical bytes. Record a baseline if missing or already reconciled.                                         |
| `add`, `update`                    | Add a new file to a tracked selection or replace an unedited file with its upstream version.                      |
| `local`, `deleted`, `retired`      | Leave local changes and local deletions intact when upstream is unchanged. Files no longer supplied stay on disk. |
| `conflict`, `untracked`, `foreign` | Stop the entire batch without writing. Both sides changed, a baseline is missing, or ownership differs.           |

For older projects, run `diff` with explicit items and target first. An update can adopt matching files without rewriting them; it will not infer ownership of different or missing files. To reconcile a conflict, save the local edits, restore the recorded or current upstream bytes, rerun `update`, then reapply the edits. No automatic merge or `update --force`. `add --force` is a separate, destructive reinstall of the selected closure.

No-argument `diff` and `update --all` use recorded requests. Use the same `@scope/item` or repeat an explicit `--registry` and any `--token-env` option. If several profiles are present, use `--target` to select one. A changed registry or incompatible target is not an upgrade. Use the CLI version containing the desired bundled sources. Review reported npm dependencies separately.

Run a single writer. A failed write attempts to restore the prior files and lock; if recovery is unsafe, preserve the reported backup paths. This does not guarantee crash recovery.

## Deployment profiles

`--target` accepts `h5`, `weapp`, `weapp-react`, `alipay`, `tt`, `xhs`, `donut-android`, `donut-ios`, or `donut-ohos`. Use `varo --help` for the current choices.

H5 uses browser source. `weapp-react` selects React TSX for WeChat, not Wevu SFCs. Each item in its closure must declare `weapp-react` in `platforms` and a complete `variants.react` source and dependency plan with `weapp` file targets. It never inherits Vue or Wevu files or dependencies. A React variant does not require or grant default Wevu support. For example, `number-keyboard` and `short-password` support `h5` and `weapp-react` but not `weapp`.

```bash
pnpm dlx @varo-ui/cli add --target weapp-react utils/react-page button input switch
```

The optional [page adapter](https://varo.weapp.dev/en/guide/installation#weapp-react-page) installs `src/lib/varo-react-page.ts`. Register a function component with `Page(createReactPage(View))` and read route parameters and visibility with `useReactPage()`. It does not install a template plugin or replace application configuration.

If the install includes `utils/react-host`, register `varoReactHosts()` from `./src/lib/varo-react-weapp-vite.ts` in `weapp.compilerPlugins` for dynamic rendering. See the [host plugin configuration](https://varo.weapp.dev/en/guide/installation#weapp-react-hosts).

React-only components (`swiper`), hooks (`hooks/use-request`) and utilities (`utils/react-host`) declare empty default `targets` and `files`, explicit `weapp-react` admission and a complete React plan. Components and hooks require `exportName` and a matching TSX or TS entry, respectively. Neither H5 nor Wevu can install these entries.

To [build your own library](https://varo.weapp.dev/en/guide/shadcn-mode#ui-kit), install `templates/ui-kit` with `--target weapp-react`, `--target weapp` or `--target h5`. The template combines editable styles and headless behavior without a styled Varo package.

For nested cards or grouped rows that exceed the stock dynamic template depth, install `utils/react-host` if needed and configure [maxDepth](https://varo.weapp.dev/en/guide/installation#weapp-react-depth) on the same `varoReactHosts()` plugin. Omitting it preserves the compiler's default depth.

Use the [React setup](https://varo.weapp.dev/en/guide/installation#weapp-react) for host dependencies, global styles, and page events. Other mini-program profiles use Wevu. Alipay, Douyin (`tt`), and Xiaohongshu (`xhs`) each use their named compiler platform. Donut profiles compile Weapp source for an Android, iOS, or OpenHarmony host. You still configure the application's AppID, permissions, SDK, signing, and host project.

H5 and Weapp are stable profiles. Other profiles are experimental and need separate IDE, device, and, for Donut, packaging checks. `add` explains this limitation in its output; `export` writes only JSON to stdout.

```bash
pnpm dlx @varo-ui/cli add --target alipay button input input-otp form checkbox switch drawer card
pnpm dlx @varo-ui/cli add --target donut-ios button input form drawer
```

Representative components available for the six experimental Wevu profiles are `button`, `input`, `input-otp`, `form`, `checkbox`, `switch`, `drawer`, `card`, and `icon`, with their utilities and themes. Check each manifest for the exact support list; other catalog and Agent items are not automatically included.

Repository native builds use `weapp-vite`/`wevu` 7.5.0; `@varo-ui/weapp` peers accept `>=7.2.1 <8`. Donut uses `weapp` compilation and selects its host with `mini-android`, `mini-ios`, or `mini-ohos` metadata. SDK setup, native packaging, and signing are separate from source installation.

Native manifests retain renderer-family `targets`, `files[].target`, `targetDependencies`, `targetDevDependencies`, and `targetRegistryDependencies` (`h5` or `weapp`). To admit additional deployment profiles, authors explicitly add `platforms`, for example:

```json
{
  "targets": ["h5", "weapp"],
  "platforms": ["alipay", "tt", "xhs", "donut-android", "donut-ios", "donut-ohos"]
}
```

Add this metadata to a complete native manifest; the fragment alone is not a Registry item. Every requested item and dependency must support the selected profile and declare its renderer. Missing support, unknown profile IDs, and incompatible renderer declarations fail before any consumer file is written, even with `--force`; the CLI never falls back to Weapp. H5 and Weapp installations continue to use `targets`, whether `platforms` is absent, empty, or contains only experimental profiles.

## Styles and native migration

`themes/base` contains tokens and foundation styles. Each component's manifest declares its CSS, and Agent units use the optional `themes/agent` dependency. Install a component with all its dependencies; copying only its renderer or the base stylesheet leaves required files out.

- **H5:** installed source imports the complete dependency CSS closure automatically.
- **Native source:** configure `weapp.styles` to include every installed `src/styles/*.css` in `app.vue`, with `varo.css` first. `apply-shared` SFCs must not import these page/global styles into component-local WXSS.
- **Native npm:** use `@varo-ui/weapp` root or `@varo-ui/weapp/components/v-button.vue` for native SFC source. Load `@varo-ui/weapp/style.css` through a local app stylesheet globally; see the [native package setup](../ui-weapp/README.md). The former Vue-native renderer and `@varo-ui/weapp/primitives` are removed, with no compatibility path.
- **H5 npm:** use `@varo-ui/h5` or `/primitives`, not the removed TypeScript `/source` export. `/style.css` and CSS-only `/source/style.css` remain available.

`add` does not configure your compiler, Tailwind pipeline, global style entries, AppID, or vendor host. The repository's `apps/platform-smoke/vite.config.mjs` demonstrates native source loading with the full installed style closure.

## Agent source units

```bash
# Minimal chat closure
pnpm dlx @varo-ui/cli add --target h5 blocks/agent-chat
pnpm dlx @varo-ui/cli add --target weapp blocks/agent-chat

# Deliberately opt into the whole suite
pnpm dlx @varo-ui/cli add --target h5 components/agent-ui
```

`components/agent-presentation` provides shared pure types and helpers. Under `components/`, you can install `agent-conversation`, `agent-workspace`, `agent-advanced`, and `agent-rag` separately. `agent-ui` installs the full suite and is not an alias for an older package. `blocks/agent-chat` installs only conversation dependencies, leaving out advanced, RAG, and fine-tuning files. These units support H5 and Weapp; other profiles need their own manifest declarations. Your application handles approval, networking, retries, and cancellation.

## Third-party registries

Register sources with repeated `init --registry @scope=source` options or put them in your project's `varo.json`:

```json
{
  "target": "weapp-react",
  "registries": {
    "@local": "./varo.registry.json",
    "@shared": "../team/registry.json",
    "@design": "https://ui.example.org/design/"
  }
}
```

`varo add @shared/notice @design/blocks/order` resolves each source's dependencies separately and preflights the whole batch for conflicting destinations. Relative roots start at the project directory. An unknown scope never falls back to the bundled source. For each source choose a Varo directory, standard catalog or individual item JSON. Unqualified names still select the bundled Registry unless a single source is given explicitly with `--registry`.

For private `add`, `export`, `diff` or `update`, set a bearer token outside the project and pass **only the environment variable name**, e.g. `varo add --registry https://ui.example.org/design/ --token-env TEAM_REGISTRY_TOKEN notice`. The command requires an explicit HTTPS URL and restricts authenticated requests to its origin and directory (the containing directory for a JSON URL). Redirects and out-of-root requests are refused. Do not put secrets in a manifest or URL. Review the code from any registry before using it.

Install from an independently maintained Varo Registry without contributing it upstream:

```bash
pnpm dlx @varo-ui/cli add --registry ./registry --target h5 blocks/my-block
pnpm dlx @varo-ui/cli add --registry https://ui.example.com/registry/ --target weapp blocks/my-block
```

For native Varo manifests, `--registry` selects a local directory or an HTTP(S) root with the same layout as Varo's authored `registry/`. For example, `blocks/my-block` loads `blocks/my-block/registry.json` below that root. A file's `from: "registry/blocks/my-block/weapp-vite.vue"` loads `blocks/my-block/weapp-vite.vue` below the same root. All transitive `registryDependencies`, including target-specific dependencies, resolve there; include those manifests and sources in your registry. There is no fallback to the bundled registry.

Only install sources you trust. Remote roots cannot contain credentials, queries, or fragments; redirects are rejected. Each HTTP response is limited to 10 MiB and 30 seconds. File destinations remain confined to the project's `src/`, with the same symlink, collision, no-clobber, and rollback protections as bundled installs. npm dependencies are reported, not installed.

## Standard shadcn-vue inputs

`add` and `export` also accept standard `registry.json` catalogs (`name`, `homepage`, `items`) and individual `registry-item.json` definitions. Keep the standard `files.path` / `files.type` fields; no Varo `from`, `to`, or `targets` fields are required.

```bash
pnpm dlx @varo-ui/cli add --registry ./registry.json hello-world
pnpm dlx @varo-ui/cli add --registry ./hello-world.json hello-world
pnpm dlx @varo-ui/cli add --registry https://ui.example.com/r/registry.json hello-world
pnpm dlx @varo-ui/cli export --registry ./registry.json hello-world > hello-world.json
```

Without inline `content`, file paths resolve relative to the selected manifest's directory. Published items with inline `content`, including empty strings, need no backing source file. A directory containing `registry.json` is also accepted; remote standard documents use explicit `.json` URLs rather than the native directory-root convention.

Standard definitions default to H5. A Varo export declares the exact profile in `meta.varo.target`, including values such as `"weapp"` or `"donut-ios"`. Imports preserve that profile when `--target` is omitted. An incompatible explicit `--target` or transitive item's profile is rejected, even when both profiles share the Weapp renderer. No Vue-to-Wevu or host conversion occurs. Native Varo registries retain their default Weapp target.

Default destinations preserve nested component directories:

| File type                              | Destination                |
| -------------------------------------- | -------------------------- |
| `registry:component`, `registry:block` | `src/components`           |
| `registry:ui`                          | `src/components/ui`        |
| `registry:hook`, `registry:composable` | `src/composables`          |
| `registry:lib`                         | `src/lib`                  |
| `registry:file`, `registry:page`       | Explicit `target` required |

Explicit targets win and must remain under `src/` (`~/src/...` is accepted). Consumer `components.json` aliases are resolved through the project's TypeScript/JSONC configuration. Imports between installed JS/TS/Vue script files are relocated with AST parsing when their destinations differ; unrelated code and npm imports are not rewritten.

Dependency names in a catalog resolve in that catalog. Individual item files can reference sibling `<name>.json` items; explicit HTTP(S) item URLs support cross-registry dependencies. Unknown names do not silently resolve to a public registry. Supported item/file types are `registry:block`, `registry:component`, `registry:ui`, `registry:hook`, `registry:composable`, `registry:lib`, `registry:page`, `registry:file`, `registry:theme`, and `registry:style`; file/page entries require an explicit target. This implements file-based registry inputs, not shadcn-vue project configuration: `css`, `cssVars`, `tailwind`, `envVars`, and style `extends` are rejected. Npm auto-install, framework conversion, `registry:base`, and `registry:font` are not supported.

## Export for shadcn-vue

Export an item and all dependencies for its selected target as a self-contained [shadcn-vue registry item](https://www.shadcn-vue.com/docs/registry/registry-item-json):

```bash
mkdir -p public/r
pnpm dlx @varo-ui/cli export --registry ./registry --target h5 blocks/my-block > public/r/my-block.json
# Serve public/ on your own static host, then run in an initialized shadcn-vue project:
pnpm dlx shadcn-vue@latest add https://ui.example.com/r/my-block.json
```

The JSON uses `registry:file`, inline `content`, and explicit `~/src/...` targets so shadcn-vue preserves Varo's installation paths. Transitive files and npm dependencies are included; no Varo-specific dependency names remain for the external installer to resolve. Use separate exports for each deployment profile. The export records `meta.varo.target`, but external installers do not enforce Varo's profile choice: use the matching project, runtime packages, and theme setup. This is registry-protocol compatibility, not Vue-to-Wevu conversion or native device certification.

Exports require valid UTF-8 file contents; non-UTF-8 bytes are rejected instead of silently replaced. `add` still copies binary assets byte-for-byte. Both installation and export reject destination trees where a file is also another file's parent directory, including case-insensitive conflicts.

Compatibility was exercised with shadcn-vue 2.8.2 in a project with `components.json` and a TypeScript path alias configuration. Other tools that delegate to shadcn-vue can consume the same hosted JSON. Varo's `add --registry` can also consume the exported single-item JSON directly.

## Programmatic API

`resolveRegistryItems()` is asynchronous for both local and remote registries. Existing synchronous consumers must add `await`; failures reject the returned Promise. `PlannedRegistryFile.sourcePath` identifies a local absolute path or HTTP(S) source. Inline published files additionally carry `content`, so their provenance path need not exist on disk. Pass `projectRoot` when resolving consumer-specific aliases programmatically.

Only the CLI automatically reads `varo.json`. Pass `registries: { '@team': './catalog.json' }` and `projectRoot` for programmatic named sources. Pass `registryToken` only with an explicit HTTPS `registryRoot`; it is not stored on the returned plan.

`RegistryTarget` identifies the selected deployment profile; `RegistryRenderer` identifies the `h5`/`weapp` source family. `RegistryInstallPlan.target` preserves the exact profile, while planned files keep their renderer in `target`. Standard imports normalize `items[].targets` to that renderer and retain the exact admitted profile in `items[].platforms`.

Repository tooling can import `registryProfiles`, `getRegistryProfile(target)`, and `isRegistryTarget(value)` from `@varo/registry/source`. `registryProfiles` is an immutable record keyed by profile ID; its records are also immutable. Each record contains `id`, `renderer`, `compilerPlatform` (`null` for H5), `host`, and `maturity`, with `variant` for React and `os` for Donut. The lookup rejects unknown IDs; it never chooses a fallback profile. Enumerate it with `Object.values(registryProfiles)` instead of maintaining a separate compiler/host table.

```ts
import { exportRegistryItem, resolveRegistryItems } from '@varo-ui/cli'

const plan = await resolveRegistryItems(['button'], { target: 'h5' })
const payload = await exportRegistryItem('blocks/my-block', {
  registryRoot: 'https://ui.example.com/registry/',
  target: 'h5',
})
```

## Repository development and verification

Edit components, Blocks, and utilities in root `registry/`, and styles in `registry/themes/`. Run `pnpm sync:registry` to update package renderers, native source, playground installations, and docs Agent source and support data. The CLI's `prepack` step separately copies the Registry into the published package. Generated files, including `packages/cli/registry/`, should not be edited directly.

From the repository root, run `pnpm check:generated` to detect outdated generated files and `pnpm check:architecture` to check runtime and tooling imports. After synchronization and package builds, `pnpm check:consumers` exercises packed packages and fresh source installations. It checks profile roundtrips and verifies that rejected dependency sets write no files. Public Varo packages use local tarballs; uncached third-party dependencies may need registry access. Use `pnpm check:consumers --react` for the React package and source fixtures or `pnpm check:consumers --ui-kit` for the custom library template.

`pnpm check:platforms` builds and checks the seven Wevu profiles. Artifacts are in `apps/platform-smoke/.generated/<profile>/dist/<compilerPlatform>`, with application files in the nested `dist/` directory. These checks cover compiler output and metadata. IDE and device behavior, Donut packaging, signing, and independent release review need separate verification.

[Installation guide](https://varo.weapp.dev/guide/installation) · [Repository](https://github.com/daguanren21/Varo)

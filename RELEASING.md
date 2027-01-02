# Releasing

Varo uses `repoctl` with pnpm native change intents and fixed package versioning.

The workspace scanner requires the explicit `@pnpm/logger` development peer because this repository disables `autoInstallPeers`.

## Git hooks

- `pnpm install` runs guarded hook installation. Restore hooks with `pnpm exec repo tooling hooks install`.
- `lefthook.yml` owns sequential staged ESLint, Stylelint and typechecking, commit-message validation, and pre-push lint/type checks.
- The installer migrates only repository-local Husky hook paths; global and custom hook paths remain unchanged.
- Partially staged changes are preserved. Failed fixers can leave changes staged; inspect the index before retrying.

## Release policy

- Seven user-facing `@varo-ui/*` packages ship as one fixed version; internal implementation packages are bundled and remain private.
- Stable releases are prepared from `main`.
- The initial `1.0.0` publish is authenticated locally because npm trusted publishing cannot be configured before the package pages exist.
- After that bootstrap publish, `.github/workflows/release.yml` publishes through GitHub Actions OIDC without `NPM_TOKEN`. The release job requires the [CI workflow](.github/workflows/ci.yml) to pass on the same commit, including for manual and recovery runs.
- If repoctl creates a new pre-release version commit during Release, the upload stops. Start a new Release run on that branch so CI verifies the version commit before upload.
- Documentation deploys to Cloudflare Workers through `.github/workflows/docs.yml`.

## Release commands

```bash
pnpm change
pnpm change status
pnpm exec repo release plan --json
pnpm exec repo release stable prepare
pnpm exec repo release stable publish
```

`repo release plan --json` previews version changes and release notes without consuming intents or running release hooks. `repo release stable prepare` is intended for CI and creates or updates the release pull request. `repo release stable publish` publishes already-versioned packages from `main`.

## Initial local publish

### 1. Authenticate

```bash
npm login
npm whoami
```

### 2. Verify the repository

```bash
pnpm install --frozen-lockfile
pnpm exec repo doctor --strict
pnpm --filter @varo/e2e exec playwright-core install chromium
pnpm check:full
```

`check:full` runs projection and architecture checks, repoctl's lint/typecheck/unit/build plan, fresh-build contracts, runner failure/cancellation checks, browser and native headless E2E, isolated consumers, and native artifact checks. Use it for releases: `pnpm exec repo check --full` only selects the root lint, typecheck, test, and build scripts and omits the additional Varo checks. Lint tasks are currently placeholders.

E2E runs without models or retries and writes a new `apps/e2e/.e2e/runs/<run-id>/run.json` plus framework artifacts. Failed or blocked runs return nonzero; keep the report from that run. `pnpm test:contracts` covers structure, not runtime behavior. CI installs Chromium with `--with-deps` for the runtime suites.

H5/preview `app.command` launches the playground's installed Vite CLI with the current Node executable. Install dependencies first; startup runs no package manager or install hooks. Avoid installs or builds during E2E, since rebuilding shared runtime modules can invalidate browser sessions.

Run `pnpm test:e2e:devtools` separately with an authenticated WeChat DevTools automation endpoint and registered local AppID. Browser preview, headless tests, compiler checks, and DevTools runs each cover different behavior; physical devices need separate checks.

The three CLI consumer tests allow 30 seconds for each `vue-tsc` process and 60 seconds per test, including installation and assertions. Compiler errors fail the tests. Ordinary unit-test timeouts are unchanged.

### 3. Record and apply the release intent

The initial intent uses a `major` bump. Because the public packages are a fixed group, they all resolve to `1.0.0`.

```bash
pnpm change --bump major --summary "Initial stable release of the Varo cross-runtime component system." @varo-ui/ai @varo-ui/cli @varo-ui/h5 @varo-ui/headless @varo-ui/theme @varo-ui/weapp
pnpm change status
pnpm version -r --no-git-checks
```

### 4. Review package contents

```bash
pnpm publish -r --dry-run --no-git-checks
```

### 5. Bootstrap npm package pages

The first local publish intentionally omits provenance because npm trusted publishers do not exist yet:

```bash
pnpm publish -r --access public --report-summary --no-git-checks
```

After npm reports every package at `1.0.0`, commit the version metadata and push `main`.

## Enable npm trusted publishing

Configure every package under `Settings -> Trusted publishing`:

- Provider: `GitHub Actions`
- Owner: `daguanren21`
- Repository: `Varo`
- Workflow file: `release.yml`
- Environment: empty

Packages:

- `@varo-ui/ai`
- `@varo-ui/cli`
- `@varo-ui/headless`
- `@varo-ui/theme`
- `@varo-ui/h5`
- `@varo-ui/react` (requires first-publish setup before OIDC publishing)
- `@varo-ui/weapp`

Private bundled implementation packages:

- `@varo/hooks`
- `@varo/primitives-h5`
- `@varo/shared`
- `@varo/utils`

The workflow grants `id-token: write` and enables npm provenance. It does not require a publish token.

## Subsequent CI releases

1. Add a pnpm change intent and merge it to `main`.
2. The release workflow creates or updates the release pull request.
3. Merge that release pull request.
4. The next `main` run publishes unpublished versions with npm OIDC and creates package tags and GitHub Releases.

Manual recovery is available through the workflow's `publish-unpublished` mode.

## Documentation deployment

The Workers workflow builds VitePress with `DOCS_BASE=/` and deploys:

Before the first run, add these GitHub Actions secrets in the repository `Settings -> Secrets and variables -> Actions`. If stored as environment secrets instead, use the `cloudflare-workers` environment.

- `CLOUDFLARE_API_TOKEN` — a scoped token with Account `Workers Scripts Edit` and, for the `weapp.dev` zone, `DNS Edit` and `Workers Routes Edit`.
- `CLOUDFLARE_ACCOUNT_ID` — the Cloudflare account containing the active `weapp.dev` zone.

```text
https://varo.weapp.dev/
```

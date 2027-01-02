# Build Your Own Block

Combine Base Kit components into a business block you can maintain locally, install through the CLI or contribute to Varo. The anonymized filter below is an **H5 Vue example** with no real APIs, credentials, private URLs or internal ticket IDs.

WeChat mini programs need their own implementation. Use a Wevu SFC, native nodes and component JSON for `weapp`, or TSX function components and Hooks for `weapp-react`. See [Product List and host plugin setup](/en/components/product-card#product-list). Changing the manifest target alone does not convert source.

## Installable Blocks

<MiniProgramBlocksGallery locale="en" />

## React on WeChat: Login Form {#login-form-react}

`LoginForm` is an editable function component built with Hooks, not an export of `@varo-ui/react`. This page handles a local submit event only. It never verifies a password, contacts a service, logs input or persists it. Use only the fictional number `00000000000` and the sample text `demo`. Do not enter real information.

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/login-form utils/react-page
```

Follow the [Login Form setup](/en/guide/installation#weapp-react-login) to enable dynamic rendering and load styles. Native password masking and keyboard confirmation require `varoReactHosts()` imported from `./src/lib/varo-react-weapp-vite.ts` and registered once in the build configuration. The form and feedback share a fragment at the page root, so the default depth of 4 includes even the raw text (`#text`).

Save this as `src/pages/login/view.tsx`:

```tsx
import { Text } from '@weapp-vite/react'
import { useState } from 'react'
import { LoginForm } from '../../components/blocks/login-form'

const demoPhone = '00000000000'

export function LoginDemo() {
  const [status, setStatus] = useState<'idle' | 'retry' | 'help' | 'on' | 'off'>('idle')

  return (
    <>
      <LoginForm
        title="Login demo"
        description="Use only the fictional number provided and the text demo. Do not enter real information."
        initialPhone={demoPhone}
        initialRemember={false}
        submitText="Run demo"
        error={status === 'retry' ? 'Restore the 11 zeros, enter demo again and retry.' : ''}
        onSubmit={({ phone, remember }) => {
          if (phone !== demoPhone) {
            setStatus('retry')
            return
          }
          setStatus(remember ? 'on' : 'off')
        }}
        onForgotPassword={() => setStatus('help')}
      />
      {status === 'help' && <Text>No recovery needed. Enter demo again.</Text>}
      {status === 'on' && <Text>Demo complete: Remember me is on.</Text>}
      {status === 'off' && <Text>Demo complete: Remember me is off.</Text>}
    </>
  )
}
```

Register the [page entry](/en/guide/installation#weapp-react-page) in `src/pages/login/index.ts`. Keep `index.json` alongside it (`{}` is enough) and add `pages/login/index` to the application's `pages` list.

```ts
import { createReactPage } from '../../lib/varo-react-page'
import { LoginDemo } from './view'

Page(createReactPage(LoginDemo))
```

`src/components/blocks/login-form.tsx` exports `LoginForm` and the types `LoginFormProps` and `LoginCredentials` by name. All props are optional:

- `initialPhone` defaults to `''` and `initialRemember` to `true`. Explicit `false` is respected. The form reads both only on mount. Change the React `key` to remount for a new identity. Ordinary rerenders preserve the draft.
- The form controls two [VInput](/en/components/input#weapp-react) fields and a 记住我 (Remember me) `VSwitch`. The phone is text, trimmed only in the submitted value. `type="password"` masks the display but preserves every space. Submission requires `onSubmit`, a nonblank phone and a password other than the empty string.
- Tapping the submit `VButton` or confirming in the current password field calls `onSubmit` with a fresh `LoginCredentials` object: `{ phone: string, password: string, remember: boolean }`. The 忘记密码？ (Forgot password?) button appears only with `onForgotPassword` and calls it without arguments. Both submission and recovery clear the password and discard queued input from the old password field, keeping the phone and switch. Internal `tap`, `input` and `change` events do not bubble out.
- `disabled` or `loading` locks editing, the switch, submission and recovery. The page controls `loading` and `error`. On failure, show a message without input values, unlock the form and let the user re-enter the sample text to retry. Customize copy and appearance with `title`, `description`, `submitText` (default 登录) and `className`.

## 1. Understand the layers

| Layer                   | Owns                                                 | Does not own                                       |
| ----------------------- | ---------------------------------------------------- | -------------------------------------------------- |
| **Headless / H5 Parts** | Neutral state/events; H5 Parts own DOM interaction   | Visual tokens, product copy, a native Vue renderer |
| **Base Kit / UI**       | Copied low-level component source and default styles | Remote data, permissions, domain models            |
| **Business wrappers**   | APIs, authz, field mapping, product copy             | Generic interaction state machines                 |
| **Blocks**              | Reusable screen sections and local composition       | Private backend details, one-off page glue         |

Keep blocks portable across projects by putting product-specific APIs in business wrappers.

## 2. Define the block contract

Define inputs and events before coding:

```ts
// Example contract for a local filter block
export interface StatusOption {
  label: string
  value: string
  disabled?: boolean
}

export interface FilterBarProps {
  /** Status options injected by the product layer */
  options: StatusOption[]
  /** Controlled selected values */
  modelValue?: string[]
  /** Disabled state */
  disabled?: boolean
}

export interface FilterBarEmits {
  (e: 'update:modelValue', value: string[]): void
  (e: 'change', value: string[]): void
}
```

Capture:

- Inputs: options, defaults, disabled
- Outputs: `update:modelValue` / `change`
- Local state: temporary UI state only
- Dependencies: Base Kit component names such as `select`
- Exclusions: remote dictionaries, auth, analytics SDKs, private domains

## 3. Choose Base Kit dependencies

Prefer dependencies from the app tree:

```text
src/components/ui/*
```

Do not import registry source paths directly from the block. Keep remote data and product policy in business wrappers.

Install the base component:

```bash
pnpm dlx @varo-ui/cli add --target h5 components/select
```

## 4. Create the local block

Recommended path:

```text
src/components/blocks/status-filter.vue
```

Minimal implementation:

```vue
<script setup lang="ts">
import { computed } from 'vue'
import { VSelect } from '../ui/select'

export interface StatusOption {
  label: string
  value: string
  disabled?: boolean
}

const props = withDefaults(
  defineProps<{
    options: StatusOption[]
    modelValue?: string[]
    disabled?: boolean
    placeholder?: string
  }>(),
  {
    modelValue: () => [],
    disabled: false,
    placeholder: 'Select statuses'
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: string[]]
  'change': [value: string[]]
}>()

const value = computed({
  get: () => props.modelValue,
  set: (next) => {
    const normalized = next ?? []
    emit('update:modelValue', normalized)
    emit('change', normalized)
  }
})
</script>

<template>
  <section class="status-filter">
    <header class="status-filter__head">
      <strong>Status filter</strong>
      <span>{{ value.length }} selected</span>
    </header>
    <VSelect
      v-model:value="value"
      multiple
      :disabled="disabled"
      :options="options"
      :placeholder="placeholder"
    />
  </section>
</template>
```

Requirements:

- typed props and emits
- small, readable layout
- no hard-coded product APIs

## 5. Test the block

Cover at least:

- initial render
- emitted values after interaction
- disabled behavior
- dependency boundaries (no network, no private env reads)

```ts
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import StatusFilter from '../status-filter.vue'

describe('StatusFilter', () => {
  it('keeps selected statuses under product control', async () => {
    const wrapper = mount(StatusFilter, {
      props: {
        options: [
          { label: 'Pending', value: 'pending' },
          { label: 'Done', value: 'done' }
        ],
        modelValue: []
      }
    })

    await wrapper.setProps({ modelValue: ['pending'] })
    expect(wrapper.props('modelValue')).toEqual(['pending'])
  })
})
```

## 6. Use and maintain it locally

```vue
<script setup lang="ts">
import { ref } from 'vue'
import StatusFilter from '@/components/blocks/status-filter.vue'

const statuses = ref<string[]>([])
const options = [
  { label: 'Pending', value: 'pending' },
  { label: 'Done', value: 'done' }
]
</script>

<template>
  <StatusFilter v-model="statuses" :options="options" />
</template>
```

The application team maintains the copied source and can change layout, tokens and interaction without contributing those changes to Varo.

## 7. Prepare registry metadata

To make the block installable through the CLI:

```text
registry/blocks/status-filter/registry.json
registry/blocks/status-filter/status-filter.vue
```

Example `registry.json`:

```json
{
  "name": "status-filter",
  "type": "block",
  "title": "Status Filter",
  "description": "A local filter bar for selecting multiple anonymized statuses with VSelect.",
  "targets": ["h5"],
  "dependencies": ["vue"],
  "registryDependencies": ["components/select"],
  "files": [
    {
      "target": "h5",
      "from": "registry/blocks/status-filter/status-filter.vue",
      "to": "src/components/blocks/status-filter.vue"
    }
  ],
  "docs": "/blocks/status-filter"
}
```

Key fields:

- `type`: `block`
- `targets` / `files.target`: renderer family `h5` or `weapp`; this example provides H5 source only
- `registryDependencies`: recursive base components
- `files`: from/to mappings
- `docs`: documentation route
- `platforms`: explicit admission of additional profiles; the item and every transitive dependency must admit the profile, otherwise installation fails before writes without falling back to `weapp`

`h5` and `weapp` are stable. All other profiles, including `weapp-react`, are experimental; see [support boundaries](/en/guide/installation#install-profiles-and-support-boundaries). Admission requires a target implementation and validation evidence. Declare `weapp-react` in `platforms` and supply its source and dependencies in `variants.react`. It does not inherit the Wevu implementation.

Wevu SFC consumers must load all installed `src/styles/*.css` globally, foundation first, following [Wevu Registry](/en/guide/shadcn-mode). Do not import global CSS locally.

## 8. Add bilingual documentation

Every public block should document:

- purpose
- dependencies
- target
- installed file destination
- customization boundary / excluded business logic

Existing examples:

- [Profile Edit](/en/blocks/profile-edit)
- [Order Filter](/en/blocks/order-filter)

## 9. Verify installation

Suggested checklist:

```bash
# types and tests
pnpm typecheck
pnpm test

# pack the CLI and install into a temporary fixture
pnpm --filter @varo-ui/cli build
pnpm dlx @varo-ui/cli add --registry ./registry --target h5 blocks/status-filter
```

Confirm:

- dependency components install recursively
- existing destinations are not clobbered by default
- overwrite requires an explicit force path
- installed files contain no private domains, tokens, or internal IDs

### Publish an independent registry

Host `registry/` and every transitive dependency's manifest and source on your static site, then install from your application. No contribution to Varo is required:

```bash
pnpm dlx @varo-ui/cli add --registry https://ui.example.com/registry/ --target h5 blocks/status-filter
```

The CLI loads `blocks/status-filter/registry.json` below that URL. Source URLs use `files.from` with the leading `registry/` removed. Both ordinary and target-specific `registryDependencies` resolve within the selected registry; missing dependencies fail rather than falling back to Varo's bundled registry. Use `--registry ./registry` to verify a local directory.

Only install sources you trust. Remote roots use HTTP(S), cannot contain credentials, queries, or fragments, and do not follow redirects. Each response is limited to 10 MiB and 30 seconds. Installs retain `src/` confinement, symlink checks, collision checks, and rollback. npm dependencies are reported, not installed.

### Use standard shadcn-vue manifests directly

Standard `registry.json` catalogs (`name`, `homepage`, `items`) and individual `registry-item.json` definitions are accepted without adding Varo `from/to/targets` fields:

```bash
pnpm dlx @varo-ui/cli add --registry ./registry.json hello-world
pnpm dlx @varo-ui/cli add --registry ./hello-world.json hello-world
pnpm dlx @varo-ui/cli add --registry https://ui.example.com/r/registry.json hello-world
pnpm dlx @varo-ui/cli export --registry ./registry.json hello-world > hello-world.json
```

`files.path` is relative to the manifest directory; published files with inline `content` need no backing source file. Components, UI, hooks, and libs default to `src/components`, `src/components/ui`, `src/composables`, and `src/lib`, preserving nested component directories. Explicit `target` wins but must stay inside `src/`. Consumer `components.json` and TypeScript/JSONC aliases are honored, and JS/TS/Vue script imports between relocated files are rewritten through AST parsing.

Standard manifests default to H5. Non-H5 items declare the exact install profile in `meta.varo.target`, such as `"weapp"` or an admitted `"alipay"`; a renderer is not blanket admission for other profiles. The complete dependency closure must match the requested profile. Catalog dependencies resolve by name, individual items can load sibling `<name>.json` files, and cross-registry dependencies use explicit HTTP(S) item URLs. Supported file semantics cover `registry:block/component/ui/hook/composable/lib/page/file/theme/style`; `page/file` entries require an explicit target. `registry:base/font`, framework conversion, and npm auto-install are unsupported. `css`, `cssVars`, `tailwind`, `envVars`, and style inheritance through `extends` fail explicitly rather than being silently ignored. There is no implicit public-registry fallback.

### Install through the shadcn-vue ecosystem

Exporting one item inlines its selected target's complete dependency closure and source into a [shadcn-vue registry item](https://www.shadcn-vue.com/docs/registry/registry-item-json):

```bash
mkdir -p public/r
pnpm dlx @varo-ui/cli export --registry ./registry --target h5 blocks/status-filter > public/r/status-filter.json
# Host public/, then run in a consumer configured with components.json and TypeScript path aliases:
pnpm dlx shadcn-vue@latest add https://ui.example.com/r/status-filter.json
```

The payload uses `registry:file`, inline `content`, and explicit `~/src/...` destinations. shadcn-vue and tools delegating installation to it can consume this JSON; compatibility was exercised with shadcn-vue 2.8.2. Varo's `add --registry` can also read the exported single-item JSON directly.

Exports require valid UTF-8 contents; non-UTF-8 bytes fail explicitly instead of being silently replaced. `add` still copies binary assets byte-for-byte. Installation and export both reject destinations where a file is also another file's parent directory, including case-insensitive conflicts.

Export each exact profile separately. `meta.varo.target` preserves the selected profile, and its source mappings determine which files are included. External installers do not enforce the runtime or convert frameworks; consumers must separately install matching dependencies and the complete style setup. Programmatic CLI consumers must use `await resolveRegistryItems(...)`: both local and remote resolution return a Promise. Native compilation proves compiler/artifact behavior, not device or Donut host capability.

## 10. Contribute to Varo

You can optionally contribute the block to Varo; independent publication does not require this step.

Privacy and portability checklist:

- [ ] no real APIs / credentials / private URLs
- [ ] no internal ticket IDs, customer names, or private domain models
- [ ] `registryDependencies` are complete and correctly spelled
- [ ] bilingual docs exist
- [ ] unit tests cover the main path
- [ ] packed CLI installation passes

A contribution usually includes source, `registry.json`, tests, and bilingual docs.

## Troubleshooting

| Symptom                           | Fix                                                                                             |
| --------------------------------- | ----------------------------------------------------------------------------------------------- |
| Missing dependency install        | Check `registryDependencies` spelling such as `components/select`                               |
| Destination conflict              | Review the `to` path; default is no-clobber, force only when explicit                           |
| Hard to reuse                     | Move remote data/auth/analytics into a business wrapper                                         |
| Breaks on mini-program            | Provide Wevu SFCs or React TSX for the profile; check admission, dependencies and global styles |
| Unit tests pass but install fails | Reproduce with packed CLI + temp fixture; verify file mappings                                  |

## Install existing blocks

```bash
pnpm dlx @varo-ui/cli add --target weapp blocks/profile-edit
pnpm dlx @varo-ui/cli add --target weapp blocks/order-filter
```

After install:

```text
src/components/ui/*        # base component source
src/components/blocks/*    # block source
src/components/biz/*       # recommended home for product wrappers
```

## Related docs

- [shadcn mode](/en/guide/shadcn-mode)
- [Installation](/en/guide/installation)
- [Primitives overview](/en/primitives/)
- [Components](/en/components/button)

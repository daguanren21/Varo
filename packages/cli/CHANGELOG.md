# @varo-ui/cli

## 3.2.0

### Minor Changes

- Refresh all ten Agent Blocks on H5 and WeChat with compact conversation controls, clearer task and review states, and responsive layouts. Track context usage, queue and interrupt messages, use slash commands and voice notes, and review server tool approvals and multi-step decisions.

  Inspect agent runs, restore checkpoints, and review task updates in the inbox and task center. Review versioned artifacts, manage memory, ask isolated side questions and render generated interfaces from a restricted catalog. Install each feature on demand without expanding the base chat Block.

## 3.1.0

### Minor Changes

- Precompile Weapp A2UI catalogs and protocol validators using the `@varo-ui/weapp/a2ui` build entry. Install editable native renderers from the Registry.

- 为 VFixedNav 新增微信小程序原生实现，支持左右停靠、安全区留白、展开菜单和角标。保留 H5 的行为，选择后的导航由应用决定。

### Patch Changes

- Update Markdown parsing and Registry installation dependencies. Keep Agent input blocked during pending client tools, and align the optional A2UI renderer with its matching Wevu runtime and catalog compiler. Upgrade the A2UI runtime and build dependencies together as reported by the CLI.

- Update Agent Markdown rendering and the dependencies used by the Registry installer and H5 styling.

## 3.0.1

### Patch Changes

- Point package homepages to the official Varo documentation at https://varo.weapp.dev/.

## 3.0.0

### Major Changes

- Replace the private Agent event protocol, SSE transport, and stream controller with direct TanStack AI / AG-UI consumption. Registry Agent renderers and Blocks now accept TanStack ChatClientSnapshot; applications own the ChatClient and interrupt resolution. Keep Markdown, text presentation pacing, and thread-version helpers in @varo-ui/ai. Upgrade the native compiler and Wevu to 7.11.1 and use the published Web API runtime for standard streaming Fetch and cancellation.

  Keep trusted native-preview host bindings in an outer lexical scope so compiler-provided Web API declarations can shadow them without duplicate-binding parse failures.

  The historical 7.10.0 native slot integration was verified with execution-slot parent reactivity and child events, cancelable Dialog composition, Menu selection, and form-array runtime scenarios. Remove stale documentation claiming that plain-slot context is still blocked upstream, while retaining explicit opt-in and host/device evidence boundaries.

  Remove obsolete management-chunk relocation after the historical 7.10.0 compiler bundled those helpers into page/shared chunks. Validate actual emitted synchronous script dependencies and package ownership instead of requiring removed standalone files; keep native page, style, asset and package-size gates.

  Upgrade the native E2E automator to stable `@weapp-vite/miniprogram-automator` 1.5.5, including upstream PR1351. The four unchanged Launcher regressions now pass within 15/15 runner checks. Fresh compiler/Wevu 7.11.1 artifacts pass 110 native delivery contracts and all 92 native headless E2E cases, recovering the previous 22 failures without weakening assertions; all seven compiler profiles, Realworld, and the standalone retail starter also pass their artifact checks. IDE and device acceptance remain separate.

  Let comparison applications supply confirmed completion/cancellation outcomes independently of the TanStack ready state, preserving truthful result labels and side-specific stop/retry behavior.

  Preserve SDK message parts and historical tool receipts, keep failed tool states authoritative, and surface interrupt validation/transport errors with application-owned resubmission, retry, and cancellation. Bind approval intents to the rendered interrupt transaction, validate edited mall tool arguments before execution, complete documentation tool-result events, and preserve CommonJS parameters inside the native-preview isolation wrapper.

  Keep native approval controls scoped to keyed WXML list items so replaced transactions cannot reuse captured identities, and derive cancellation availability from serializable SDK metadata rather than methods removed by native property transport.

### Minor Changes

- Add standalone native Decision Card and Agent Inbox Registry items and keep tool disclosure scoped to each comparison transcript.

- Add editable H5 and native TimeField and FileType components. TimeField supports minute steps and overnight ranges without changing external values until a valid confirmation; FileType provides local filename/MIME classification and attachment-list icons.

  Add native AvatarGroup, bound pagination windows, count H5 avatar children through fragments while preserving local key scopes and component identity during reorder/removal, and suppress redundant Tabs change events. Reject Picker confirmation when a column has no selectable option.

  Add controlled Agent tool-result disclosure and optional independently expandable Thinking and Activity rows. Add Signature undo/redo with controlled parent acceptance and bounded stroke history.

  Keep Picker selections visible with column-relative scrolling, separate columns, and remove hover fills, selection outlines, and lift effects. Fit native Picker buttons to their grid cells. Honor bare disabled attributes in H5 Tabs and preserve full large-page labels without horizontal overflow.

  Match native model listeners to emitted camel-case arguments in component demos, documentation previews, and retail approval controls. Render native Signature strokes with component-scoped Canvas 2D and device-pixel-ratio sizing. Center Signature action labels horizontally and vertically on both renderers.

  Compile the native playground to ES2018 once, disable the additional DevTools ES6/enhanced JavaScript passes, and preserve function names only in development builds.

  Package subpackage-only native components with their actual consuming pages, preserving shared main runtime state and rebasing component, script, template, and style references. Resolve quoted and unquoted CSS URLs without ambiguous regex backtracking. Reserve a 1.5 MB compiled main-package budget for real-device debugging and validate each subpackage against 2 MiB; preview upload alone does not certify real-device debug packaging.

  Give native Markdown blocks and recursive children explicit stable list keys during streaming, replacing their identities when the source content is replaced. Reject native relocation file/directory conflicts before writes and retain components used by shared templates or styles.

  Patch weapp-vite 7.5.0 app-shell and scriptless or JSON-macro-only Vue layout generation to use compiled Wevu registration and preserve native slot-parent/provider ownership. Ship the version-specific patch in `@varo-ui/weapp` and verify it from fresh source and npm consumers.

  Wait for the committed post-approval assistant message and its rendered confirmation in the native runtime smoke, so an order-state update cannot end verification before the response stream finishes.

  Preserve valid uncommitted Picker and RegionPicker drafts through option updates on both renderers, while reconciling invalid paths and resolving delayed parent selections before the first edit. Ignore conditional comment/text placeholders and flatten nested fragments when creating H5 Tabs. Keep Activity behavior checks independent of translated status and empty-state labels.

  Decode CSS escapes consistently when resolving and rewriting native assets and imports, preserve query/hash suffixes, and share the tokenizer with production, consumer, and exported starter verifiers. Apply the same decoded paths when collecting and converting starter source stylesheets.

  Keep noninteractive native Cards transparent to descendant default actions and event propagation, while preserving interactive activation and disabled child control behavior.

  Separate RegionPicker's displayed path from whole-path acceptance, reconcile fetched root selections, and keep obsolete branch feedback from blocking current drafts. Start root requests when loader/loading eligibility changes. Preserve H5 Tabs fragment identity and use immutable native registration identity with enabled focus fallback. Generate the docs RegionPicker from canonical Registry source.

  Keep playground E2E identity in the native build, allowing the portable app source to export to Taro and uni-app. Include the canonical compiler patch in standalone Wevu exports before locking dependencies, resolve CSS URLs and imports with exact filesystem/package rules, and run converter/exporter regressions in the normal owning-app test task.

  Keep the Taro starter on its compatible webpack 5.111.1 compiler and pin the schema-utils 4.x dependency family to 4.7.0, preserving strict peers and both H5/native compiler support.

  Restore native layout column spans, Menu and Tabbar sizing, and the List documentation phone frame. Preserve absent Cell title widths, Grid badges, Image dimensions, and Agent loading start times instead of accepting native zero initialization. Keep square Grid cells within narrow columns and render explicit zero badges on both renderers.

  Use a shared themed loading skeleton from documentation iframe startup through native readiness, with localized status, reduced-motion support, focus exclusion while loading, and reachable error recovery.

  Constrain AgentMessageScroller's inner viewport within maxHeight on both renderers, keeping long messages scrollable and the follow action reachable.

  Synchronize nested native preview color schemes to prevent opaque white backgrounds in dark mode. Match the Cell demo's H5 surface, avatar, typography, and icon sizing, and use consistent browser text rasterization.

  Give framed native previews the phone's full viewport and preserve shadow painting space without adding layout height; unframed previews retain their existing sizing.

  Add visible bilingual FileType and TimeField demonstrations, frame the form examples consistently, and expose native preview tabs only for Registry-supported targets. Restore compact Switch proportions and isolate Breadcrumb list spacing from documentation prose styles.

  Enforce Calendar date bounds through selection and confirmation, preserve DateField placeholders for absent and empty values, fit InputOtp cells within narrow containers with matching native separators, and separate Rate's cumulative fill from its single selected radio. Describe password masking and numeric entry accurately in the form examples.

  Keep filename-like JavaScript data from becoming required native preview assets, while retaining strict checks for explicit template/style assets, unsafe paths, and escaping symlinks.

  Keep Calendar toolbars and rating demos within narrow phone frames, render inactive native rating stars as transparent outlines, and keep Breadcrumb demo actions on the current page.

  Keep custom Cell icon and link slots accessible on H5 and native, hiding only built-in decorative fallbacks so embedded controls remain discoverable by assistive technology.

  Preserve native optional property absence for numeric precision, selection, layering, and Agent state. Reject disabled, readonly, canceled, and unchanged mutations while retaining explicit confirmation, selection, cancellation, and close actions. Keep inherited Form error visibility reactive and reset Picker drafts after externally controlled closure.

  Support keyboard activation and cancelable actions for H5 primitive controls, with a single enabled Radio tab stop that follows independently updated descendants. Preserve caller-provided accessible slot content and move Tag descriptions and error metadata with its focused checkbox, keeping removal independently operable.

  Repair Agent approval selection defaults, radio keyboard navigation, bounded insight navigation, inferred diff counts, replacement table rows, and persistent command-search naming. Complete missing bilingual component demonstrations and native preview entries, and extend the native preview smoke coverage to all supported scenarios.

  Reconcile images resolved before hydration and keep loading/error fallbacks inside their image bounds. Fit NoticeBar and translated Steps into narrow containers, isolate Steps list spacing from host prose styles, and keep SwipeCell demo controls reachable after opening either side. Support Space activation for native-preview selection roles while preserving disabled, canceled, and repeated-key guards.

- Add the opt-in `components/agent-a2ui` Registry unit for Weapp. Render a five-component A2UI 1.0 catalog with the official Core and native Varo controls. AgentChat does not install the unit by default.

  Keep confirmation disabled during pending responses and reject clicks queued before re-enabling the button. Preserve click-time action context across asynchronous delivery.

- Group tool calls in native Agent Registry chat, add application-supplied approval previews, and clarify native plan and activity progress. Native tool details are opt-in via `toolCallPreviews` and must be safe to display.

- Add editable mobile Blocks and receipt-gated Agent composition with target-specific source; keep application execution external and native host certification explicit.

  Reject Data Grid saves containing changes to columns whose editing permission was revoked, while retaining controlled drafts and cancellation on both renderers.

  Keep the H5 assistant launcher mounted beneath its modal so closing with Escape or the close button restores keyboard focus to the opener.

  Use `draftChange` and `addToCart` consistently for native retail tool events, and preserve exact native listener names during linting.

  Adopt `weapp-vite`/`wevu` 7.5.0 and native automator 1.3.0 for repository fixtures. Keep demo-only native Blocks in the playground's existing `blocks-lab` subpackage through Registry-owned projections, while retaining public install paths and the unchanged 2 MiB main-package and cross-package reference checks.

  Normalize optional native option-disabled flags before rendering RegionPicker, Select, and AgentRadioGroup. Keep genuine disabled/hidden control guards intact. Allow Card descendants such as Menu popups to overflow by default; media compositions can still explicitly request clipping.

  Recheck current application permissions when accepting deferred receipt/review requests, preserving records and drafts when a pending request becomes ineligible. Discard stale asynchronous form validation after owner permission, step, or value changes before publishing errors or committing local rows.

### Patch Changes

- Apply H5 Select's aria-label and aria-labelledby to its combobox button or search input so assistive technology can distinguish the field name from its selected value. The docs installation-profile menu uses this naming with the themed dropdown.

- Fix native Tabs event targeting and requested focus, preserve Input clear activation across blur, and keep RegionPicker open while navigating its hierarchy. Native controlled Form writes now emit `update:model` instead of mutating a property snapshot; consumers should apply that event to their page-owned model. Correct native FormItem slot property names and compiler-supported callback declarations.

  Preserve omitted native FormItem `showError` and Form `validateOnChange` settings so inherited behavior remains active while explicit `false` is respected. Render validation messages through a top-level ref that survives native serialization, and keep form writes immediately readable for consecutive updates, reset, and transformed submit payloads.

- fix(agent): H5 对话展示工具的实际 output，避免把 input/output 内部包装对象打印到对话。

  保留 SDK 消息、工具输入、失败状态及历史结果关联。H5 直接展示字符串输出，结构化输出以 JSON 展示。原生对话不直接展示 SDK 工具载荷，只通过 `toolCallPreviews` 展示应用提供的安全文本。

- Pair solid button fills with readable foregrounds on H5 and Weapp without changing the theme colors. Improve input label and error contrast. Enlarge the Input clear button and H5 Switch hit areas without scaling their icons.

  Keep Weapp loading indicators spaced from their labels. Allow H5 assistant sheets to render an inline launcher with `inlineEntry` so an embedded chat can keep its text visible.

- Keep late native decision events tied to the decision that produced them. Preserve structured errors and activity progress in history. Show tool denials and cancellations separately from execution failures, and render duplicate H5 tool errors only once.

## 2.2.0

### Minor Changes

- Cut over the six-package fixed release group to canonical Registry authorship and native Wevu source delivery, without compatibility renderers or legacy export shims.

  Breaking migration:

  - `@varo-ui/weapp` now exports native Wevu `.vue` source for `weapp-vite`, not Vue render-function wrappers. The former `@varo-ui/weapp/primitives` API and Vue-Weapp primitive renderer are removed. Use the native root exports, direct `@varo-ui/weapp/components/*.vue` imports, or CLI-installed SFCs with `@varo-ui/weapp/resolver`. Compiler/runtime peers remain `weapp-vite` and `wevu` `>=7.2.1 <8`; repository fixtures use 7.4.0.
  - Remove TypeScript imports from `@varo-ui/h5/source`, which leaked private workspace dependencies. Use `@varo-ui/h5`, `@varo-ui/h5/primitives`, or editable Registry source. `@varo-ui/h5/style.css` and CSS-only `@varo-ui/h5/source/style.css` remain supported.
  - `@varo-ui/headless` is framework- and DOM-neutral. Move `useBodyScrollLock` imports to `@varo-ui/h5/primitives` in H5 consumers only. Shared reactive contracts have one owner; form submit/failed handlers use named `SubmitPayload` (`FormSubmitPayload` in form source APIs), containing `values`, `errors`, and optional platform-specific `event`, not a raw DOM event.
  - `themes/base` now installs only tokens and foundation. Ordinary component CSS is owned by component manifests; Agent tokens/helpers are optional `themes/agent` dependencies. Reinstall the selected dependency closure. H5 source imports that closure automatically. Native source consumers must globally include every installed `src/styles/*.css` through `weapp.styles` with `include: 'app.vue'`, `varo.css` first; do not import global CSS into component-local WXSS. Native npm consumers place `@import "@varo-ui/weapp/style.css";` in local `src/package.css` and globally register `{ source: 'package.css', include: 'app.vue' }` rather than passing an absolute package path.
  - Choose Agent presentation, conversation, workspace, advanced, and RAG Registry units explicitly. `blocks/agent-chat` installs the conversation closure without advanced/RAG/fine-tuning files; `components/agent-ui` deliberately remains the full suite. Approval, network, retry, and cancellation execution policy stays application-owned; no provider SDK or business-policy execution is introduced.
  - Disabled/readonly inputs reject mutation, accepted changes notify once, and no-ops do not notify. Drawer and Dialog `openChange` cancellation is synchronous before state/model/close transitions. Native handlers receive one `[open, details]` tuple, matching Wevu's single-detail event boundary; H5 retains two callback arguments. The same native tuple convention applies to ComposerScope `toggle`, Workspace `toggleSource`, FileDiff `expand`, and MenuItem `select`. Native close buttons use an explicit handler rather than a nested headless-method template binding.
  - H5 Drawer and Dialog restore focus to the external opener when no primitive trigger is rendered. Canceling a close retains modal focus and scroll ownership; accepted closure restores only a still-connected element.
  - Native optional controlled props preserve absence instead of silently becoming `false`, `0`, or an empty string. Uncontrolled inputs, overlays, Menu, and FileDiff retain their local defaults and accepted updates; explicit supplied values remain controlled. Optional selection limits, inherited clickability, elapsed times, and badges preserve the same absence distinction.

  Renderer families remain `h5` and `weapp`. The additional `alipay`, `tt`, `xhs`, `donut-android`, `donut-ios`, and `donut-ohos` install profiles are experimental and fail closed unless every transitive manifest admits the exact profile. Representative admission covers button, input, input-otp, form, checkbox, switch, drawer, card, and icon plus required utilities/themes, not the entire catalog. Donut uses WeChat compilation and separate per-host metadata, not a new renderer/compiler or a certified packaged app.

  Author renderers and styles in root `registry/`, then run `pnpm sync:registry`; package renderers/native trees, repository installs, and the docs Agent source/support catalog are projections. `pnpm check:generated` and `pnpm check:architecture` enforce drift/boundaries. After synchronization and package builds, `pnpm check:consumers` exercises packed/source consumers; `pnpm check:platforms` builds/checks all seven native artifact profiles at `apps/platform-smoke/.generated/<profile>/dist/<compilerPlatform>` (runtime files in nested `dist/`). These commands are verification entrypoints, not claims of independent acceptance, IDE/device execution, Donut SDK packaging, signing, or fabricated AppIDs. Review local customizations before forced source replacement; no automatic merge is provided.

  Generated whole-file ownership is tracked in `scripts/registry-projections.json`. The read-only generated check rejects obsolete owned outputs; synchronization removes only unchanged obsolete files with recorded digests. Modified obsolete files and newly conflicting authored files fail before mutations. Authored renderer files receiving generated style imports remain outside deletion ownership. The former unreferenced Agent CSS projections were removed without deleting authored neighbors.
  Preflight preservation applies to one projection owner invocation, not the complete three-script sequence or crash/disk-failure rollback. Do not run concurrent writers or remove the inventory to bypass ownership conflicts.

  ESLint and Stylelint derive whole-file exclusions from the projection inventory; authored Registry inputs remain linted. Generated H5 style imports follow authored imports while preserving dependency-closure order, so staged formatting and generation agree. Preserve Switch/Checkbox's simple negation selectors and Button's existing complex selectors so formatting does not change cascade specificity. Run `pnpm check:generated` after formatting before publication.

  Upgrade the repository's native compiler/runtime fixtures to `weapp-vite`/`wevu` 7.4.0 and the four glass-easel preview packages to 1.2.1, with matching root and standalone Realworld lockfiles. Consumer verification resolves the installed compiler/runtime rather than pinning a second baseline in its script. The observed plain-native-slot provider-context limitation remains tracked in [weapp-vite #1172](https://github.com/weapp-vite/weapp-vite/issues/1172); this dependency upgrade is not a context fix or IDE/device certification.

  Fix native build-time theme hook ordering: transform source CSS early, but append configured page variables after the native compiler emits `app.wxss`. This preserves Realworld brand overrides through the sidecar pipeline without changing its artifact assertions or the public theme API.

  Keep the upstream-blocked native Dialog diagnostic in a separately selectable preview page so unrelated base-control and Drawer verification can run. Preserve its tuple/cancellation diagnostics and visible blocked status without swallowing errors, changing compiler slot semantics, or claiming #1172 resolved. Bilingual Dialog/Menu docs distinguish event contracts from deferred native runtime evidence.

  Fix Realworld nested-state persistence after the Wevu Store migration. Its app-owned `createAedPinia()` plugin subscribes through the public Store `$subscribe` lifecycle after state adoption, replacing the setup-local deep watch. Install the manager before store construction. Preserve the existing storage key/shape, transient navigation payloads, manager isolation and disposal; local bootstrap verification does not claim real login, update-service or device execution.

- Redesign all 13 Registry Blocks with a restrained, typography-led layout across their supported H5 and native renderers, preserving public data and event contracts. Remove unused retail style dependencies.

  Fix cold-entry product loading, require a successful fresh quote after checkout failure, and prevent completed submissions from navigating away from hidden or detached checkout pages. Register standalone-export filesystem regressions with Vitest so failures reach the standard test command. Document the retail source export separately from commercial proposals.

  Keep long Block titles, product names, badges, status labels, and city options readable within narrow layouts. Preserve keyboard focus on H5 input clear actions and restore input focus after clearing. Ship 44px Agent send controls in copied source, correct descendant utility selectors, and remove the obsolete category Tag dependency.

  Make the native playground's external chatbotwidget demo explicitly opt-in so retail pages and Blocks boot without plugin authorization. Keep browser-preview artifacts separate from DevTools output and preserve the standalone retail export's plugin-free source closure and provenance.

  Restore native composite Button content and external form association. Preserve optional Agent draft ownership without overriding controlled empty values, fix category navigation and reactive cart action copy, and provide 44px native checkbox, switch, and quantity-control hit regions. Exercise these contracts with positioned native touch sequences rather than synthetic tap-only checks.

  Reconcile native and browser numeric input text after unchanged bound normalization without duplicating accepted-value events. Preserve native editing drafts and controlled updates, and repair the equivalent H5 and legacy contract-preview blur paths. Support the native form-field-button declaration in the browser artifact adapter with real form ownership, native-shaped submit/reset events, and explicit rejection of unsupported behavior declarations.

  Carry canceled browser-preview pointer taps into the matching HTML click default action, and stop disposed preview backends from forwarding later interactions.

  Route terminal touch gestures to the live preview backend after same-document remounts. Reconcile native Markdown children and code rows by position rather than nonexistent item-index keys, preserving append, replacement, clearing, and replay behavior without duplicate-key diagnostics.

  Align native checkbox labels without reducing their 44px hit regions. Use 20px Block headings and 14px ordinary text, keep H5 form fields at their existing readable sizes, and prevent documentation thumbnails from enlarging beyond a 375px viewport or inheriting prose image margins. Shorten the bilingual retail onboarding and separate commercial proposal pages.

  Keep H5 inputs and documentation previews within narrow containers. Wrap long RobotChat queries without clipping and keep localized action labels on one line.

  Refresh native Block previews from a measured 375px DevTools viewport, excluding simulated system chrome and retaining original captures with viewport and crop metadata.

  Use a native layout container for Tag slot content so reactive labels repaint instead of retaining their initial text.

  Keep native automation and compiler-backed form fixtures compatible with repository lint gates. Scope the Vue-only iteration-key exception to stateless native Markdown/code renderers, preserving H5 key and native syntax checks. Preserve native model-event spelling and compatible own-property validation during autofix; exclude generated CLI Registry copies from formatting so they remain byte-identical to authored source.

  Add an explicit uni-app Vue 3 retail export for H5 and WeChat while preserving the default Wevu export. Convert the reached source, native metadata, lifecycle hooks, event contracts, static assets and platform styling into a standalone, locked project with recursive native artifact verification. Preserve H5 keyboard activation and field accessibility names, keep fixed actions above the tab bar, and commit pending field input before blur/submission without accepting stale queued events. Document both export choices, their distinct DevTools roots, dependency constraints and simulation/device-verification limits without adding paid gates.

  Pin the uni starter to a security-patched, compatibility-validated Vite/plugin set with strict peer checks. Apply a versioned upstream H5 input/textarea patch to flush queued input before blur and cancel timers on unmount instead of filtering events after framework reconciliation. Keep unassembled template metadata out of workspace package discovery while preserving isolated exported-project typechecking.

  Integrate the retail starter with Registry-first native source delivery: preserve Block and input fixes in canonical renderer files, keep Agent Chat limited to its conversation dependencies, and export the transitive component stylesheet closure globally with base tokens first. Use the neutral native primitive bridge instead of removed Vue renderer exports and align the standalone Wevu compiler/runtime with 7.4.0.

  Add a standalone Taro Vue 3 retail source export for H5 and WeChat, preserving the default Wevu and existing uni-app choices. Share the Vue source converter and recursive native verifier rather than maintaining a second retail application. Pin the supported Webpack toolchain, restrict peer allowances and install hooks, and apply the upstream Swiper key-filter fix while documenting the remaining dependency advisories.

  Preserve accessible names when Taro hydrates its H5 input asynchronously, and keep fixed cart actions above the H5 tab bar using the compiler-supported height constant. Retain controlled inputs, stock limits, keyboard selection, address validation, integer-cent quotes and immutable simulated-order snapshots.

  Apply the selected everyday-catalog design to the live retail source: product-first browsing, warm paper surfaces, serif headings, readable controls and separated cart/order rows. Carry the same presentation through all three exports without changing the business services or implying real payment or fulfillment. Exercise native checkout through labelled controls instead of pinning card wrappers, placeholder wording or typography classes.

  Keep the documented brand accent effective on the catalog wordmark. Explicitly size padded full-width retail wrappers as border-box because the native source imports Tailwind utilities without preflight; strengthen only form-control boundaries while preserving quiet row separators.

  Normalize Taro SPA route parameters exactly once without mutating shared lifecycle options or changing native hooks, preserving the SDK's generic callback contract. Expose H5 button disabled state to assistive technology. Distinguish cart quantity from checkout selection. Let the existing inline error/retry channel own matching nonempty load errors instead of creating duplicate, obstructing toasts; retain toast feedback for errors the page does not represent.

### Patch Changes

- Add headless-backed InputOTP and Drawer components for H5, Weapp, and Registry consumers.

- Upgrade compatible Vue, Weapp, Markdown and build dependencies. Migrate Vitest 5 configuration discovery and vite-plugin-dts 5 declaration bundling, keeping published H5 type entrypoints self-contained without changing component implementations.

- Add semantic form descriptions, checkbox mixed and readonly states, switch sizing and loading states, and shared motion tokens across H5, Weapp, and Registry components.

- Use white text for solid theme buttons across H5, Weapp, and Registry styles.

## 2.1.0

### Patch Changes

- Absorb HeroUI-inspired checkbox, collapse, tag, and breadcrumb motion, and use white foregrounds on WeChat green action fills.

- Upgrade Wevu 7 and weapp-vite 7 without pinning patch versions, restyle Weapp Agent UI status variants with class modifiers, add a private Web preview for compiled mini-program artifacts, and keep Weapp theme variables out of weapp-vite sidecar JavaScript wrappers.

- Ship wevu SFC Dialog parts without document listeners, keep the reason/cancel contract, and center Weapp Button labels when an icon is present.

- Give VIcon empty native string defaults, restyle toast as a dark mobile capsule, let input-number fill stretched parents without overflowing narrow tracks, animate collapse row tracks, and document Weapp breadcrumb href as select-only.

- Replace input-number ASCII steppers with named VIcon plus/minus controls and restore its compact inline geometry, pin textarea word-limit to the bottom-right, use a circular cancel-x on Input/Select without stretching Select on focus, avoid the native Input `focus` prop/handler collision, add dual-target multi-column Picker, DateField, PullRefresh, Signature, and Watermark Registry components while keeping Calendar independent, add shared motion tokens and Spectrum-inspired Button, Switch, Radio, Toast card, and VToastRegion interactions without changing the Varo palette, teach weapp-web native controls to preserve hover and ARIA semantics without Glass-Easel property warnings, pad docs API tables, preview compiled mini-program artifacts through weapp-web, and add a root `docs:dev` command with in-page H5 and Weapp primitive previews.

- Fix native input length defaults and recursive Markdown layout and accessibility.

## 2.0.0

### Major Changes

- Replace the Select `searchable` prop with `filterable` and move local filtering into the Select field so the expanded panel no longer renders a second search input.

- Support third-party local and HTTP registries and self-contained shadcn-vue exports. Registry resolution now returns a Promise; await resolveRegistryItems().

  Reject lossy non-UTF-8 exports and conflicting file/ancestor destinations before emitting an export or writing consumer files, while preserving byte-for-byte binary installs.

  Accept standard shadcn-vue catalog and item definitions for local/HTTP installation and self-contained export, resolve consumer aliases, and relocate imports between installed Vue/TypeScript files without requiring Varo-specific manifest fields.

### Minor Changes

- Add the Weapp-only VRobotChat Registry component with typed chatbotwidget initialization, lifecycle feedback, event forwarding, and an editable operate-card generic.

- Add a five-stage RAG pipeline with linked citation motion, cancellation and reduced-motion support; synchronize public H5/Weapp stylesheets with the Registry motion and source-color tokens, and keep native workspace close controls aligned to the trailing edge.

- Add cancellable Dialog open-change details and preserve browsing for readonly Select fields.

  Fix native icon mask serialization, style-v2 control geometry, and Agent primary foreground token usage. Document Wevu 7 managed styles and the native Select contract.

  Keep native input and textarea grids within their containers, leave omitted input label widths unconstrained, and show the native Select clear action only during interaction.

  Preserve selected labels when reopening native Select fields, dismiss on outside taps, and close single-selection panels when reselecting the current value without emitting duplicate value changes.

  Use the native muted text token for selected-label previews while Select is open, restoring normal text color on search input or dismissal.

  Emit class-only native component WXSS using native style isolation, preserve the canonical Agent button reset, and reject unsupported compiled tag, ID, or attribute selectors during mini-program builds.

  Keep the native Mall search, category grid, product cards, and Agent panel within their layout tracks. Reuse styled button sizing and pass numeric pixel dimensions to Mall icons.

- Add a first-class `text` Button variant with semantic tone colors, pressed feedback, custom-color support, and H5/Weapp examples.

### Patch Changes

- Add immutable Agent thread branching, scoped context permissions, visible retrieval receipts, task controls, thread versions, placement shells, and the dual-target Agent Workspace Block.

- Keep one shadcn-style Form API and import entry across H5 and Weapp while installing target-owned Vue or native Wevu renderers, and document the Reka UI and vee-validate compatibility boundaries.

- Refine FixedNav, Indicator, Menu, Navbar, and Pagination into task-focused navigation examples and add explicit accessible relationships, labels, current states, and popup semantics.

- Refine Textarea, Uploader, Grid, and RegionPicker behavior with fixed mobile sizing, SVG file icons, readable grid labels, and leaf-aware region breadcrumbs.

- Refine Divider, Grid, Layout, and Space examples into task-focused cross-runtime surfaces, and add keyboard activation for clickable Grid items.

- Add accessible input labels for Range, Searchbar, and ShortPassword, and refine cross-runtime form component examples into complete task-focused interactions.

- Ship copy-owned Weapp Registry renderers as target-specific native Wevu SFCs with explicit target dependencies and a production catalog build gate.

- Refine the Elevator example into an interactive service-city directory and expose active index state with aria-pressed across H5, Weapp, and Registry sources.

- Constrain Map dimensions, make current-location rendering opt-in, and keep embedded Form maps from capturing page gestures.

- Terminate Agent stream connections on protocol terminal events, validate Registry manifests at install time, and roll back partial Registry file writes.

- Apply reactive H5 theme variables, contrast-safe action colors, accessible dialog/form/select behavior, SVG icon geometry, and Registry-first documentation and demo paths across H5 and Weapp targets.

- Refine Switch states, add complete Popover component documentation and demos, and redesign AgentApproval with semantic light and dark decision states across H5, Weapp, and Registry sources.

- Require the Wevu 7.0.4 and weapp-vite 7.0.4 toolchain, adopt the built-in weapp-tailwindcss 5.5.1 pipeline, and preserve typed editable components with native-safe nullable and union prop descriptors.

- Measure Sticky fixed state from the rendered element, add complete runtime styles for Divider, Grid, Layout, Space, and Sticky, and replace the Sticky docs preview with a real page-scroll order feed.

## 1.2.0

### Minor Changes

- Add the official Weapp theme CSS renderer and Vite integration, plus the editable `VThemeProvider` Registry component for reactive page-root theme switching.

## 1.1.0

### Minor Changes

- Add a complete Varo retail starter, seven installable retail blocks, and screenshot-first Block documentation. Route Block controls through headless-backed Base Kit components, add reusable image-state and number-field primitives, and expose the pure theme factory for build-time mini-program theming.

## 1.0.1

### Patch Changes

- Add package READMEs and tree-shakeable module entries.
- Polish Agent artifact, source, attachment, composer, and streaming conversation Registry demos.

## 1.0.0

### Major Changes

- Initial stable release of the Varo cross-runtime component system.

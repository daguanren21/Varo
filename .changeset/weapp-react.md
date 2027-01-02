---
"@varo-ui/cli": minor
"@varo-ui/headless": minor
"@varo-ui/h5": patch
"@varo-ui/weapp": patch
"@varo-ui/react": minor
"@varo-ui/theme": minor
---

Use React function components and Hooks in WeChat mini programs with `@varo-ui/react` or install editable TSX and styles using `varo add --target weapp-react`. The experimental profile includes base controls, form validation, single and multiple selection, column, date, time and region pickers, search, incremental lists, navigation, overlays, popups, action sheets, dialogs, drawers, and toasts. It shares interaction rules with `@varo-ui/headless`.

Register a function component with `Page(createReactPage(View))` from `@varo-ui/react/page` or install `utils/react-page` for editable source. `useReactPage()` exposes page-local route parameters, visibility and readiness without sharing state between stacked pages.

Add `VBackTop` for long WeChat React pages or controlled scroll containers. Opt into `pageScroll` in `createReactPage` to use native page scrolling and `usePageScrollThreshold`.

Use `usePageWindow()` from `@varo-ui/react/page` or `utils/react-page` for visible-page window dimensions, pixel ratio and optional safe-area coordinates. Resize listeners are shared by the page's function components and released when hidden.

Handle WeChat page gestures with `useReachBottom` and `usePullDownRefresh`. `VList` supports native page loading with `autoLoad="page"` and re-arms when the displayed `dataLength` changes. Existing observer and manual modes remain available.

Read native soft keyboard height with `useKeyboardHeight()` and configure WeChat keyboard positioning, spacing, hold behavior and height events on `VInput`, `VTextarea` and `VSearchbar`. Multiline input defaults to a newline key.

Use `useNetworkStatus()` to observe device connectivity while a WeChat page is visible. `VNetworkBar` shows an offline notice with an optional action and a timed recovery message without sending network requests.

Install React code inputs, a numeric keypad, masked short codes, ratings, steps, notices, skeletons, and empty states. React-specific sources do not require a separate Wevu implementation.

Use React month calendars, cascading selectors, dropdown menus, collapsible panels, breadcrumbs and page indicators. Compose mobile layouts with grids, rows, columns, safe-area insets and sticky headers.

Select temporary WeChat files with `VUploader` and manage transfers in your application. React also supports file type badges, SVG icons, avatars and groups, watermarks, side navigation, floating shortcuts, popovers and immediate date selection.

Enable `varoReactHosts()` in the WeChat dynamic compiler for native React images, multiline fields, sliders, indexed lists, pull-to-refresh, swipe actions, maps, and canvas drawing. These components need the compiler plugin; existing React controls do not.

The editable React host plugin uses Node's UTF-8 decoder for binary compiler assets and reports `@types/node` as a development dependency. The WeChat setup guide includes on-demand Web Runtime bindings for React's scheduler and reconciler.

Scope React mini-program styles with `VThemeProvider`. The native theme entry no longer installs Vue; applications using the H5 theme root must provide Vue. Enable `VRobotChat` only on pages that register the authorized WeChat plugin and local React input card.

Use `VSwiper` and `VSwiperItem` for native WeChat carousels with controlled navigation and autoplay. The CLI accepts explicitly admitted React-only components without implying Wevu or H5 support.

Open `VImagePreview` in a WeChat React page to browse full-size images with native swiping, captions, navigation controls and per-image retry. It uses the same `varoReactHosts()` compiler plugin as `VImage` and `VSwiper`.

Use `VImagePicker` to select temporary images from the WeChat album, camera or chats. Preview and remove images locally without uploading them. `VUploader` continues to select chat attachments without the native host extension.

Register `varoReactHosts()` to enable WeChat keyboard confirmation, focus events, password masking and input limits. `VSearchbar` submits the accepted query from either the keyboard or the search button. Basic editing remains available without the extension.

Pair `VSearchSuggestions` with `useSearchHistory` for opt-in, in-memory recent terms on WeChat React. `blocks/retail-home` now supports `onSearchFocus` and a `searchPanel` slot without changing how the application submits a query.

Use `VHighlight` to mark literal keywords in plain WeChat React text. `VSearchSuggestions` accepts `highlight` for candidate labels and descriptions, without changing the selected value or requiring a host plugin.

Display prices in major units or integer cents with `VPrice`. Use `VCountDown` or `useCountDown` for pausable, resettable timers on WeChat. Neither requires the native host extension.

Manage multiple selections in React with `VCheckboxGroup`. It supports controlled and uncontrolled arrays, mixed select-all state, reversal and selection limits. `createCheckboxGroupSelection` in `@varo-ui/headless` keeps locked and off-page values intact during bulk operations.

Compose grouped rows with `VCellGroup`. Use `varoReactHosts({ maxDepth: 8 })` for deeply nested React controls on WeChat; omitting the option keeps the original template depth and size.

Display products with `VProductCard` or install `blocks/product-list` for WeChat React. The editable list keeps selection and cart actions separate, handles inventory and loading states, and displays integer-cent prices.

Add shortcuts and product actions with `VGoodsNav` and compose a checkout total with `VSubmitBar` on WeChat React. `VIcon` now includes a `cart` glyph for all three renderers.

Display integer-cent coupons with `VCoupon`, or install `blocks/retail-coupons` for an editable WeChat React list. Claim and selection are separate requests; the application controls eligibility, ownership and discounts. Neither requires the host plugin on its own.

Show collapsible signed amount rows and a separate total with `VPriceBreakdown`. Install `blocks/retail-receipt` for a WeChat React receipt that displays independent order and payment states and emits only explicitly authorized action requests.

Display expandable product feedback with `VReviewCard`, or install `blocks/retail-reviews` for a controlled rating and text editor. Helpful votes and submissions remain application decisions. WeChat React `VRate` now supports `scoreLabel` to label rating buttons.

Toggle favorites with `VFavorite` and install `blocks/retail-wishlist` for a controlled WeChat React wishlist with separate view, removal and cart permissions. `ProductList` now accepts `renderAction` for independent row actions.

Use `VCompareBar` to manage a controlled comparison tray and `blocks/retail-comparison` to display product details by field. An over-limit comparison retains all products so the application can remove items and restore results.

Install `blocks/retail-filters` for a controlled WeChat React filter drawer. Edit sorting, categories, price limits and availability without changing the product list until the application accepts the draft.

Browse product images in `VProductGallery` and open the current image in full screen. Install `blocks/retail-product-detail` for editable WeChat React product details, controlled quantity, stock limits and separate cart and purchase requests.

Use `VCartItem` for a controlled WeChat React cart row or install `blocks/retail-cart` for selection, stock corrections, integer-cent totals and a checkout snapshot. Unavailable selections must be resolved before checkout.

Show a recipient and masked phone with `VAddressCard`. Install `blocks/retail-checkout` for controlled WeChat React checkout with address validation, selected items, shipping, discounts and explicit retry. The application handles submission and payment.

Use `VAddressList` for masked address selection and independent editing permissions. `VAddressEdit` presents a controlled draft and sends save, cancel and deletion requests to the application without persisting personal data.

Product details, cart and checkout discard pending purchase taps when the selected product changes, even if the ID and price stay the same.

Display order summaries with `VOrderCard` or install `blocks/retail-order-list` for a controlled status filter, independent detail access and explicitly authorized order actions on WeChat React.

Use `VMemberCard` for membership details and metrics, or install `blocks/retail-profile` for controlled account, service and order-status shortcuts. Both work with the built-in WeChat React hosts.

Install `blocks/retail-home` for an editable WeChat React storefront with search, banner, cart count and category browsing. Install `blocks/retail-category` alone for controlled multi-category selection and independent product viewing and cart actions.

`VImagePreview` ignores delayed tap-to-close events after navigating away from an image and returning to it.

`VInputNumber` discards delayed stepper taps after a control becomes unavailable, without interrupting text entry.

WeChat React text, number, code and filter inputs now discard delayed edits from an earlier disabled or read-only session when editing resumes.

Use `VTable` on WeChat React for sortable columns, custom cells and selection that survives page changes. Enable the native host plugin for horizontal scrolling on wide tables.

A delayed select-all tap in a React table or checkbox group no longer applies to replacement rows after paging or filtering.

Switch between typed options with `VSegmented` on WeChat React. `VRadioGroup` also supports option arrays, and grouped or standalone radios can use `shape="button"`.
Pass `value={undefined}` to clear a controlled group or segmented control; omit `value` for local selection. Delayed taps on replaced React radio values are ignored.

OTP inputs now count each accepted Unicode code point as one cell and keep the host input and completion events aligned when the length or pattern changes.

Older asynchronous field checks no longer replace newer validation messages after an edit, reset, or field removal.

Use `VResult` for WeChat React feedback and recovery actions and `VTimeline` for ordered status records. Install `blocks/status-timeline` as editable React source for per-record retry and detail permissions.

Display formatted values with `VStatistic` on WeChat React. Install `blocks/summary-dashboard` for controlled groups and retry actions, or `blocks/metrics-chart` for signed comparisons and selected details. The editable order list exposes `retailOrderFilters` for sharing its filter choices with a summary.

Choose a date and an available time slot with `VTimeSelect` on WeChat React. Install `blocks/appointment-booking` for controlled booking and cancellation requests with separate permissions.

Use `VSelector` for single or multiple card choices on WeChat React, with optional descriptions and selection limits. Pass `label` to `VSwitch` to make the text part of the tap target. Install `blocks/settings-panel` for controlled switches, choices and read-only preferences.

Use `VWizard` for local or controlled step navigation on WeChat React. Install `blocks/onboarding-flow` for guided instructions and `blocks/step-form` for controlled multi-step input, field errors and submission requests.

Onboarding now requires the boolean `true` to advance or finish on H5, Wevu and WeChat React. A string such as `"false"` no longer grants permission.

Display authorized contact summaries with `VContactCard` or install `blocks/people-manager` for controlled filters, paging, details, role and status choices, approval and removal requests on WeChat React. Across H5, Wevu and React, only boolean `true` grants detail, approval or removal.

Install `blocks/profile-card` and `blocks/profile-edit` for WeChat React to display profile statistics and edit a local draft with a searchable city, phone and biography. The editor requires `varoReactHosts()` for native input fields. The application controls saving and cancellation.

WeChat React `VSelect` now ignores a queued clear tap after the selected value changes, including a switch between numeric and string keys.

Install `blocks/order-filter` on WeChat React to preview and apply multiple statuses and an inclusive order amount range. Reset changes the draft only; the application owns the applied criteria and results.

WeChat React `VInputNumber` lets you erase the last digit and type a replacement without appending the old number or committing zero.

Install `blocks/login-form` for an editable WeChat React phone and password form. Register `varoReactHosts()` for native masking. The form clears its password after submit or recovery; authentication and session management remain application-owned.

Install `blocks/schedule-calendar` for a controlled day or rolling seven-day schedule with up to 50 events on WeChat React. H5, Wevu and React now require `available: true` to offer a time slot; a truthy string no longer enables selection. Wevu also discards delayed selections when a date or offer is replaced.

Install `blocks/task-board` for a controlled WeChat React board with explicit inspect, move and approval requests. All renderers reject malformed destination lists and require `canApprove: true` for approval. Wevu also retires actions when their cards or grants change.

Install `blocks/data-grid` for controlled filtering, grouping, column visibility, pagination, expansion and text editing on WeChat React. Across renderers, grid edits require explicit boolean permissions. A save must match the complete current draft; stale or partial submissions are rejected. Switching rows retires the previous editor’s controls.

Install `blocks/mobile-operations` for controlled filters, paging, details and revision-checked action requests on WeChat React. All renderers require explicit boolean view and action grants. Check that a record exists before accessing its fields: `canViewOperation` now returns a boolean rather than narrowing the record type. Replacing a record’s revision retires the old controls in Wevu.

WeChat React adds nested component defaults and locales, notifications, expandable text, transitions, bounded drag and floating controls, a native share sheet, variable-height virtual lists, date-time and grouped pickers, and tree selection. Enable the host plugin for native interactions. Calendar, date picker, range, rating, number input, cascading choices, floating navigation, uploads and image preview gain opt-in advanced modes. Existing single-value controls retain their defaults.

Import individual React controls from `@varo-ui/react/components/<item>` and styles from `@varo-ui/react/styles/<item>.css`. Use `@varo-ui/react/hooks` or install `hooks/use-request`, `hooks/use-pagination`, `hooks/use-infinite-scroll` and `hooks/use-upload` for editable sources. Toggle controls, pagination and popups share optional change approval and imperative actions. Forms expose submit and reset through a ref. Virtual lists avoid redundant scroll writes and forms skip unrelated stable field renderers.

Install `templates/ui-kit` for React on WeChat, Wevu or Vue H5 to build an editable branded component from headless behavior, Tailwind utilities and StyleX variants without installing Varo's styled packages.

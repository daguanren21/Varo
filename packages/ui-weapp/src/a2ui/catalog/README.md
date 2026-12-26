# A2UI catalog precompiler

This build module compiles a fixed A2UI 1.0 catalog into serializable runtime
data. It retains property validation, required fields, defaults, scalar
constraints, arrays, records, schema compositions, pattern properties,
local/common references, URI checks, binder metadata and child references.

The runtime facade provides `safeParse`, `parse`, `_def`, `shape`, `element`,
`valueSchema`, `options` and `unwrap` without importing Zod. The compiler loads
the pinned full Core through an explicit `coreRoot`. Unknown JSON Schema
keywords and unsupported Zod node types fail compilation.

## API

```ts
import { compileCatalog, createCompiledCatalog } from './entry.ts'

const data = await compileCatalog(catalogObject, { coreRoot })
const catalog = createCompiledCatalog(data, precompiledStandards)
```

`entry.ts` is build-facing and imports Node modules. The build plugin points
generated native runtime code at the packaged catalog runtime entry. The
test script uses explicit `.ts` relative imports and Node's type stripping.

## Differential test

```sh
node test.ts \
  /path/to/@a2ui/web_core \
  /path/to/basic/catalog.json \
  /path/to/basic/examples
```

The test compares every component instance in the official Basic Catalog
examples, every Basic function argument schema, rejected unknown properties,
binding and nested-slot signatures, mixin layouts, defaults and parsed outputs
against the pinned full Core.

The compiler follows the pinned loader behavior. Basic Catalog date/time
`if`/`then` format annotations remain annotations because the pinned Core does not
apply them while loading catalogs. The pinned loader does enforce `uri`, so the
compiled validator enforces it too.

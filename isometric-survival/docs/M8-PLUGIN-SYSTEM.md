# M8 – Plugin System

## Security policy
- Plugin code is shipped in the reviewed application build.
- Content packs contain validated data and approved assets only.
- Remote JavaScript, `eval`, `new Function`, WebAssembly, HTML, and script
  payloads are not accepted as content-pack files.
- A declared capability is not itself permission to use a core API.

## Plugin lifecycle
The updated `PluginManager` validates plugin IDs, semantic versions, API
compatibility, dependencies, and capabilities. Dependencies activate before
the requesting plugin. Missing dependencies and cycles are rejected.
Active dependencies cannot be deactivated while dependents remain active.
If activation fails, dependencies activated in that operation are rolled back.

The permission policy defaults to deny. Grant a capability explicitly before
activation. Privileged adapters must call `PluginCapabilityGuard` at the
operation boundary.

## Content packs
`ContentPackManager` validates manifest and schema version, safe paths,
file count and byte limits, allowed MIME types, JSON structure, and SHA-256
for every file. Content is staged before activation. If activation fails,
the manager restores the previous active pack and discards the failed stage.

The IndexedDB adapter uses its own database (`isometric-survival-content-packs`)
to avoid changing the version of the existing save database. Pack records and
active pointers share one object store; pointer changes use a read/write transaction.

## Integration
```ts
const permissions = new InMemoryPluginPermissionPolicy();
permissions.grant("weather.plugin", "environment.read");
const plugins = new PluginManager(pluginApi, "1.0.0", permissions);
```

For content packs:
```ts
const repository = new IndexedDbContentPackRepository();
const verifier = new WebCryptoSha256Verifier();
const packs = new ContentPackManager(repository, verifier, {
  supportedSchemaVersion: 1,
  verifyData: (path, value) => {
    // Call the item/recipe/biome validator appropriate for this path.
  },
});
await packs.update(pack);
```

Data files require a `verifyData` callback. Do not treat untrusted content pack
metadata as instructions. Validate each data file against the relevant
game-domain schema before use.

## Validation
Run from `isometric-survival/`:
```powershell
npm run typecheck
npm run test
npm run build
```
This package has not been executed in the user's local project. M8 is not
complete until local checks and browser integration tests pass.

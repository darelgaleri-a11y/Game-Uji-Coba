# M6 – Inventory, Resource, Crafting, Basic Building

## Scope delivered

- Item definitions and item catalog.
- Inventory with slot capacity and item stacking.
- Atomic inventory transactions.
- Resource nodes and gathering service.
- Recipe catalog and crafting service.
- Basic building blueprint and placement service.
- Unit tests for each domain/application service.

All logic is TypeScript domain/application code and does not import Phaser.

## Installation

Extract the ZIP into the `isometric-survival/` application folder and merge `src/` and `tests/`. No existing source files are intentionally replaced.

## Minimal usage

```ts
import { ItemCatalog } from "./features/inventory/domain/ItemCatalog";
import { Inventory } from "./features/inventory/domain/Inventory";
import { ResourceNode } from "./features/resources/domain/ResourceNode";
import { ResourceGatheringService } from "./features/resources/application/ResourceGatheringService";
import { RecipeCatalog } from "./features/crafting/domain/RecipeCatalog";
import { CraftingService } from "./features/crafting/application/CraftingService";

const items = new ItemCatalog([
  { id: "wood", name: "Wood", maxStack: 20, category: "resource" },
  { id: "stone", name: "Stone", maxStack: 20, category: "resource" },
  { id: "axe", name: "Stone Axe", maxStack: 1, category: "tool" },
]);

const inventory = new Inventory(items, { slotCapacity: 20 });

const gathering = new ResourceGatheringService();
gathering.register(new ResourceNode({
  id: "tree-001",
  resourceType: "tree",
  totalGatherable: 5,
  drops: [{ itemId: "wood", quantity: 2 }],
}));
const gathered = gathering.gather("tree-001", inventory);

const recipes = new RecipeCatalog(items);
recipes.register({
  id: "stone-axe",
  name: "Stone Axe",
  ingredients: [
    { itemId: "wood", quantity: 3 },
    { itemId: "stone", quantity: 2 },
  ],
  outputs: [{ itemId: "axe", quantity: 1 }],
});
const crafting = new CraftingService(recipes);
const crafted = crafting.craft("stone-axe", inventory);
```

Building usage is described by `BuildingService.test.ts`; it requires a `BuildingPlacementPort` adapter to check tile occupancy. The Phaser/world adapter and player interaction hookup are intentionally left for integration after the domain tests compile.

## Important boundaries

- Inventory is in-memory only. IndexedDB persistence belongs to M7.
- Gathering currently takes a requested gather amount and applies the node's configured drops; it does not yet include tool requirements, animation, cooldown, or distance checks.
- Building checks placement through an injected port. The caller must connect that port to world collision/occupancy data.
- No Phaser classes are imported into domain logic.
- No dependency or package version is changed.

## Verify

Run from `isometric-survival/`:

```powershell
npm run typecheck
npm run test
npm run build
```

Do not mark M6 complete until local typecheck, full tests, production build, and browser interaction checks have been performed.

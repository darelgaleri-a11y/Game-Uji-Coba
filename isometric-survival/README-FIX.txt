M6 catalog compatibility fix

Replace:
isometric-survival/src/features/items/domain/ItemCatalog.ts

with the file at:
src/features/items/domain/ItemCatalog.ts

This makes the M6 catalog extend the existing inventory catalog, so Inventory and M5 BuildingService share one catalog type.

Also apply the Inventory.ts, BuildingService.ts, BuildingBlueprint.ts and CraftingRecipe.ts code from the accompanying ChatGPT message, and remove the remaining TS1294 parameter properties from the M6 classes as shown there.

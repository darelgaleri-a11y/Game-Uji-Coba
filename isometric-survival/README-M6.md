# M6 – Inventory, Resource, dan Crafting

## Isi paket
- Item catalog/definition dan inventory slot-stack.
- Resource nodes dan gathering service.
- Recipe catalog dan crafting service.
- Basic building placement service.
- Unit test untuk inventory, gathering, crafting, dan building.

## Instalasi
Ekstrak isi ZIP ke folder `isometric-survival/`. Semua file dalam ZIP ini file baru; tidak ada file lama yang ditimpa.

## Integrasi
Sistem domain M6 sengaja tidak mengimpor Phaser. `Inventory`, `ResourceNodeRegistry`, `ResourceGatheringService`, `CraftingService`, dan `BuildingPlacementService` dibuat melalui composition root atau scene adapter. Implementasi M6 playground dapat disambungkan setelah world adapter produksi menyediakan query resource nodes, collision, dan placement.

Contoh:
```ts
const catalog = new ItemCatalog();
const inventory = new Inventory(catalog, 20);
const nodes = new ResourceNodeRegistry(resourceDefinitions);
const gathering = new ResourceGatheringService(nodes, inventory);
const recipes = new RecipeCatalog(DEFAULT_RECIPES);
const crafting = new CraftingService(inventory, recipes);
```

## Validasi
Jalankan dari folder `isometric-survival`:
```powershell
npm run typecheck
npm run test
npm run build
```
Jangan tandai M6 lulus sebelum hasil perintah diperiksa dan integrasi gameplay diuji di browser.

## Catatan integrasi
WorldScene pada repository saat ini adalah kamera/chunk playground, sedangkan `createGame.ts` menjalankan `PlayerPlaygroundScene` M4. Karena itu paket ini tidak mengganti scene produksi secara otomatis dan tidak mengklaim bahwa node resource sudah ditempatkan di chunk open-world. Hubungkan service melalui adapter `PlayerWorldPort` agar gathering tetap terpisah dari Phaser.

## Adapter untuk Player M4

`ResourcePlayerWorldAdapter` mengimplementasikan kontrak `PlayerWorldPort` yang dipakai `PlayerController`. Adapter menerima collision port, registry node, dan gathering service. `PlayerController` tidak perlu mengetahui detail inventory.

## Menjalankan playground M6

Paket ini menyertakan `src/game/scenes/M6InventoryCraftingScene.ts`. Untuk mengaktifkannya, ubah dua bagian lama di `src/game/createGame.ts`:
1. Import `M6InventoryCraftingScene` dari `./scenes/M6InventoryCraftingScene` menggantikan import `PlayerPlaygroundScene`.
2. Ubah `scene: [PlayerPlaygroundScene]` menjadi `scene: [M6InventoryCraftingScene]`.

Scene M4 lama tetap ada dan tidak dihapus. Playground M6 menggunakan grid demonstrasi 16×16 untuk menguji gathering, inventory, crafting, dan building. Ini belum menggantikan chunk streaming M3 pada open world final.

# M7 – Save System

Paket ini menambahkan fondasi persistence M7 tanpa mengubah file lama dan tanpa dependency baru.

## Isi paket
- `SaveRepository` contract untuk memisahkan domain dari storage.
- `SaveService`: save/load/delete/list, schema validation, migration, export/import.
- `IndexedDbSaveRepository`: adapter penyimpanan browser.
- `AutosaveController`: interval default 60 detik, mencegah save overlap, memiliki cleanup.
- `GameSaveData`: DTO serializable untuk player, survival, inventory, world seed/delta chunk, buildings, resource nodes, plugin state, dan game config.
- Unit test menggunakan in-memory repository agar deterministik dan tidak membutuhkan browser.

## Pemasangan
Ekstrak ZIP ke folder `isometric-survival/`. Gabungkan folder `src` dan `tests`; tidak ada file lama yang diganti.

## Contoh pemakaian
```ts
import { SaveService } from "./core/persistence/SaveService";
import { IndexedDbSaveRepository } from "./platform/browser/indexeddb/IndexedDbSaveRepository";
import { AutosaveController } from "./core/persistence/AutosaveController";
import { validateGameSaveData, type GameSaveData } from "./features/save/domain/GameSaveData";
import { GAME_SAVE_MIGRATIONS } from "./features/save/domain/gameSaveMigrations";

const repository = new IndexedDbSaveRepository();
const saves = new SaveService<GameSaveData>(
  repository, validateGameSaveData,
  { schemaVersion: 1, migrations: GAME_SAVE_MIGRATIONS },
);

// gameSaveData harus dibentuk dari snapshot domain aktual.
await saves.save("slot-1", gameSaveData);
const loaded = await saves.load("slot-1");

const autosave = new AutosaveController(
  async () => { await saves.save("slot-1", captureGameSaveData()); },
  { intervalMs: 60_000, onError: (error) => console.error("Autosave gagal", error) },
);
autosave.start();

// Saat runtime dihentikan:
autosave.dispose();
await repository.close();
```

## Backup
`exportSlot("slot-1")` mengembalikan JSON string yang dapat diunduh sebagai file `.json`. `importSlot("slot-1", jsonText)` memvalidasi dan memigrasikan backup sebelum menulis slot target.

## Integrasi game yang masih diperlukan
Paket ini tidak mengubah `M6InventoryCraftingScene.ts`. Scene M6 yang diperiksa membuat player, inventory, resource nodes, dan building di memori; belum ada snapshot lengkap untuk seluruh state. Application/composition layer perlu menyediakan `captureGameSaveData()` dan `restoreGameSaveData()`, lalu menghubungkannya ke startup, tombol manual save/load, event penting, serta lifecycle shutdown.

Snapshot wajib memuat:
- Player snapshot.
- Survival state.
- Inventory snapshot.
- World seed dan delta chunk (bukan seluruh terrain).
- Building yang ditempatkan.
- Sisa kuantitas resource node.
- Plugin state dan konfigurasi game.

Jangan menyimpan class instance, Phaser Scene/GameObject, fungsi, atau object browser.

## Pengujian
Dari folder aplikasi:
```powershell
npm run typecheck
npm run test
npm run build
```
Belum ada hasil PASS yang diklaim. Setelah tes lulus, uji di browser: manual save, refresh/tutup-buka, load slot, autosave 60 detik, export, dan import ke slot lain.

## Catatan
- Browser dapat menghapus IndexedDB; gunakan export backup berkala.
- Autosave tidak menggantikan save setelah aksi penting.
- Survival offline progression tidak dibuat; sesuai GDD simulasi berhenti saat aplikasi tidak aktif.

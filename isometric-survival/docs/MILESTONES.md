# Milestones

## Prinsip

- Kerjakan satu milestone dalam satu waktu.
- Jangan memulai milestone berikutnya sebelum acceptance criteria terpenuhi.
- Simpan hasil test dan commit SHA.
- Jika test gagal, perbaiki milestone aktif terlebih dahulu.

## M0 - Design

Status: Finalized

Hasil:
- Spesifikasi game.
- Arsitektur target.
- Target perangkat.
- Pembagian tanggung jawab.

## M1 - Project Foundation

### M1.01 - Vite dan TypeScript
Status repository: source/config ditemukan.

### M1.02 - Integrasi Phaser
Status repository: dependency dan game bootstrap ditemukan.

### M1.03 - Strict TypeScript
Status repository: strict configuration ditemukan.

### M1.04 - Test setup
Status repository: Vitest config dan test dasar ditemukan.

### M1.05 - Git dan dokumentasi
Status: menunggu penerapan paket dokumentasi.

Hasil:
- README repository dan aplikasi.
- Architecture documentation.
- Coding rules.
- Project state.
- Decision records.
- Milestone records.
- Changelog.
- Test results.
- Git workflow.
- EditorConfig.
- GitHub Actions CI.

### M1.06 - First canvas
Status repository: IntegrationScene dan Phaser canvas bootstrap ditemukan. Runtime browser harus diverifikasi.

Acceptance criteria M1:
- `npm ci` berhasil.
- `npm run typecheck` berhasil.
- `npm run test` berhasil.
- `npm run build` berhasil.
- Browser menampilkan canvas Phaser.
- Tidak ada error console kritis.

## M2 - Core Architecture

- Application bootstrap.
- Typed Event Bus.
- Lifecycle management.
- State manager.
- Plugin registry dasar.
- Asset manager.
- Performance service.
### M2.05 — Phaser Asset Adapter Integration

Status: In progress — awaiting local validation.

Pekerjaan:
- Inject runtime context ke Phaser.
- Hubungkan AssetManager dengan Phaser Scene.
- Integrasikan PhaserAssetAdapter.
- Integrasikan lifecycle cleanup.
- Validasi asset loading dan unloading.

Acceptance criteria:
- Asset dapat dimuat melalui AssetManager.
- Texture tersedia di Phaser.
- Pending load dapat dibatalkan.
- Cleanup tidak meninggalkan listener.
- Unit test lulus.
- Browser menampilkan status ASSET: READY.

## M3 - Isometric World

- Grid coordinate utilities.
- Tile rendering.
- Depth sorting.
- Camera.
- Chunk manager.
- Deterministic chunk generation.
- Chunk load/unload.

## M4 - Player System

- Player domain model.
- Movement.
- Collision.
- Animation.
- Keyboard dan touch input.
- Interaction.

## M5 - Survival System

- Health.
- Hunger.
- Thirst.
- Stamina.
- Fixed-tick simulation.
- Survival state machine.

## M6 - Inventory, Resource, Crafting, Building

- Resource gathering.
- Inventory.
- Item definition.
- Item stacking.
- Recipe validation.
- Crafting.
- Basic building.

## M7 - Save System

- IndexedDB adapter.
- Save schema.
- Migration.
- Autosave.
- Manual save.
- Export/import.
- Error recovery.

## M8 - Plugin System

- Plugin API.
- Registry.
- Lifecycle.
- Dependency validation.
- Capability permissions.
- Content pack validation.
- Staging dan rollback.

## M9 - Mobile Optimization

- Responsive UI.
- Touch controls.
- Quality presets.
- Asset loading.
- PWA.
- Offline cache.
- Device profiling.

## M10 - Final QA

- Regression testing.
- Browser compatibility.
- Physical device testing.
- Security review.
- Performance review.
- Production build.
- Deployment.

Multiplayer menjadi proyek lanjutan terpisah setelah MVP stabil.

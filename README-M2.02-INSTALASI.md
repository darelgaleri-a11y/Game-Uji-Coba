# M2.02 — Core Services

Paket ini hanya berisi **file baru** untuk M2.02:
- Plugin Manager dasar
- Asset Manager
- Performance Manager
- Example Plugin
- Unit test untuk ketiga service

## Cara memasang

1. Ekstrak ZIP ini pada **root repository** `Game-Uji-Coba` (folder yang berisi folder `isometric-survival`).
2. Pastikan struktur hasil ekstraksi masuk ke folder `isometric-survival/`, bukan membuat folder proyek bersarang.
3. Paket ini tidak mengganti `package.json`, `tsconfig.json`, file M2.01, atau file M1.
4. Jika aplikasi kamu sudah memiliki file dengan nama/path yang sama, jangan timpa dulu. Bandingkan dan kirimkan isinya agar bisa direkonsiliasi.

## Struktur file

```text
isometric-survival/
├── src/
│   ├── core/
│   │   ├── assets/AssetManager.ts
│   │   ├── performance/PerformanceManager.ts
│   │   └── plugins/
│   │       ├── PluginContracts.ts
│   │       └── PluginManager.ts
│   └── plugins/
│       └── built-in/ExamplePlugin.ts
└── tests/
    └── unit/core/
        ├── assets/AssetManager.test.ts
        ├── performance/PerformanceManager.test.ts
        └── plugins/PluginManager.test.ts
```

## Pengujian

Buka terminal pada folder `isometric-survival`, lalu jalankan:

```bash
npm run typecheck
npm test
npm run build
```

Vitest sudah dikonfigurasi untuk menemukan `tests/**/*.test.ts`, sehingga tidak perlu mengubah konfigurasi test.

## Batas implementasi M2.02

- Plugin Manager mengelola registrasi dan lifecycle dasar. Dependency resolution, permission enforcement, content pack, dan rollback tetap bagian milestone Plugin System (M8).
- Asset Manager tidak mengimpor Phaser. Adapter Phaser akan menghubungkan loader engine pada tahap integrasi runtime.
- Performance Manager mencatat durasi frame dan metrik ringkas; integrasi pengukuran ke loop Phaser dilakukan pada tahap Runtime Integration.

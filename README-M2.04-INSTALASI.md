# M2.04 — Core Integration & Acceptance Validation

Paket ini hanya menambahkan file baru untuk validasi integrasi M2.04.
Tidak ada file source atau konfigurasi lama yang diganti.

## Penempatan

Ekstrak ZIP pada **root repository** `Game-Uji-Coba` (folder yang berisi
`isometric-survival/`).

Setelah diekstrak, file akan berada pada lokasi:

```text
isometric-survival/
├── docs/
│   └── M2.04-VALIDATION.md
└── tests/
    └── integration/
        ├── app/
        │   └── ApplicationBootstrap.integration.test.ts
        └── core/
            └── CoreRuntime.integration.test.ts
```

Jangan mengekstrak ke dalam `isometric-survival/isometric-survival/`.

## Yang divalidasi

- Application Bootstrap membuat dan memulai Game Runtime.
- Phaser Performance Adapter menerima event `prestep` dan `poststep`.
- Listener performance dibersihkan ketika aplikasi di-dispose.
- Core Runtime mengirim event lifecycle.
- Example Plugin diregistrasi, diaktifkan, dinonaktifkan, dan dibersihkan.
- Asset Manager memuat dan melepas asset melalui lifecycle runtime.
- State Manager menerima transisi status runtime.
- Lifecycle Manager menjalankan cleanup.

## Jalankan pengujian

Buka terminal di folder `isometric-survival/`, lalu jalankan:

```bash
npm run typecheck
npm test
npm run build
```

Paket ini tidak membutuhkan dependency baru dan tidak meminta perubahan pada
`package.json`, `package-lock.json`, `tsconfig.json`, atau konfigurasi Vitest.

## Pelaporan

Kirim output lengkap dari ketiga perintah jika ada error. Jangan tandai M2.04
lulus sebelum hasil pengujian setelah file ini dipasang diperiksa.

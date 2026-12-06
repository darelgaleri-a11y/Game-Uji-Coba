# Project State

Dokumen ini adalah ringkasan kondisi proyek yang harus diperbarui setelah setiap milestone.

## Identitas

- Nama proyek: Isometric Survival
- Repository: `darelgaleri-a11y/Game-Uji-Coba`
- Folder aplikasi: `isometric-survival/`
- Default branch yang diperiksa: `main`
- Pendekatan: Hybrid Modular Game Architecture
- Engine: Phaser 3.90.0
- Bahasa: TypeScript
- Build: Vite
- Test: Vitest

## Kondisi repository saat pemeriksaan statis

Tanggal pemeriksaan: 2026-12-06.

File yang ditemukan:
- `package.json`
- `package-lock.json`
- `tsconfig.json`
- `vite.config.ts`
- `vitest.config.ts`
- `index.html`
- `src/main.ts`
- `src/game/createGame.ts`
- `src/game/scenes/IntegrationScene.ts`
- `tests/unit/test-runner.test.ts`
- `.gitignore`

Konfigurasi yang terlihat:
- Phaser 3.90.0 terdaftar sebagai dependency.
- TypeScript strict mode aktif.
- Script `typecheck`, `test`, dan `build` tersedia.
- Test runner menggunakan environment Node.
- IntegrationScene menampilkan teks status Phaser.
- HMR dispose memanggil `game.destroy(true)`.

## Status milestone

| Item | Status | Catatan |
|---|---|---|
| M0 Design | Finalized | Dokumen spesifikasi disepakati |
| M1.01 Vite + TypeScript | Ada di repository | Belum diverifikasi ulang di mesin lokal |
| M1.02 Phaser integration | Ada di repository | Source integration ditemukan |
| M1.03 Strict TypeScript | Ada di repository | Strict options ditemukan |
| M1.04 Vitest setup | Ada di repository | Test dasar ditemukan |
| M1.05 Git and documentation | Sedang dikerjakan | Terapkan paket dokumentasi ini |
| M1.06 First canvas | Source tersedia | Runtime browser perlu diverifikasi |

Status "ada di repository" bukan pernyataan bahwa test lokal telah lulus.

## Perintah verifikasi

Jalankan dari folder `isometric-survival/`:

```powershell
npm ci
npm run typecheck
npm run test
npm run build
```

Simpan output aktual di `TEST-RESULTS.md`.

## Aturan pembaruan

Setelah milestone selesai:
1. Perbarui status milestone.
2. Catat commit SHA.
3. Catat perintah yang dijalankan.
4. Catat hasil test.
5. Catat masalah yang belum selesai.
6. Jangan mengubah status menjadi lulus tanpa bukti.

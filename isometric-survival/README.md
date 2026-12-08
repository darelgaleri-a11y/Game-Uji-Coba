# Isometric Survival

Game survival web 2D isometric dengan target browser desktop dan mobile, termasuk perangkat Android kelas bawah dengan RAM total 2 GB.

## Status proyek

- - Tahap: M2 Core Architecture — M2.05 Asset Adapter Integration
- Engine: Phaser 3.90.0
- Bahasa: TypeScript
- Build tool: Vite
- Test runner: Vitest
- Mode awal: single-player
- Dunia: open world berbasis chunk
- Sistem konten: controlled plugin dan content pack
- Penyimpanan lokal: IndexedDB pada milestone persistence

## Persyaratan pengembangan

- Node.js 22.12 atau lebih baru
- npm yang disertakan dengan Node.js
- Git
- Browser modern

## Instalasi

```powershell
npm ci
```

## Perintah

```powershell
npm run dev
npm run typecheck
npm run test
npm run build
npm run preview
```

## Struktur saat ini

```text
isometric-survival/
├── public/
├── src/
│   ├── assets/
│   ├── game/
│   │   ├── createGame.ts
│   │   └── scenes/
│   │       └── IntegrationScene.ts
│   ├── main.ts
│   └── style.css
├── tests/
│   └── unit/
├── docs/
├── index.html
├── package.json
├── package-lock.json
├── tsconfig.json
├── vite.config.ts
└── vitest.config.ts
```

Struktur target jangka panjang dijelaskan dalam `docs/ARCHITECTURE.md`. Jangan membuat seluruh folder target sekaligus sebelum milestone yang membutuhkannya.

## Aturan perubahan

1. Baca `docs/PROJECT-STATE.md` sebelum mengerjakan milestone baru.
2. Ikuti `docs/CODING-RULES.md`.
3. Jangan mengubah dependency tanpa alasan dan catatan.
4. Jangan menempatkan gameplay logic di dalam Phaser Scene.
5. Jalankan `npm run build` sebelum menyatakan perubahan selesai.
6. Catat hasil test yang benar-benar dijalankan di `docs/TEST-RESULTS.md`.
7. Commit perubahan per unit kerja yang jelas.

## Target performa

Target desain adalah 30 FPS pada perangkat kelas bawah. Ini bukan jaminan sebelum diuji pada perangkat fisik. RAM 2 GB adalah total RAM perangkat, bukan alokasi khusus untuk game.

## Lisensi

Lisensi proyek belum ditetapkan. Jangan mengasumsikan source code atau asset pihak ketiga boleh digunakan tanpa pemeriksaan lisensi.

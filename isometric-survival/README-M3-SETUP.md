# M3 Isometric World — Paket file baru

Paket ini hanya berisi file baru. Tidak ada file lama yang ditimpa.

## Target folder

Ekstrak isi ZIP ke folder `isometric-survival/` milik proyek, bukan ke root repository.

Contoh:
- `isometric-survival/src/features/world/...`
- `isometric-survival/src/platform/phaser/...`
- `isometric-survival/tests/unit/features/world/...`

Jika Windows meminta konfirmasi pembuatan folder, pilih Yes.

## File lama yang harus diganti

Setelah menyalin file ZIP, ganti isi file berikut menggunakan kode lengkap yang diberikan di chat:

- `src/game/createGame.ts`

Dokumentasi lama yang diperbarui juga diberikan lengkap di chat:

- `docs/PROJECT-STATE.md`
- `docs/MILESTONES.md`
- `docs/CHANGELOG.md`

Jangan mengganti file lain.

## Fitur yang disediakan

- Konversi koordinat isometrik 64 x 32.
- Chunk 16 x 16 tile.
- Deterministic seed-based terrain generation.
- 3 x 3 active chunk neighborhood.
- Chunk load dan unload saat kamera berpindah.
- Phaser isometric tilemap per chunk.
- Camera pan dengan arrow keys dan pointer drag.
- Camera zoom dengan mouse wheel.
- Depth sorting helper berdasarkan titik kaki objek.
- Unit tests untuk domain dan chunk manager.

## Menjalankan verifikasi

Jalankan dari folder `isometric-survival/`:

```bash
npm run typecheck
npm test
npm run build
```

Kemudian jalankan:

```bash
npm run dev
```

Periksa browser:
1. Dunia isometrik muncul.
2. Overlay menunjukkan 9 active chunks.
3. Pan kamera dengan arrow keys.
4. Drag area permainan dengan mouse atau sentuhan.
5. Zoom dengan mouse wheel.
6. Saat kamera melintasi batas chunk, koordinat center berubah dan jumlah active chunks tetap 9.
7. Tidak ada error di browser console.

Catatan: paket ini belum diuji pada mesin lokal pengguna. Jangan tandai M3 lulus sebelum output typecheck, test, build, dan pemeriksaan browser diperiksa.

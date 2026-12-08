# M4 - Player System

Paket ini menambahkan file baru untuk milestone M4 ke aplikasi `isometric-survival`.

## Isi

- Player domain model.
- Isometric input mapping.
- Movement dan collision port.
- Animation state resolver.
- Interaction system.
- Player application controller.
- Phaser keyboard dan virtual touch joystick adapter.
- Phaser player view sementara berbasis primitive.
- Player playground scene untuk menguji M4 tanpa mengikat domain ke Phaser.
- Unit test untuk domain dan application layer.

## Cara memasang

1. Ekstrak ZIP.
2. Salin seluruh isi folder `src/` ke folder `isometric-survival/src/`.
3. Salin seluruh isi folder `tests/` ke folder `isometric-survival/tests/`.
4. Jangan menghapus atau mengganti file M1-M3 yang sudah ada.
5. Terapkan penggantian `src/game/createGame.ts` yang diberikan di chat.
6. Jalankan perintah validasi dari folder `isometric-survival/`:

```bash
npm run typecheck
npm run test
npm run build
```

Tidak ada dependency baru.

## Catatan integrasi M3

Repository yang diperiksa saat paket ini dibuat belum menampilkan modul World/Coordinate/Chunk pada branch `main`. Karena itu, `PlayerPlaygroundScene` memakai `PlaygroundWorld` dan `PlaygroundProjection` lokal sebagai test adapter sementara.

Player domain hanya bergantung pada `PlayerWorldPort` dan `PlayerCoordinatePort`. Adapter presentasi menggunakan `PlayerProjectionPort`. Setelah implementasi M3 tersedia di branch yang sama, hubungkan collision dan konversi koordinat melalui adapter ke World/Coordinate M3. Jangan memindahkan business logic Player ke Phaser Scene.

## Batas klaim

Paket ini belum dianggap lulus sebelum pengguna menjalankan typecheck, unit test, build, dan pemeriksaan browser. Playground adalah alat validasi integrasi M4, bukan implementasi final World M3 atau asset karakter final.

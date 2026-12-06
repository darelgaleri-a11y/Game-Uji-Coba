# Architecture Decision Records

Keputusan yang telah disepakati dan tidak boleh diubah diam-diam.

## ADR-001: Phaser 3 sebagai engine

Status: Accepted

Phaser 3.90.0 digunakan sebagai baseline engine 2D HTML5. Versi dependency dipin melalui package-lock.json.

Alasan:
- Fokus proyek adalah game 2D.
- Mendukung WebGL dan Canvas.
- Mendukung browser desktop dan mobile.
- Cocok untuk pendekatan web-first.

Perubahan engine memerlukan evaluasi teknis dan persetujuan.

## ADR-002: TypeScript strict

Status: Accepted

Semua source code menggunakan TypeScript dengan strict checking.

Alasan:
- Mengurangi kesalahan tipe.
- Memperjelas kontrak modul.
- Membantu pemeliharaan jangka panjang.

## ADR-003: Modular Monolith sebagai bentuk awal

Status: Accepted

Aplikasi awal dibangun sebagai satu aplikasi modular, bukan microservices.

Alasan:
- Single-player tidak memerlukan layanan terpisah.
- Lebih mudah dikembangkan dan diuji.
- Batas modul tetap disiapkan untuk skala lebih besar.

## ADR-004: Controlled Plugin

Status: Accepted

Plugin harus terdaftar, memiliki versi API, dependency, dan capability yang jelas. Kode plugin menjadi bagian build yang ditinjau. Update konten terpisah menggunakan content pack tervalidasi.

## ADR-005: Chunk-based open world

Status: Accepted

Dunia dibagi menjadi chunk dan hanya area relevan yang aktif. Ukuran awal 16 x 16 tile dan area aktif 3 x 3 chunk adalah nilai baseline yang dapat disesuaikan setelah profiling.

## ADR-006: Local-first single-player

Status: Accepted

Versi awal berjalan tanpa akun dan tanpa server wajib. IndexedDB menjadi adapter penyimpanan lokal ketika milestone persistence dikerjakan.

## ADR-007: Multiplayer ditunda

Status: Accepted

Multiplayer bukan bagian MVP. Batas simulation dan transport disiapkan, tetapi network stack dan authoritative server belum dibangun.

## ADR-008: Perangkat kelas bawah

Status: Accepted

Perangkat dengan RAM total 2 GB menjadi target pengujian. Target 30 FPS adalah sasaran desain yang harus dibuktikan pada perangkat fisik.

## ADR-009: Vite dan Vitest

Status: Accepted

Vite mengelola dev server dan production build. Vitest menjadi unit test runner. Typecheck dijalankan secara eksplisit melalui script `typecheck`.

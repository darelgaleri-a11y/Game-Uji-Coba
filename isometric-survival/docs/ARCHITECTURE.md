# Architecture

## 1. Tujuan

Dokumen ini menjelaskan arsitektur target Isometric Survival. Arsitektur target berkembang bertahap. Folder atau service hanya dibuat ketika milestone terkait dikerjakan.

## 2. Keputusan arsitektur

Nama pendekatan: Hybrid Modular Game Architecture.

Kombinasi:
- Modular Monolith sebagai bentuk aplikasi awal.
- Feature-Based untuk pengelompokan gameplay.
- Controlled Plugin untuk ekstensi yang terdaftar.
- Component-Based untuk komposisi entitas dan kemampuan.
- Event-Driven untuk komunikasi antarmodul.
- Data-Driven untuk definisi item, resep, biome, dan konten.
- State Machine untuk lifecycle dan kondisi gameplay.

## 3. Lapisan sistem

### Application layer
Menjadi composition root. Menginisialisasi konfigurasi, service, feature, plugin, dan Phaser.

### Core layer
Menyediakan kontrak dan layanan lintas fitur:
- lifecycle
- typed event bus
- plugin registry dan manager
- asset manager
- persistence interface
- performance monitoring
- simulation clock
- state management

Core tidak boleh mengimpor implementasi fitur tertentu.

### Feature layer
Setiap fitur memiliki tanggung jawab terbatas. Target fitur:
- player
- survival
- world
- inventory
- resources
- crafting
- building
- environment
- quests

Fitur tidak boleh mengakses file internal fitur lain secara langsung. Gunakan kontrak aplikasi atau event yang bertipe.

### Platform layer
Mengisolasi API browser dan Phaser. Phaser Scene, input, kamera, tilemap, dan renderer berada di lapisan ini.

### Content layer
Menyimpan definisi data yang tervalidasi, bukan logika bebas. Contohnya item, resep, biome, karakter, dan konfigurasi world generation.

### Plugin layer
Memuat plugin yang telah masuk registry dan memenuhi API version. Plugin memperoleh kemampuan melalui Plugin API, bukan akses bebas ke Core.

## 4. Batas ketergantungan

Aturan arah dependency:

```text
Application / Composition Root
       |
       v
Core Contracts <---- Feature Application Logic
       ^                      |
       |                      v
Platform Adapters       Domain Models
       |
       v
Phaser / Browser APIs
```

Domain dan gameplay logic tidak boleh bergantung pada Phaser GameObject atau Phaser Scene.

## 5. World streaming

Dunia open world menggunakan chunk streaming.

Konfigurasi desain awal:
- Grid isometrik.
- Ukuran chunk awal 16 x 16 tile.
- Area aktif awal 3 x 3 chunk.
- Seed deterministik.
- Chunk di luar area aktif dapat dilepas dari memori.
- Perubahan pemain disimpan sebagai delta, bukan menyimpan ulang seluruh terrain.

Angka tersebut adalah baseline awal dan harus dievaluasi melalui profiling.

## 6. Koordinat isometrik

Untuk tile width `W`, tile height `H`, koordinat grid `(tileX, tileY)` dikonversi menjadi:

```ts
screenX = (tileX - tileY) * (W / 2);
screenY = (tileX + tileY) * (H / 2);
```

Konversi balik harus disediakan oleh satu modul koordinat. Jangan menyalin rumus konversi di banyak fitur.

## 7. Simulation dan rendering

Simulation berjalan dengan fixed timestep yang ditentukan oleh Game Runtime. Rendering boleh mengikuti refresh rate perangkat.

Gameplay state tidak boleh dihitung berdasarkan jumlah frame. Perhitungan waktu harus menggunakan delta simulasi atau tick.

## 8. Plugin dan content pack

Code plugin adalah bagian dari build aplikasi yang ditinjau dan dirilis. Jangan menjalankan JavaScript jarak jauh atau kode plugin tidak tepercaya.

Content pack dapat berisi data dan asset yang divalidasi. Setiap pack memerlukan:
- id
- version
- schemaVersion
- asset manifest
- integrity metadata
- compatibility declaration

Pembaruan content pack menggunakan staging dan rollback. Jangan mengganti konten aktif sebelum validasi selesai.

## 9. Persistence

IndexedDB menjadi adapter penyimpanan lokal. Domain menggunakan interface repository agar logika gameplay tidak bergantung langsung pada IndexedDB.

Data save memerlukan schema version, validasi, migration, dan mekanisme export/import.

## 10. Multiplayer masa depan

Versi awal adalah single-player. Siapkan batas antara command, simulation, dan transport. Jangan menambahkan network code sebelum milestone multiplayer disetujui.

Multiplayer masa depan memerlukan authoritative server, validasi command, sinkronisasi state, autentikasi, dan mitigasi cheat. Persiapan interface tidak berarti multiplayer otomatis dapat ditambahkan tanpa perubahan.

## 11. Prinsip performa

- Load asset sesuai kebutuhan.
- Unload asset dan chunk yang tidak aktif.
- Gunakan object pooling untuk objek yang sering dibuat ulang.
- Batasi partikel, shadow, dan efek.
- Hindari alokasi objek besar setiap frame.
- Batasi frekuensi update AI yang jauh dari pemain.
- Sediakan kualitas grafis Low sebagai baseline.
- Ukur performa pada perangkat fisik.

## 12. Kondisi implementasi

Dokumen ini adalah target arsitektur. Pada M1, hanya fondasi Vite, TypeScript, Phaser, dan test runner yang tersedia. Sistem chunk, plugin manager, persistence, dan feature modules belum boleh dianggap sudah diimplementasikan.

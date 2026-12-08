# M2.06 — Core Architecture Integration Verification

Paket ini menambahkan integration test untuk memeriksa kerja sama core services
yang sudah ada. Paket ini tidak mengganti source code atau konfigurasi lama.

> Catatan: GDD mendefinisikan ruang lingkup dan acceptance criteria M2, tetapi
> tidak memberi penomoran sub-tahap M2.01–M2.06. Paket ini menggunakan M2.06
> sebagai nama kerja untuk verifikasi integrasi core architecture.

## Isi paket

File baru:

```text
isometric-survival/
└── tests/
    └── integration/
        └── core/
            └── CoreArchitecture.integration.test.ts
```

File panduan ini berada di root repository:

```text
README-M2.06-INSTALASI.md
```

## Cara memasang

1. Ekstrak ZIP pada root repository `Game-Uji-Coba`, yaitu folder yang berisi
   folder `isometric-survival`.
2. Izinkan file baru dibuat pada lokasi yang ditampilkan di atas.
3. Tidak ada file lama yang perlu ditimpa.
4. Tidak ada dependency atau konfigurasi yang perlu diubah.

## Cara menjalankan test

Buka terminal pada folder `isometric-survival`, lalu jalankan:

```bash
npm run typecheck
npm test
npm run build
```

`vitest.config.ts` yang sudah ada mencakup pola `tests/**/*.test.ts`, sehingga
integration test baru akan ikut dijalankan oleh `npm test` dan `npm run build`.

## Cakupan pemeriksaan

- Composition root menginisialisasi core services.
- Example plugin terdaftar.
- Plugin dapat diaktifkan dan dinonaktifkan melalui GameRuntime.
- Event `runtime:started` dan `runtime:disposed` diterima.
- Asset dapat dimuat dan dibersihkan ketika runtime di-dispose.
- Performance Manager mencatat sampel frame.
- Lifecycle cleanup dijalankan dalam urutan yang diharapkan.
- Pemanggilan dispose berulang tidak mengulang cleanup.

## Batas verifikasi

Test ini berjalan di environment Node milik Vitest. Test ini tidak menggantikan
pemeriksaan visual Phaser di browser atau pengujian pada perangkat Android.

Jangan menandai M2 selesai hanya berdasarkan file test yang ditambahkan.
Jalankan perintah di atas dan periksa hasil aktual terlebih dahulu.

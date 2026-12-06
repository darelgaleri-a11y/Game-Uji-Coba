# Coding Rules

Aturan ini berlaku untuk semua perubahan source code.

## 1. Bahasa dan konfigurasi

- Gunakan TypeScript.
- Pertahankan `strict: true`.
- Jangan menurunkan pemeriksaan TypeScript untuk menghilangkan error.
- Hindari `any`. Gunakan `unknown` lalu lakukan narrowing.
- Tangani kemungkinan `undefined`, sesuai `noUncheckedIndexedAccess`.
- Gunakan `import type` untuk import yang hanya berisi tipe.
- Jangan menambahkan dependency tanpa alasan teknis dan persetujuan.

## 2. Struktur kode

- Satu file memiliki satu tanggung jawab utama.
- Pisahkan domain logic, application logic, dan platform adapter.
- Jangan menaruh seluruh gameplay logic di Phaser Scene.
- Jangan membuat barrel export besar tanpa kebutuhan.
- Hindari circular dependency.
- Gunakan nama file dan simbol yang deskriptif.

## 3. Batas Phaser

Phaser digunakan untuk rendering, input, kamera, audio, asset loading, dan lifecycle scene.

Aturan:
- Domain model tidak boleh mengimpor Phaser.
- Gameplay rules tidak boleh bergantung pada Phaser.GameObject.
- Phaser Scene menjadi adapter/presentation layer.
- Listener, timer, tween, dan resource harus dibersihkan ketika scene berhenti.
- Jangan mendaftarkan listener berulang kali tanpa cleanup.

## 4. State dan event

- Hindari global mutable state.
- Gunakan typed event payload.
- Nama event harus spesifik dan konsisten.
- Event tidak boleh menjadi pengganti semua pemanggilan fungsi.
- Gunakan direct method/API untuk operasi yang membutuhkan hasil langsung.
- Tentukan siapa pemilik state dan siapa yang boleh mengubahnya.

## 5. Plugin

- Plugin harus terdaftar secara eksplisit.
- Plugin menggunakan Plugin API yang terdokumentasi.
- Plugin tidak boleh mengimpor internal Core.
- Periksa API version, dependency, dan capability.
- Plugin harus menyediakan cleanup.
- Jangan gunakan `eval`, `new Function`, atau remote executable code.
- Konten eksternal harus divalidasi sebelum diaktifkan.

## 6. Data dan save

- Validasi data pada batas masuk.
- Beri schema version pada save dan content pack.
- Jangan menyimpan class instance Phaser ke IndexedDB.
- Simpan data serializable.
- Perubahan format save harus memiliki migration.
- Tangani quota error dan kegagalan transaksi.

## 7. Performa

- Hindari membuat array, object, atau closure baru di hot path tanpa alasan.
- Gunakan pooling jika profiling menunjukkan manfaat.
- Jangan memuat seluruh open world sekaligus.
- Hindari update sistem yang jauh dari pemain setiap frame.
- Jangan mengoptimasi berdasarkan tebakan saja. Catat hasil profiling.

## 8. Pengujian

Setiap fitur non-trivial harus memiliki unit test.
Perubahan yang menghubungkan dua modul harus memiliki integration test.
Bug yang pernah ditemukan harus dipertimbangkan untuk regression test.

Nama test:
- `*.test.ts`

Test harus deterministik dan tidak bergantung pada jaringan eksternal.

## 9. Definition of Done

Perubahan dianggap selesai hanya jika:
1. Kode sesuai arsitektur.
2. Typecheck lulus.
3. Test terkait lulus.
4. Build lulus.
5. Tidak ada error runtime yang belum dijelaskan.
6. Dokumentasi diperbarui.
7. Perubahan dicatat di changelog bila berdampak pada proyek.

ChatGPT tidak boleh mengklaim test berhasil tanpa output test dari lingkungan yang benar-benar menjalankannya.

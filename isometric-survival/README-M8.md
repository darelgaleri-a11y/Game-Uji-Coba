# M8 – Plugin System

ZIP ini menambahkan permission policy, capability guard, semantic-version
utility, content-pack validation/staging/activation, IndexedDB repository,
unit tests, dan dokumentasi. Content pack data memerlukan callback `verifyData` untuk validasi schema.

## Satu file lama yang harus diganti
Ganti `isometric-survival/src/core/plugins/PluginManager.ts` dengan versi
lengkap yang ditulis di chat. Versi itu mengimpor `PluginPermissionPolicy`
dan `isValidSemanticVersion` dari file baru yang ada di ZIP.

Jangan mengganti `PluginContracts.ts`, `CorePluginAPI.ts`, atau `GameRuntime.ts`.
Agar permission dapat dikonfigurasi melalui composition root, ikuti patch kecil
untuk `createGameRuntime.ts` yang saya tulis di chat.

## Pemasangan
1. Buat commit/backup terlebih dahulu.
2. Ekstrak isi ZIP ke folder `isometric-survival/` dan gabungkan folder.
3. Ganti `src/core/plugins/PluginManager.ts` memakai kode dari chat.
4. Jalankan `npm run typecheck`.
5. Jika lulus, jalankan `npm run test`.
6. Terakhir jalankan `npm run build`.

Jangan integrasikan content pack ke gameplay sebelum semua pengujian lulus.

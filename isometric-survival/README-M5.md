# M5 – Survival System

Paket ini menambahkan domain survival yang tidak bergantung pada Phaser.

## Isi paket

- `src/features/survival/domain/SurvivalTypes.ts`
- `src/features/survival/domain/defaultSurvivalConfig.ts`
- `src/features/survival/domain/SurvivalStateMachine.ts`
- `src/features/survival/domain/SurvivalSimulation.ts`
- Unit test untuk simulasi dan state machine.

## Cara memasang

Ekstrak isi ZIP ke folder `isometric-survival/` milik repository. Folder `src` dan `tests` akan digabungkan dengan folder yang sudah ada. Paket ini tidak mengganti file lama.

## Cara memakai

Buat instance di composition root (bukan di Phaser Scene):

```ts
import { SurvivalSimulation } from "./features/survival/domain/SurvivalSimulation";

const survival = new SurvivalSimulation();

// Dipanggil dari update loop adapter dengan delta Phaser dalam milidetik.
// `applicationActive` harus false ketika tab/app tidak aktif atau game dipause.
survival.advanceFrame(deltaMs, applicationActive);

// Untuk aktivitas berkelanjutan seperti berlari:
survival.setExerting(isRunning);

// Untuk biaya aksi satu kali seperti dodge:
const canDodge = survival.spendStamina(15);

// HUD dapat berlangganan perubahan state:
const unsubscribe = survival.subscribe((state) => {
  // Perbarui HUD dari state.vitals dan state.condition.
});

// Jalankan unsubscribe saat pemilik sistem dihentikan/dibuang.
```

`advanceFrame` menggunakan fixed tick 20 Hz. Waktu ketika `applicationActive` false dibuang dan tidak akan dikejar ketika aplikasi aktif kembali.

## Aturan awal

- Semua vitals berada pada rentang 0–100.
- Hunger dan thirst berkurang per detik simulasi.
- Health mulai berkurang jika hunger atau thirst mencapai 0.
- Jika keduanya habis, kedua sumber damage dijumlahkan.
- Stamina berkurang saat `setExerting(true)` dan pulih saat tidak exerting.
- `spendStamina` menangani biaya aksi satu kali dan gagal tanpa mengubah state jika stamina tidak cukup.
- Health 0 berarti `dead`; kondisi dead menghentikan tick.

Angka tuning pada `defaultSurvivalConfig.ts` adalah baseline sementara karena GDD belum menentukan angka balance. Nilai tersebut harus dievaluasi lewat playtest.

## Pengujian

Dari folder aplikasi:

```powershell
npm run typecheck
npm run test
npm run build
```

Jangan menandai M5 lulus sebelum output ketiga perintah diperiksa dan integrasi HUD/game loop diuji di browser.

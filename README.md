# NusaKata 3D

Game browser 3D berbahasa Indonesia untuk anak kelas 1 SD. Pemain menjelajahi pulau bersama Kata si rubah, menjawab soal melalui tiga portal, dan mengumpulkan bintang.

## Mode belajar

- **Huruf** — mengenali huruf besar dan kecil.
- **Suku Kata** — menemukan suku kata awal dan melengkapi kata.
- **Kata** — membaca kata dan mencocokkannya dengan gambar.
- **Berhitung** — menghitung benda serta penjumlahan sederhana.

Setiap ronde berisi 5 soal tanpa batas waktu. Jawaban salah menampilkan jawaban yang benar; tiga kesalahan memicu layar coba lagi yang suportif.

## Kontrol

- Klik atau sentuh kartu jawaban.
- **← / →** memilih jawaban, **Enter** atau **Spasi** menjawab.
- **1 / 2 / 3** memilih portal secara langsung.
- **WASD / tombol panah** menggerakkan Kata di area bermain.
- **Esc** menjeda atau melanjutkan permainan.
- Tombol **Dengar** membacakan soal dengan suara bahasa Indonesia jika tersedia di browser.

## Menjalankan

```bash
npm install
npm run dev
```

Build produksi:

```bash
npm run build
npm run preview
```

## Teknologi dan aset

React, TypeScript, Vite, Three.js, Web Audio, dan Web Speech API. Karakter, pulau, pepohonan, portal, awan, air, dan partikel dibuat prosedural dari geometri Three.js; tidak ada aset gambar atau model pihak ketiga. Ikon antarmuka memakai Lucide (ISC) dan gambar benda memakai emoji sistem.

Progres, bintang, dan pengaturan suara disimpan di `localStorage` browser ini saja. Progres tidak tersinkronisasi antarperangkat dan dapat hilang jika data browser dibersihkan. Tombol pengaturan ulang tersedia pada dialog **Cara bermain**.

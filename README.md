# NusaKata 3D

Game browser 3D berbahasa Indonesia untuk anak yang sedang belajar membaca. Pemain menjelajahi pulau bersama Kata si rubah, menjawab soal melalui tiga portal, dan mengumpulkan bintang.

## Jalur belajar membaca

- **Level 1–26: Huruf A–Z** — mengenali bentuk besar dan kecil serta kata yang diawali huruf tersebut.
- **Level 27: Vokal** — mengenali A, I, U, E, dan O.
- **Level 28–46: Suku kata** — melatih BA, BI, BU, BE, BO dan pola konsonan-vokal lain satu huruf demi satu huruf.
- **Level 47: Huruf Q dan X** — latihan tambahan untuk dua huruf yang lebih jarang muncul.
- **Level 48–52: Membaca** — merangkai suku kata menjadi kata, membaca kata yang lebih panjang, frasa, lalu kalimat sederhana.

Setiap level berisi 5 soal tanpa batas waktu. Selesaikan level untuk membuka pelajaran berikutnya. Jawaban salah menampilkan jawaban yang benar; tiga kesalahan memicu layar coba lagi yang suportif.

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

## Identitas visual dan aset

Identitas NusaKata by Kastriva memakai warna turquoise, biru langit, coral, kuning, ungu, hijau, navy, dan aqua dari panduan merek. Logo vektor, favicon, app icon, ikon navigasi, maskot, dan badge reward berada di `public/assets/branding/`. Maskot rubah diolah dari referensi yang disertakan dalam bundle. Aset dekorasi dunia 3D tetap dibuat prosedural dengan Three.js.

## Teknologi

React, TypeScript, Vite, Three.js, Web Audio, dan Web Speech API. Ikon antarmuka tambahan memakai Lucide (ISC) dan gambar benda memakai emoji sistem. Manifest web app dan ikon ukuran iOS/Android tersedia untuk pemasangan di layar utama.

Progres level, bintang, dan pengaturan suara disimpan di `localStorage` browser ini saja. Progres tidak tersinkronisasi antarperangkat dan dapat hilang jika data browser dibersihkan. Kemajuan bintang lama tetap dibaca saat game diperbarui. Tombol pengaturan ulang tersedia pada dialog **Cara bermain**.

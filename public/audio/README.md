# Audio Bahasa Indonesia NusaKata

Klip audio dalam folder ini adalah hasil prarekaman suara Bahasa Indonesia untuk pertanyaan, petunjuk, contoh, dan umpan balik game. Game memutarnya sebagai berkas audio biasa, sehingga perangkat pemain tidak memerlukan mesin text-to-speech.

Suara dibuat dengan Microsoft Andika yang tersedia pada komputer pengembangan melalui Windows Speech. Mesin suara tidak disertakan dalam game. Kecepatan baca bisa diatur dari halaman awal.

Daftar klip dan teks yang dicocokkan game ada di `manifest.json`. Untuk memperbarui daftar setelah konten soal berubah, jalankan:

```powershell
node scripts/generate-speech-manifest.mjs
pwsh -NoProfile -File scripts/generate-speech-audio.ps1
```

Panduan Microsoft tentang ketersediaan suara Andika di Windows: <https://support.microsoft.com/en-gb/accessibility/windows/narrator/appendix-a-supported-languages-and-voices>

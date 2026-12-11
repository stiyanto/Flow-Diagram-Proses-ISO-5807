# Contoh diagram kantor dari permintaan awal sampai revisi

[English](README.md) | [Bahasa Indonesia](README.id.md)

![Diagram kantor setelah revisi](office-revised.png)

[SVG revisi untuk Figma](office-revised.svg) | [HTML untuk cetak](office-revised.html) | [JSON revisi](office-revised.json) | [SVG awal](office-initial.svg) | [JSON awal](office-initial.json)

Dalam contoh ini, tim Komersial menyiapkan proposal. Pemeriksa meninjau isinya, lalu GM menyetujui atau meminta perbaikan. Tim kemudian mengirim proposal. Permintaan revisinya adalah menambahkan pencatatan waktu pada langkah pengiriman.

Tes memakai pilihan yang sudah ditentukan: swimlane bisnis, A3 portrait dan profil A corporate. Prosesnya memakai rancangan CRM yang masih dikembangkan dan diizinkan pemiliknya sebagai contoh. Tidak ada catatan pelanggan asli.

## Langkah yang diuji

1. Mulai tanpa pilihan dan periksa apakah tool menanyakan jenis diagram, kertas dan warna.
2. Pilih proses bisnis, lalu periksa apakah pertanyaan berikutnya hanya tentang kertas dan warna.
3. Lengkapi pilihan, ambil pertanyaan proses, lalu gunakan contoh alur yang sudah disiapkan.
4. Periksa uraian proses dan buat diagram awal revisi 0.1.
5. Kirim perubahan yang menghubungkan garis ke langkah yang tidak ada. Pastikan perubahan ditolak tanpa membuat atau mengubah file hasil.
6. Pakai kembali pilihan yang sama, ubah langkah pengiriman, lalu buat revisi 0.2. File versi awal tetap utuh.
7. Buka hasil di Chrome, periksa teks revisi dan layer, lalu cetak satu halaman A3 portrait.

Jalankan `npm run verify:workflow`, kemudian `npm run verify:gallery`. Bukti ada pada [alur MCP](../../docs/reviews/usage-verification.json) dan [browser/cetak](../../docs/reviews/gallery-verification.json).

## Pemeriksaan manual

Tes ini memakai skrip. Jawabannya berasal dari fixture, yaitu data uji yang sudah disiapkan, sehingga hasilnya tidak mewakili rekaman percakapan manusia lewat aplikasi MCP. Pemilik repo sudah mengonfirmasi impor SVG ke Figma berjalan mulus. Lihat [catatan penerimaan manual](../../docs/reviews/manual-acceptance.json). Percakapan lengkap melalui UI setiap aplikasi MCP belum direkam.

[Catatan rilis terbaru](../../docs/releases/v0.1.1.md) menjelaskan pemeriksaan dan batas fitur. [Catatan v0.1.0](../../docs/releases/v0.1.0.md) menyimpan daftar pemeriksaan awal.

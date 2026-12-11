# Uji penggunaan kantor dari awal

![Revisi diagram kantor](office-revised.png)

[SVG revisi untuk Figma](office-revised.svg) · [HTML cetak](office-revised.html) · [JSON revisi](office-revised.json) · [SVG awal](office-initial.svg) · [JSON awal](office-initial.json)

Skenario dummy terarah: tim Komersial menyiapkan proposal, Pemeriksa meninjau, GM menyetujui atau meminta revisi, kemudian proposal dikirim. Perubahan permintaan: tambahkan pencatatan waktu pengiriman pada aktivitas kirim. Pilihan eksplisit dalam fixture: swimlane bisnis, A3 portrait, profil A corporate. Tidak memakai data pelanggan asli.

Pengujian melalui server MCP stdio:

1. Mulai tanpa preferensi; tool mengembalikan pertanyaan jenis, kertas dan warna.
2. Pilih bisnis; tool hanya menanyakan kertas dan warna yang tersisa.
3. Lengkapi preferensi dan ambil pertanyaan proses; gunakan rancangan proses dummy yang sudah didefinisikan.
4. Validasi dan hasilkan diagram awal revisi 0.1.
5. Kirim revisi dengan target edge tidak dikenal; pastikan ditolak tanpa file baru/perubahan output.
6. Pakai kembali preferensi yang sama, ubah aktivitas kirim, hasilkan revisi 0.2 dan pertahankan file awal.
7. Buka hasil terbaru di Chrome, periksa teks revisi/layer dan cetak satu halaman A3 portrait.

Jalankan `npm run verify:workflow` lalu `npm run verify:gallery`. Bukti: [alur MCP](../../docs/reviews/usage-verification.json) dan [browser/cetak](../../docs/reviews/gallery-verification.json).

Ini uji integrasi dengan jawaban fixture, bukan rekaman wawancara pengguna melalui UI klien. Impor Figma dan uji percakapan klien ditandai sebagai penerimaan manual dalam [catatan rilis](../../docs/releases/v0.1.0.md).

# Troubleshooting

| Gejala | Pemeriksaan dan perbaikan |
| :--- | :--- |
| MCP tidak muncul | Pastikan Node 24+, jalankan `npm ci --ignore-scripts`, `npm run build`, lalu `npm run register -- --check`. Restart klien. |
| Tool ERD tidak terlihat | Restart proses/klien MCP agar katalog dibaca ulang; pastikan config menunjuk checkout yang baru dibuild. |
| Server tampak diam setelah dijalankan | `node dist/index.js` menunggu JSON-RPC lewat stdio; bukan server web. Uji dengan `npm run verify:workflow`. |
| Folder repo dipindahkan | Build dan jalankan registrar dari lokasi baru yang tetap; restart klien. |
| Konfigurasi rusak | Registrar melewati JSON yang gagal diparse. Perbaiki JSON; jangan menyalin config global ke repo atau menghapus entri lain. |
| Windows memblokir npm.ps1 | Gunakan `npm.cmd` untuk perintah yang sama; tidak perlu mengubah execution policy. |
| Label terlalu panjang atau layout ditolak | Ringkas aktivitas, gunakan node lebih besar bila sesuai, pecah diagram; jangan menghapus validasi. Ganti kertas saja tidak memperbaiki tabrakan layout. |
| Density warning | Pilih A3/orientasi yang sesuai, atau pecah model. Periksa keterbacaan pada ukuran cetak sebenarnya. |
| FK/kardinalitas ERD ditolak | Cocokkan references, tipe, nullable dan unique. Minimum satu anak memerlukan constraint_note; gunakan entity penghubung untuk many-to-many. |
| Font Figma berubah | Gunakan font yang tersedia di mesin tujuan. Bandingkan SVG/PNG dan periksa kembali wrapping sesudah impor. |
| Chrome tidak ditemukan | Instal Chrome atau set CHROME_PATH ke executable lokal, lalu jalankan `npm run verify:gallery`. Uji ini tidak memerlukan browser terbuka atau akun. |
| npm audit gagal | Baca advisory dan perbarui dependency/lockfile secara terarah; jangan menonaktifkan audit atau memakai force tanpa review. |
| CI belum muncul | File workflow harus sudah dipush; repo lokal saja tidak menjalankan GitHub Actions. Pastikan Actions diaktifkan pada repo. |
| ZIP bukan executable | Ekstrak, jalankan npm ci dan build. Paket adalah source release, tidak membawa Node atau node_modules. |

Saat melaporkan masalah, sertakan Node/npm, jenis diagram, JSON dummy minimal, perintah, dan pesan error. Hapus credential, path pribadi, config klien, serta data operasional. Lihat [README](../README.md), [catatan rilis](releases/v0.1.0.md), dan [laporan pengujian](reviews/review-report.md).

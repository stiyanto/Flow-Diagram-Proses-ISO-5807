# Panduan saat ada kendala

[English](troubleshooting.md) | [Bahasa Indonesia](troubleshooting.id.md)

| Kendala | Yang perlu dilakukan |
| :--- | :--- |
| MCP belum muncul di aplikasi | Pastikan Node 22+, jalankan `npm ci --ignore-scripts`, `npm run build`, lalu `npm run register -- --check`. Tutup dan buka kembali aplikasi MCP. |
| Tool ERD belum terlihat | Mulai ulang proses atau aplikasi MCP agar daftar alat dimuat lagi. Pastikan konfigurasi menunjuk ke folder yang baru kamu build. |
| Server terlihat diam | `node dist/index.js` memang menunggu pesan MCP JSON-RPC melalui stdio dan tidak membuka situs web. Coba `npm run verify:workflow` untuk memeriksa sambungannya. |
| Folder proyek dipindahkan | Jalankan build dan pendaftaran dari lokasi baru yang tetap, lalu mulai ulang aplikasi. |
| File pengaturan JSON rusak | Skrip pendaftaran melewati file yang tidak bisa dibaca sebagai JSON. Perbaiki isinya dan pertahankan pengaturan aplikasi lain. Jangan unggah konfigurasi global ke repo. |
| PowerShell memblokir npm.ps1 | Gunakan `npm.cmd` pada perintah yang sama. Tidak perlu mengubah execution policy. |
| Label terlalu panjang atau susunan ditolak | Ringkas tulisan pada aktivitas, besarkan node bila sesuai, atau pecah diagram. Pemeriksaan tetap diperlukan. Mengganti kertas tidak memperbaiki garis yang bertabrakan. |
| Muncul peringatan diagram terlalu padat | Coba A3 atau posisi kertas lain, atau pecah model. Periksa hasil pada ukuran cetak sebenarnya. |
| Relasi ERD ditolak | Cocokkan references, tipe data, aturan kolom kosong dan batas unique. Minimum satu anak memerlukan constraint_note. Gunakan entity penghubung untuk many-to-many. |
| Font berubah saat masuk Figma | Gunakan font yang tersedia di komputer tujuan. Bandingkan dengan SVG/PNG sumber dan periksa kembali pemenggalan baris. |
| Chrome tidak ditemukan | Pasang Chrome atau arahkan CHROME_PATH ke programnya, lalu jalankan `npm run verify:gallery`. Tes ini tidak memerlukan browser terbuka atau akun. |
| npm audit gagal | Baca laporan celahnya, lalu perbarui dependency dan lockfile yang terkait setelah ditinjau. Tetap jalankan audit dan periksa perubahan sebelum memakai force. |
| CI tidak muncul di GitHub | Pastikan file workflow sudah dipush dan Actions aktif. Folder repo di komputer saja tidak menjalankan pemeriksaan pada server GitHub. |
| ZIP tidak bisa dijalankan seperti installer | Ekstrak ZIP, pasang dependency dengan npm ci, lalu jalankan build. Paket source tidak membawa Node atau node_modules. |

Saat melaporkan masalah, sertakan versi Node/npm, jenis diagram, contoh JSON kecil dengan data dummy, perintah yang dijalankan, dan pesan error. Hapus kredensial, path pribadi, konfigurasi aplikasi dan data operasional sebelum mengirimkannya.

Lihat [README Indonesia](../README.id.md), [README Inggris](../README.md), [catatan rilis terbaru](releases/v0.1.1.md), dan [laporan tes](reviews/review-report.md). [Catatan v0.1.0](releases/v0.1.0.md) menjelaskan kandidat sebelumnya.

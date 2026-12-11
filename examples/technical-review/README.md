# Review: system flowchart teknis CRM

![System flowchart CRM](crm-proposal-system.svg)

[SVG untuk Figma](crm-proposal-system.svg) · [HTML untuk cetak](crm-proposal-system.html) · [JSON input MCP](crm-proposal-system.json) · [Preview Chrome](crm-proposal-system.png)

Satu diagram percobaan: penerbitan proposal customer dari RAB final. Alur diambil dari spesifikasi CRM; detail pemrosesan adalah rancangan contoh, belum bukti implementasi aplikasi. Biaya vendor dan margin disaring dari keluaran customer; snapshot mempertahankan referensi versi RAB.

Acuan visual: E-Sertifikat halaman 13 dan 24, serta prinsip simbol halaman 19–20. Alur utama vertikal; setiap hasil keputusan berlabel; cabang gagal kembali ke pemilihan input. Lekukan hanya untuk perpindahan kolom dan loop. Warna monokrom, target cetak A3 portrait. Simbol penyimpanan memakai `stored_data` dari katalog MCP.

Hasil dihasilkan melalui tool `generate_flowchart`, `strict_iso: true`, bukan SVG yang dirapikan manual. Pemeriksaan mencakup node, port, rute ortogonal, benturan garis, serta label terhadap semua garis. Preview PNG berasal dari Chrome; SVG tetap sumber vektor yang dapat diedit.

Perbaikan lanjutan memakai PDF ISO lokal: klausa 9.1–9.2 untuk bentuk simbol, 10.1.1 untuk jarak, 10.2.1 untuk sambungan/arah, dan 10.3.1 untuk label cabang. Annex C dipakai sebagai contoh visual informatif. Titik panah dihitung pada kontur simbol, bukan kotak pembungkus; koordinat pecahan dipertahankan. Jarak alur utama dirapatkan secara merata dan posisi label didekatkan ke awal cabang.

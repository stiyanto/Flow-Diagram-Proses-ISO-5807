# CRM — Deployment Production (rancangan)

![Deployment CRM](crm-deployment.svg)

[SVG untuk Figma](crm-deployment.svg) · [HTML untuk cetak](crm-deployment.html) · [JSON input MCP](crm-deployment.json) · [Preview Chrome](crm-deployment.png)

Rancangan logis untuk target shared hosting cPanel berdasarkan dokumen hosting/stack CRM. Belum merupakan inventaris deployment berjalan. Akun hosting adalah lokasi pengelolaan/eksekusi logis; gambar ini tidak menyimpulkan bahwa database dan aplikasi berada di satu mesin fisik tertentu. Provider, IP, topologi jaringan dan lokasi fisik SMTP belum ditetapkan.

Kotak bersarang menunjukkan penempatan, bukan urutan proses. Bingkai putus-putus menunjukkan lingkungan Production; bingkai solid bertipe `deployment node` menunjukkan tempat software berjalan. Kotak instance merujuk komponen logis di [diagram Container](README.md): `web`, `worker`, `db`, dan `files`. Browser dan layanan SMTP berada di luar lingkup Production yang dikelola.

Cron memicu instance CLI setiap menit. Instance CLI memakai kode CRM yang sama, menjalankan antrean database dan berhenti saat pekerjaan selesai atau batas 50 detik. Cron ditampilkan sebagai infrastruktur; CLI dan layanan web sebagai instance yang berbeda. Hubungan HTTPS, SQL, file I/O, CLI, dan SMTP berlabel; tidak ada relasi yang menyatakan penempatan lewat panah.

Ruang lingkup contoh ini adalah akses web, antrean email dan penyimpanan. Scheduler fitur lain, backup, rilis aplikasi dan fase mobile belum digambar. File privat diakses melalui route berizin; document root web menuju `public/`.

Tema Corporate, A3 portrait, SVG berlapis. Mengacu konsep [C4 Deployment](https://c4model.com/diagrams/deployment) dan [panduan notasi C4](https://c4model.com/diagrams/notation). Notasi **C4-inspired** dengan legenda pada gambar, terpisah dari ISO 5807. Sumber CRM: `2026-12-09-crm-isi-hosting-stack-design.md`.

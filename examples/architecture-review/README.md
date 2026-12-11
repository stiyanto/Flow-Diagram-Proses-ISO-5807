# CRM — Arsitektur Container

[Contoh Context CRM](context.md) memperlihatkan pengguna dan sistem eksternal pada lingkup sistem utuh.

Tersedia juga [contoh Deployment CRM](deployment.md) untuk melihat lingkungan, lokasi instance dan pemicu cron.

[Contoh Component CRM](component.md) membedah satu container CRM Web pada lingkup Proposal/Approval.

![Arsitektur Container CRM](crm-container.svg)

[SVG untuk Figma](crm-container.svg) · [HTML untuk cetak](crm-container.html) · [JSON input MCP](crm-container.json) · [Preview Chrome](crm-container.png)

Contoh rancangan berdasarkan spesifikasi hosting/stack CRM yang diberikan. Ini tampilan **Container dengan notasi C4-inspired**, terpisah dari flowchart ISO 5807. Diagram menunjukkan komponen dan hubungan, bukan urutan pekerjaan. Kotak memiliki label tipe; batas putus-putus menunjukkan lingkup sistem CRM.

- Tim internal dan customer mengakses aplikasi melalui HTTPS.
- Aplikasi web dan backend berada dalam satu monolit Laravel/Livewire. Service dan Policy merupakan bagian aplikasi itu.
- MySQL/MariaDB menyimpan data bisnis, jobs antrean, session, dan audit.
- File privat disimpan pada filesystem hosting dan diakses melalui route berizin.
- Pelaksana antrean memakai kode CRM yang sama, dipicu cron dan berhenti setelah pekerjaan selesai/batas waktu. Pengaturan cron dicatat pada kotak; diagram ini tidak memodelkan deployment server.
- Layanan SMTP berada di luar batas sistem CRM.

Sumber: spesifikasi CRM `2026-12-09-crm-isi-hosting-stack-design.md`. Diagram merangkum rancangan tersebut; belum merupakan hasil verifikasi aplikasi/deployment berjalan. Tidak memuat hostname, kredensial, maupun data customer/vendor asli.

Tema Corporate formal. Target cetak **A3 portrait**, dipilih setelah membandingkan kepadatan layout dengan versi landscape. Dihasilkan melalui `generate_system_architecture`; garis, label dan sambungan diperiksa, lalu preview diperiksa di Chrome. SVG tetap vektor dengan grup bernama yang bisa diedit.

Penyempurnaan routing: titik sambung otomatis dapat disejajarkan pada sisi komponen agar hubungan menjadi lurus tanpa lekukan kecil. Perubahan diterima hanya bila pemeriksaan geometri tetap lulus; jalur yang menghindari komponen atau hubungan lain dipertahankan. Label dibungkus agar tetap dekat dengan garis akhir.

# CRM — Component: Proposal dan Approval

![Component CRM](crm-component.svg)

[SVG untuk Figma](crm-component.svg) · [HTML untuk cetak](crm-component.html) · [JSON input MCP](crm-component.json) · [Preview Chrome](crm-component.png)

Diagram membedah **satu container: CRM Web** (`container_ref: web`), dengan fokus Proposal/Approval. Komponen di dalam batas putus-putus merupakan kelompok tanggung jawab di monolit Laravel, bukan microservice atau proses yang berjalan sendiri. Database dan filesystem adalah pendukung di luar container aplikasi. Diagram ini menunjukkan dependensi statis, bukan urutan eksekusi atau urutan tanda tangan.

| Komponen konseptual | Tanggung jawab |
| :--- | :--- |
| Antarmuka Proposal | Editor dan aksi proposal melalui Livewire |
| Layanan Proposal | Pengelolaan draft dari RAB final dan penandaan `needs_update` |
| Otorisasi Proposal | Pemeriksaan hak akses dan slot penandatangan |
| Persetujuan Berurutan | Urutan slot dan status persetujuan |
| Ekspor Customer | PDF/Word yang tidak memuat biaya vendor atau margin |
| Akses Data Proposal | Eloquent untuk data proposal, RAB, approval dan audit |

Panah `PHP` menunjukkan pemanggilan/dependensi dalam proses aplikasi. `HTTPS` adalah akses pengguna; `SQL` adalah akses database; `File I/O` adalah akses berkas. Keberadaan panah ke Policy tidak menjamin semua jalur implementasi sudah mengotorisasi akses; hal itu tetap perlu dibuktikan melalui kode dan pengujian aplikasi.

Nama komponen adalah rancangan konseptual, bukan nama kelas yang telah diverifikasi. Sumber: dokumen CRM `04-tahap-D-proposal.md`, `2026-12-09-crm-isi-hosting-stack-design.md`, dan aturan bisnis Proposal. Container referensinya ada pada [diagram Container](README.md); lokasi runtime ada pada [Deployment](deployment.md). Detail signed URL eksternal, notifikasi/worker, penomoran dan domain lain belum diperluas pada gambar ini.

Notasi C4-inspired mengacu [C4 Component](https://c4model.com/diagrams/component) dengan lingkup satu container. Tema Corporate formal, A3 portrait, grup SVG bernama untuk Figma. Judul, legenda, tipe/teknologi komponen dan label hubungan tercantum langsung pada gambar.

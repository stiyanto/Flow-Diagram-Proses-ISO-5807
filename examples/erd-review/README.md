# ERD — struktur komersial CRM

![ERD CRM](crm-commercial-erd.svg)

[SVG untuk Figma](crm-commercial-erd.svg) · [HTML untuk cetak](crm-commercial-erd.html) · [Spec JSON](crm-commercial-erd.json) · [PNG](crm-commercial-erd.png)

Contoh model terpilih: `customers` → `projects`, `projects` → `rabs` dan `proposals`, serta `rabs` → `proposals`. Setiap anak mempunyai satu parent pada setiap FK wajib; setiap parent dapat mempunyai 0..banyak anak. Kolom PK yang dipakai beberapa relasi mendapat titik sambungan terpisah agar simbol tidak saling menumpuk.

Relasi dipetakan dari rancangan schema CRM. Tipe data, panjang VARCHAR dan pilihan field merupakan penyederhanaan ilustratif dalam contoh, bukan hasil introspeksi database aktif. Tidak ada record pelanggan, credential, atau host produksi. `rab_version` adalah nilai snapshot, bukan FK tambahan. Dua FK pada proposal tidak membuktikan kesamaan project RAB dengan project proposal; aturan konsistensi lintas FK itu di luar gambar.

Notasi Crow’s Foot: bar ganda = 1; lingkaran + bar = 0..1; lingkaran + kaki bercabang = 0..banyak; bar + kaki bercabang = 1..banyak. PK = primary key, FK = foreign key, UK = unique. NULL/NOT NULL dicetak pada kolom. Garis menghubungkan kolom yang direferensikan, bukan alur proses; tidak memakai panah proses.

Generator memeriksa target PK/UK, kecocokan tipe, references, nullable dan kardinalitas. FK nullable berarti parent 0..1. FK unique berarti maksimum satu anak. Minimum satu anak memerlukan `constraint_note` eksplisit dan ditampilkan pada gambar, karena tidak dijamin oleh FK biasa.

Saat ini mendukung kunci satu kolom; gunakan entity penghubung untuk many-to-many. Composite key dan relasi approval polimorfik tidak dimodelkan. Aturan bisnis yang belum diketahui harus dikonfirmasi, bukan ditebak.

Tema A corporate; A3 landscape. Untuk regenerasi: `npm run build` lalu `npm run gallery` dari root repo.

# Flow Diagram Proses — ISO 5807

MCP server lokal untuk membuat diagram proses, arsitektur, interaksi, dan data. Hasilnya berupa **SVG vektor yang dapat diedit di Figma** dan **HTML untuk cetak/PDF**. Layout disusun otomatis dengan garis ortogonal dan pemeriksaan geometri.

![Delapan contoh diagram](docs/gallery/overview.png)

**[Buka galeri interaktif](docs/gallery/index.html)** · [Panduan galeri](docs/gallery/README.md) · [Hasil review dan pengujian](docs/reviews/review-report.md)

Untuk memakai filter galeri, unduh/clone repo lalu buka `docs/gallery/index.html` di browser. GitHub menampilkan sumber HTML; pratinjau gambar dan SVG tetap dapat dibuka langsung di repo.

## Diagram yang tersedia

Ada **5 keluarga diagram dengan 8 tampilan utama**. Empat di antaranya merupakan tampilan arsitektur.

| Tampilan | Kegunaan | Contoh SVG |
| :--- | :--- | :--- |
| 1. System flowchart teknis | Input/output, proses, keputusan, penyimpanan, dan jalur kegagalan sistem | [Proposal CRM](examples/technical-review/crm-proposal-system.svg) |
| 2. Swimlane nonteknis | Aktivitas bisnis, pemilik tugas, serah-terima, persetujuan, dan revisi | [Persetujuan CRM](examples/business-review/crm-proposal-swimlane.svg) |
| 3. Architecture: Context | Sistem utama, pengguna, dan sistem eksternal yang berinteraksi | [Context CRM](examples/architecture-review/crm-context.svg) |
| 4. Architecture: Container | Aplikasi, layanan, penyimpanan, dan hubungan dalam satu sistem | [Container CRM](examples/architecture-review/crm-container.svg) |
| 5. Architecture: Component | Tanggung jawab dan dependensi bagian di dalam satu container aplikasi | [Component CRM](examples/architecture-review/crm-component.svg) |
| 6. Architecture: Deployment | Lingkungan, deployment node bertingkat, dan lokasi instance software | [Deployment CRM](examples/architecture-review/crm-deployment.svg) |
| 7. Sequence | Urutan panggilan, balasan eksplisit, dan pesan asinkron pada satu skenario | [Sequence CRM](examples/sequence-review/crm-proposal-sequence.svg) |
| 8. ERD | Entity/tabel, kolom, PK/FK/UK, nullability, serta kardinalitas Crow’s Foot | [ERD CRM](examples/erd-review/crm-commercial-erd.svg) |

Flowchart mengacu pada **ISO 5807:1985**. Arsitektur menggunakan **C4-inspired**, Sequence menggunakan **UML-inspired**, dan ERD menggunakan **Crow’s Foot**. Metadata kendali dokumen ISO 9001 bersifat opsional. Proyek ini bukan alat sertifikasi ISO.

Enam template awal juga tersedia melalui `get_flowchart_template`: `iso9001_sop_swimlane`, `program_flowchart`, `system_flowchart`, `data_flowchart`, `program_network`, dan `system_resources`. Ini template tambahan dalam generator flowchart, bukan enam keluarga baru. `data_flowchart` di sini bukan editor DFD formal.

## Cara kerja

1. Saat permintaan baru, AI memanggil `get_flowchart_brief` dan menanyakan pilihan yang belum diberikan: jenis diagram, tampilan arsitektur bila relevan, ukuran/orientasi kertas, serta warna.
2. AI membaca sumber atau mewawancarai pengguna tentang batas diagram, peran/komponen/tabel, hubungan, keputusan, dan aturan bisnis. Preferensi dipakai kembali untuk revisi.
3. Spec JSON diperiksa terhadap schema dan aturan jenis diagram. Generator menyusun posisi, merutekan garis, menempatkan label, dan memeriksa geometri.
4. SVG dan HTML disimpan ke direktori pilihan. Buka SVG di Figma atau editor vektor lain; buka HTML di browser untuk tombol **Download SVG** dan **Print / PDF**.

Contoh permintaan:

> Buat swimlane persetujuan pembelian. Tanyakan informasi proses yang masih kurang. Gunakan A3 portrait, profil A corporate, dan simpan SVG serta HTML di folder output proyek.

> Buat ERD dari schema database ini. Tampilkan PK, FK, UK, nullability dan kardinalitas. Gunakan A3 landscape dan profil B. Jangan mengasumsikan minimum anak wajib tanpa aturan bisnis.

## Warna

![Empat profil warna dengan simbol nyata](docs/gallery/colors.svg)

| Profil wawancara | Gaya | Pemakaian |
| :--- | :--- | :--- |
| A | Corporate formal: putih, slate, aksen navy | Rekomendasi dokumen kantor; tema default `corporate` |
| B | Hitam-putih | SOP dan cetak monokrom; tema `iso-monochrome` |
| C | Sage: hijau tenang, teks gelap | Aksen terbatas; `corporate` dengan `custom_theme` |
| D | Colorful | Kebutuhan pribadi, dipilih secara eksplisit; tema `colorful` |

Warna brand dapat diberikan lewat `custom_theme`: `accent`, `stroke`, `text`, `background` berupa warna hex, dan `font_family`. Profil A–D dipetakan oleh tool wawancara ke opsi generator; parameter generator `theme` menerima `corporate`, `iso-monochrome`, atau `colorful`.

## Ukuran dan orientasi kertas

![Perbandingan ukuran kertas](docs/gallery/paper-sizes.svg)

| Kertas | Portrait | Landscape | Saran |
| :--- | :--- | :--- | :--- |
| A4 | 210 × 297 mm | 297 × 210 mm | Diagram singkat |
| A3 | 297 × 420 mm | 420 × 297 mm | Proses rinci atau banyak peran |
| F4 | 215 × 330 mm | 330 × 215 mm | Kebutuhan formulir kantor; cocokkan dengan printer |

Pilih `A4-portrait`, `A4-landscape`, `A3-portrait`, `A3-landscape`, `F4-portrait`, `F4-landscape`, atau `auto`. F4 memakai definisi ukuran proyek ini. Mode otomatis memilih orientasi berdasarkan dimensi diagram, lalu A4/A3 berdasarkan skala. Margin cetak 8 mm; HTML menyesuaikan diagram pada satu lembar. Jika ada `density_warning`, gunakan lembar lebih besar atau pecah diagram. Portrait biasanya cocok untuk proses memanjang; landscape cocok untuk banyak kolom, lifeline, atau tabel. Default ERD adalah A3 landscape.

## Instalasi

Memerlukan **Node.js 24+**, npm, dan aplikasi MCP dengan transport stdio. Pengujian instalasi dan registrasi otomatis dilakukan di Windows.

```powershell
git clone https://github.com/stiyanto/Flow-Diagram-Proses-ISO-5807.git
cd Flow-Diagram-Proses-ISO-5807
npm ci --ignore-scripts
npm run build
npm test
```

Pasang ke konfigurasi global Windows:

```powershell
npm run register
npm run register -- --check
```

Registrar mendukung Gemini CLI, Antigravity, Claude Code, dan Claude Desktop. Entri lain dipertahankan; konfigurasi lama dibackup, dan backup pertama tidak ditimpa pada registrasi berikutnya. `--check` hanya memeriksa status/path tanpa mengubah konfigurasi atau menampilkan secret.

Konfigurasi menunjuk ke checkout lokal. Pertahankan lokasi folder, jalankan `npm run build` setelah memperbarui kode, lalu restart aplikasi MCP agar tool baru terbaca. Registrasi config yang cocok belum membuktikan bahwa setiap UI aplikasi sudah memuat ulang server.

Untuk klien stdio lain, tambahkan entri manual sesuai format aplikasinya. Contoh umum, ganti kedua path absolut:

```json
{
  "mcpServers": {
    "iso-flowchart": {
      "command": "C:\\Program Files\\nodejs\\node.exe",
      "args": ["C:\\path\\to\\Flow-Diagram-Proses-ISO-5807\\dist\\index.js"]
    }
  }
}
```

`node dist/index.js` menjalankan server stdio dan menunggu JSON-RPC; tidak membuka halaman web.

## Tool MCP

| Tool | Fungsi |
| :--- | :--- |
| `get_flowchart_brief` | Wawancara dan pemetaan jenis, kertas/orientasi, warna A–D/custom |
| `list_iso_symbols` | Katalog simbol dan kompatibilitas menurut jenis flowchart |
| `get_flowchart_template` | Enam template flowchart awal |
| `validate_flowchart` | Validasi struktur dan panduan ISO untuk flowchart |
| `generate_flowchart` | Membuat flowchart teknis atau swimlane |
| `generate_system_architecture` | Membuat Context, Container, Component, atau Deployment |
| `generate_sequence_diagram` | Membuat interaksi Sequence dasar |
| `generate_erd` | Membuat ERD Crow’s Foot dengan validasi kunci dan kardinalitas |

Generator menerima `{ "spec": { ... }, "options": { ... } }`. Gunakan JSON di [galeri](docs/gallery/README.md) sebagai contoh spec masing-masing. Opsi bersama:

```json
{
  "theme": "corporate",
  "page_size": "A3-landscape",
  "output_format": "both",
  "output_dir": "C:/diagram-output",
  "filename": "crm-review",
  "return_inline": false
}
```

`output_format`: `both`, `svg`, atau `html`. Tanpa `output_dir`, output disimpan di working directory server. `return_inline: true` menambahkan SVG/HTML ke respons tool. `strict_iso` dan `show_iso_codes` khusus generator flowchart. Respons generator memuat path output, ukuran kertas, dan hasil pemeriksaan geometri.

## Batas model dan keamanan

- `repetitive: true` dan `overlay_labels` berisi label belum didukung. Generator menolaknya dengan pesan jelas; gunakan node dokumen terpisah agar salinan dan maknanya tetap terlihat.
- ERD mendukung satu PK per entity dan FK/UK satu kolom. Many-to-many memakai entity penghubung. Composite key dan FK polimorfik belum didukung. Minimum anak 1 memerlukan `constraint_note` yang tampil pada gambar; FK saja tidak menegakkannya. Lihat [contoh ERD](examples/erd-review/README.md).
- Sequence adalah subset dasar: panggilan, balasan berpasangan, dan pesan asinkron; belum mendukung self-call, activation bar, atau combined fragment `alt/loop/par`.
- Arsitektur memisahkan empat lingkup tampilan. Diagram contoh memuat pilihan rancangan konseptual, bukan bukti topology produksi.
- Batas utama: flowchart 200 node/600 edge, arsitektur 100 node/300 relasi, ERD 20 entity/30 kolom per entity/60 relasi. Model yang terlalu padat dapat ditolak bila routing tidak lolos pemeriksaan. Pemeriksaan otomatis tetap perlu dilengkapi review visual dan makna bisnis.
- Server berjalan lokal melalui stdio, tanpa layanan HTTP atau kredensial cloud. Output ditulis ke direktori yang dipilih pemanggil; gunakan direktori kerja tepercaya. Nama file dinormalisasi dan target file symlink ditolak. Penulisan dapat mengganti file biasa dengan nama sama. Semua target diperiksa sebelum menulis, konten dipersiapkan di file sementara, dan perubahan yang sudah diterapkan dipulihkan jika ekspor pasangan gagal. Ini bukan transaksi tahan crash atau sandbox terhadap perubahan file serentak oleh proses lain. Jika pemulihan gagal karena error filesystem, lokasi backup ditampilkan.
- Teks di-escape, karakter XML tidak sah ditolak, dan HTML ekspor memakai CSP dengan nonce. SVG memakai grup bernama dan tidak memakai `foreignObject`, `marker`, atau `filter`.

## Pengujian dan regenerasi contoh

```powershell
npm run build
npm test
npm audit
npm run gallery
npm run verify:gallery
npm run verify:artifacts
npm run verify:install
```

`gallery` membuat ulang delapan SVG/HTML, galeri, warna, dan ukuran kertas melalui MCP. `verify:gallery` memerlukan Google Chrome (atau variabel `CHROME_PATH`); menguji galeri, kontrol ekspor, mobile, membuat PNG, serta PDF uji cetak lokal. `verify:artifacts` memeriksa JSON, tautan Markdown lokal, pola token/private key, dan path profil Windows pada source/dokumentasi. `verify:install` memerlukan internet untuk npm: membuat instalasi sementara terisolasi, build, audit, handshake stdio, generasi ERD, dan pengujian registrasi/backup tanpa mengubah konfigurasi global pengguna.

Bukti hasil tersedia di [laporan review](docs/reviews/review-report.md), [instalasi](docs/reviews/install-verification.json), [generasi galeri](docs/reviews/gallery-generation.json), dan [browser](docs/reviews/gallery-verification.json). Contoh tambahan pengadaan: [ringkasan](examples/purchase-approval.svg), [permintaan](examples/01-request-authorization.svg), [sourcing](examples/02-sourcing-purchase-order.svg), dan [pembayaran](examples/03-receiving-invoice-payment.svg).

## Uji penggunaan, CI, dan rilis

[Contoh pemakaian dari awal sampai revisi](examples/usage-review/README.md) mencatat intake, preferensi yang dipertahankan, penolakan revisi salah tanpa menulis file, serta hasil cetak. Jalankan `npm run verify:workflow` kemudian `npm run verify:gallery`.

[GitHub Actions](docs/ci.md) menyiapkan build, tes, audit, contoh, browser, instalasi bersih dan artefak pada Windows/Node 24. Workflow mulai berjalan setelah dipush. [Troubleshooting](docs/troubleshooting.md) menjelaskan kendala instalasi, Figma, label dan layout.

[Hasil persiapan rilis dan penerimaan](docs/reviews/release-readiness.md) mencatat bukti pengujian. Impor Figma telah dikonfirmasi lulus oleh pengguna; lihat [penerimaan manual](docs/reviews/manual-acceptance.json). Versi terbaru **v0.1.1** tersedia melalui [GitHub Release](https://github.com/stiyanto/Flow-Diagram-Proses-ISO-5807/releases/tag/v0.1.1): [CHANGELOG](CHANGELOG.md), [catatan rilis](docs/releases/v0.1.1.md), dan [review final](docs/reviews/final-package-review.md). `npm run release:prepare` membuat source ZIP di folder `release/` dengan checksum serta manifest internal; Windows PowerShell diperlukan. ZIP memerlukan npm install/build di mesin tujuan. Jalankan `npm run verify:release` untuk memeriksa checksum dan menguji instalasi serta suite tes dari isi ZIP tersebut. Perintah ini tidak menerbitkan rilis.

## Lisensi dan kontribusi

Kode proyek berlisensi [Apache License 2.0](LICENSE). File referensi ISO dan paket skill pribadi tidak didistribusikan bersama source publik; lisensi proyek tidak mencakup materi pihak ketiga tersebut. Panduan AI lokal dan file `.env` juga diabaikan oleh Git.

Untuk kontribusi, sertakan contoh input yang dapat direproduksi, perubahan terfokus, dan hasil `npm run build` serta `npm test`. Jangan memasukkan data operasional, konfigurasi global, atau secret.

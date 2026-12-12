# office-diagram

[English](README.md) | [Bahasa Indonesia](README.id.md)

<p align="center"><img src="docs/gallery/iso-5807-logo.jpeg" alt="Diagram alur ISO 5807" width="320"></p>

Buat flowchart, diagram arsitektur sistem, diagram urutan komunikasi, dan ERD melalui asisten AI. Program ini menyusun bentuk dan garis, memeriksa sambungannya, lalu menyimpan hasil sebagai SVG yang bisa diedit di Figma atau HTML yang bisa dicetak.

Flowchart memakai simbol ISO 5807. Diagram arsitektur memakai model C4, diagram urutan memakai notasi dasar UML, dan ERD memakai notasi Crow's Foot.

MCP adalah penghubung agar aplikasi AI bisa memakai alat di komputermu. Proyek ini menyediakan alat pembuat diagram. Kamu memakainya melalui Claude Desktop, Claude Code, Gemini CLI, Antigravity, atau aplikasi lain yang mendukung MCP.

![Delapan contoh diagram](docs/gallery/overview.png)

[Lihat contoh](docs/gallery/README.id.md) | [Galeri interaktif](docs/gallery/index.html) | [Hasil pengujian](docs/reviews/review-report.md)

Contoh CRM memakai rancangan yang masih dikembangkan dan sudah diizinkan pemiliknya untuk dijadikan contoh. Contoh itu tidak berisi catatan pelanggan asli. Susunan sistem pada gambar belum diverifikasi pada aplikasi produksi. Untuk diagram baru, sebutkan bahasa yang kamu inginkan kepada asisten AI.

## Pasang di Windows

Siapkan Node.js 22 atau lebih baru, npm, dan aplikasi AI yang mendukung MCP melalui stdio. Stdio adalah cara aplikasi berkomunikasi langsung dengan proses program. Instalasi dan pendaftaran otomatis sudah diuji di Windows.

Paket yang diunduh berisi source code. Kamu perlu memasang komponen yang dibutuhkan dan menjalankan build agar program siap dipakai. Buka terminal di folder tempat kamu menyimpan proyek, lalu jalankan:

```powershell
git clone https://github.com/stiyanto/office-diagram.git
cd office-diagram
npm ci --ignore-scripts
npm run build
npm test
```

Daftarkan server MCP ke aplikasi yang didukung:

```powershell
npm run register
npm run register -- --check
```

Skrip pendaftaran ini mendukung Gemini CLI, Antigravity, Claude Code, dan Claude Desktop. Pengaturan MCP lain tetap disimpan. Skrip membuat backup konfigurasi lama dan mempertahankan backup pertama saat pendaftaran diulang. Perintah `--check` hanya memeriksa apakah konfigurasi menunjuk ke folder ini; perintah itu tidak mengubah pengaturan atau menampilkan kredensial.

Setelah selesai, tutup dan buka lagi aplikasi MCP. Simpan folder proyek di lokasi tetap karena konfigurasi menunjuk langsung ke `dist/index.js`. Kalau folder dipindah, jalankan build dan pendaftaran dari lokasi baru. Setelah kode diperbarui, jalankan build lalu mulai ulang aplikasinya. Status konfigurasi yang cocok belum membuktikan bahwa aplikasi sudah memuat ulang alat MCP.

Jika PowerShell memblokir `npm.ps1`, ganti `npm` dengan `npm.cmd` pada perintah yang sama. Lihat [panduan saat ada kendala](docs/troubleshooting.id.md) jika alatnya belum muncul.

## Buat diagram pertama

Setelah MCP tersambung, tulis permintaan seperti ini kepada asisten AI:

> Buat swimlane persetujuan pembelian. Tanyakan informasi proses yang masih kurang. Gunakan A3 portrait, profil A corporate, dan simpan SVG serta HTML di folder output proyek.

Untuk diagram database:

> Buat ERD dari schema database ini. Tampilkan kunci utama, kunci penghubung, kolom unik, serta kolom yang boleh kosong. Gunakan A3 landscape dan profil B. Tanyakan aturan bisnis sebelum menganggap setiap data induk wajib punya data anak.

Asisten menanyakan pilihan yang belum kamu berikan: jenis diagram, tampilan arsitektur bila diperlukan, ukuran dan posisi kertas, serta warna. Setelah itu, asisten mengumpulkan langkah proses, pembagian tugas, keputusan dan jalur revisi, atau susunan sistem/tabel beserta hubungannya. Pilihan yang sama dipakai kembali saat kamu meminta revisi.

Program menerima uraian diagram dalam format JSON, memeriksanya, lalu menata bentuk, garis bersudut siku dan labelnya. Buka SVG di Figma atau aplikasi penyunting gambar vektor lain. Buka HTML di browser untuk memakai tombol **Download SVG** dan **Print / PDF**. Sebutkan folder penyimpanan yang kamu inginkan.

## Pilih jenis diagram

Ada lima kelompok diagram dengan delapan tampilan utama. Empat tampilan termasuk dalam kelompok arsitektur.

| Diagram | Yang dijelaskan | Contoh SVG |
| :--- | :--- | :--- |
| Flowchart sistem teknis | Cara sistem mengolah masukan, keputusan, penyimpanan, keluaran dan kegagalan | [Proposal CRM](examples/technical-review/crm-proposal-system.svg) |
| Swimlane bisnis | Siapa mengerjakan setiap tugas dan kapan pekerjaan berpindah pihak | [Persetujuan CRM](examples/business-review/crm-proposal-swimlane.svg) |
| Arsitektur: Context | Siapa yang memakai sistem dan sistem luar apa yang terhubung | [Context](examples/architecture-review/crm-context.svg) |
| Arsitektur: Container | Aplikasi, layanan dan penyimpanan yang menyusun satu sistem | [Container](examples/architecture-review/crm-container.svg) |
| Arsitektur: Component | Bagian di dalam satu aplikasi, tugasnya dan ketergantungannya | [Component](examples/architecture-review/crm-component.svg) |
| Arsitektur: Deployment | Tempat aplikasi dijalankan dan penempatannya pada lingkungan tertentu | [Deployment](examples/architecture-review/crm-deployment.svg) |
| Sequence | Urutan panggilan, balasan yang ditulis jelas dan pesan tanpa menunggu balasan | [Sequence](examples/sequence-review/crm-proposal-sequence.svg) |
| ERD | Tabel, kolom, kunci dan jumlah data yang boleh saling berhubungan | [ERD](examples/erd-review/crm-commercial-erd.svg) |

Di diagram arsitektur, container berarti aplikasi atau tempat penyimpanan data, misalnya aplikasi web atau database.

Simbol flowchart mengacu pada ISO 5807:1985. Arsitektur memakai notasi yang terinspirasi C4, Sequence memakai sebagian notasi UML, dan ERD memakai Crow's Foot. Pada flowchart, kamu bisa menambahkan informasi kendali dokumen ISO 9001, seperti ID dokumen dan revisi. Proyek ini tidak memberikan sertifikasi ISO.

Ada enam template awal melalui `get_flowchart_template`: `iso9001_sop_swimlane`, `program_flowchart`, `system_flowchart`, `data_flowchart`, `program_network`, dan `system_resources`. Semuanya merupakan template dalam generator flowchart. `data_flowchart` di sini bukan penyunting DFD formal.

## Pilih warna

![Empat pilihan warna](docs/gallery/colors.svg)

| Profil | Tampilan | Saran penggunaan |
| :--- | :--- | :--- |
| A | Latar putih, garis abu-abu kebiruan dan aksen biru tua | Dokumen kantor; tema bawaan `corporate` |
| B | Hitam-putih | SOP dan cetak monokrom; tema `iso-monochrome` |
| C | Hijau sage yang tenang dengan teks gelap | Dokumen dengan sedikit aksen warna; `corporate` dengan `custom_theme` |
| D | Warna berbeda untuk tiap jenis simbol | Pekerjaan pribadi jika kamu memilihnya; tema `colorful` |

Untuk warna perusahaan, gunakan `custom_theme`. Isi `accent`, `stroke`, `text`, dan `background` dengan kode warna hex; `font_family` menentukan font. Alat wawancara mengubah pilihan A-D menjadi pengaturan generator. Parameter `theme` pada generator menerima `corporate`, `iso-monochrome`, atau `colorful`.

## Pilih ukuran dan posisi kertas

![Ukuran dan posisi kertas](docs/gallery/paper-sizes.svg)

Portrait berarti kertas tegak. Landscape berarti kertas mendatar. Mulai dari A4 untuk alur singkat dan A3 untuk diagram rinci atau banyak pihak.

| Kertas | Portrait | Landscape | Saran penggunaan |
| :--- | :--- | :--- | :--- |
| A4 | 210 × 297 mm | 297 × 210 mm | Alur singkat |
| A3 | 297 × 420 mm | 420 × 297 mm | Lebih banyak detail, peran atau kolom |
| F4 | 215 × 330 mm | 330 × 215 mm | Formulir kantor; cocokkan dengan ukuran yang didukung printer |

Pilih `A4-portrait`, `A4-landscape`, `A3-portrait`, `A3-landscape`, `F4-portrait`, `F4-landscape`, atau `auto`. F4 memakai ukuran yang tercantum di sini. Pilihan otomatis menentukan posisi berdasarkan dimensi diagram, lalu memilih A4 atau A3 berdasarkan skala. Pilihan bawaan ERD adalah A3 landscape.

Ukuran dan posisi kertas memengaruhi lembar HTML cetak beserta skalanya; SVG mempertahankan dimensi dan posisi kanvas hasil tata letak.

Margin cetak 8 mm. HTML menyesuaikan diagram agar masuk satu lembar. Jika muncul `density_warning`, diagram mungkin terlalu padat untuk ukuran tersebut. Pilih kertas lebih besar atau pecah diagram. Alur yang memanjang biasanya cocok portrait; banyak kolom, peserta komunikasi atau tabel biasanya cocok landscape. Mengganti ukuran kertas tidak memperbaiki garis yang bertabrakan.

## Lihat contoh hasil

Buka `docs/gallery/index.html` dari komputer untuk memakai filter galeri dan tombol posisi kertas. GitHub menampilkan kode HTML, sehingga galeri interaktif perlu dibuka secara lokal. Kamu tetap bisa melihat [panduan galeri](docs/gallery/README.id.md), PNG dan SVG langsung di GitHub. [Panduan galeri bahasa Inggris](docs/gallery/README.md) juga tersedia.

[Contoh penggunaan kantor](examples/usage-review/README.id.md) mengikuti proses dari pertanyaan awal sampai pemeriksaan, revisi yang ditolak, revisi yang benar, dan pencetakan. [Versi Inggris](examples/usage-review/README.md) tersedia. Contoh pengadaan lain mencakup [ringkasan](examples/purchase-approval.svg), [permintaan](examples/01-request-authorization.svg), [sourcing](examples/02-sourcing-purchase-order.svg), dan [pembayaran](examples/03-receiving-invoice-payment.svg).

## Sambungkan aplikasi MCP lain

Untuk aplikasi lain yang mendukung stdio, tambahkan pengaturan sesuai format aplikasi tersebut. Contoh `mcpServers` ini memakai alamat folder pengganti. Ubah kedua path menjadi lokasi absolut di komputermu:

```json
{
  "mcpServers": {
    "office-diagram": {
      "command": "C:\\Program Files\\nodejs\\node.exe",
      "args": ["C:\\path\\to\\office-diagram\\dist\\index.js"]
    }
  }
}
```

Perintah `node dist/index.js` menjalankan server yang menunggu pesan MCP JSON-RPC melalui stdio. Perintah itu tidak membuka situs web.

## Daftar alat dan pengaturan hasil

| Tool | Kegunaan |
| :--- | :--- |
| `get_flowchart_brief` | Menanyakan jenis diagram, kertas dan warna yang belum dipilih |
| `list_iso_symbols` | Menampilkan simbol dan jenis flowchart yang boleh memakainya |
| `get_flowchart_template` | Mengambil salah satu dari enam template awal |
| `validate_flowchart` | Memeriksa susunan flowchart dan panduan ISO |
| `generate_flowchart` | Membuat flowchart teknis atau swimlane bisnis |
| `generate_system_architecture` | Membuat tampilan Context, Container, Component atau Deployment |
| `generate_sequence_diagram` | Membuat diagram Sequence dasar |
| `generate_erd` | Membuat ERD Crow's Foot serta memeriksa kunci dan relasinya |

Generator menerima `{ "spec": { ... }, "options": { ... } }`. Bagian `spec` berisi uraian diagram. Gunakan file JSON pada [galeri](docs/gallery/README.md) sebagai titik awal. Contoh pengaturan hasil:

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

`output_format` menerima `both`, `svg`, atau `html`. Tanpa `output_dir`, file disimpan di folder kerja server. Jika `return_inline: true`, isi SVG/HTML juga dikirim pada jawaban tool. `strict_iso` dan `show_iso_codes` berlaku untuk generator flowchart. Jawaban generator memuat lokasi file, ukuran kertas dan hasil pemeriksaan geometri.

## Batas fitur dan penyimpanan file

- Simbol salinan bertumpuk melalui `repetitive: true` atau `overlay_labels` yang berisi label belum didukung. Generator menolaknya dengan penjelasan. Gunakan node dokumen terpisah dengan nama masing-masing.
- ERD mendukung satu kunci utama per entity dan kunci utama/penghubung/unik satu kolom. Relasi many-to-many memakai entity penghubung. Kunci gabungan dan polimorfik belum didukung. Minimum satu anak memerlukan `constraint_note` yang tampil pada gambar; FK saja tidak menjamin aturan itu. Lihat [contoh ERD](examples/erd-review/README.md).
- Sequence mendukung panggilan, balasan berpasangan dan pesan tanpa menunggu balasan. Panggilan ke diri sendiri, activation bar, serta gabungan kondisi/perulangan seperti `alt/loop/par` belum didukung.
- Empat tampilan arsitektur memakai lingkup yang berbeda. Gambar contoh menunjukkan pilihan rancangan, belum membuktikan susunan sistem produksi.
- Batas utama: flowchart 200 node/600 edge, arsitektur 100 node/300 relasi, ERD 20 entity/30 kolom per entity/60 relasi. Model terlalu padat dapat ditolak jika rute tidak lolos pemeriksaan. Periksa gambar dan makna bisnisnya sebelum dijadikan prosedur resmi.

Server memproses diagram secara lokal melalui stdio. Server tidak menyediakan layanan HTTP dan tidak memerlukan kredensial cloud. File ditulis ke folder yang dipilih pemanggil. Nama file dirapikan, dan target symbolic link ditolak. File biasa dengan nama sama dapat diganti. Semua tujuan diperiksa sebelum menulis; isi baru disiapkan di file sementara dan perubahan dipulihkan jika ekspor pasangan gagal. Mekanisme ini tidak menjamin pemulihan saat proses crash atau saat proses lain mengubah file bersamaan. Jika pemulihan gagal, error menunjukkan lokasi backup yang dipertahankan. Gunakan folder kerja yang kamu percayai.

Teks di-escape agar diperlakukan sebagai teks, dan karakter XML yang tidak sah ditolak. HTML hasil ekspor memakai Content Security Policy (CSP) dengan nonce, yaitu nilai yang mengizinkan skrip miliknya berjalan. SVG memakai grup bernama dan tidak memakai `foreignObject`, `marker`, atau `filter`.

## Periksa proyek dan siapkan paket source

```powershell
npm run build
npm test
npm audit
npm run gallery
npm run verify:gallery
npm run verify:artifacts
npm run verify:install
```

`gallery` membuat ulang delapan SVG/HTML, galeri, serta gambar warna dan kertas melalui MCP. `verify:gallery` memerlukan Google Chrome, atau variabel `CHROME_PATH` yang menunjuk ke program Chrome. Perintah itu memeriksa gambar, tombol ekspor, tampilan mobile dan cetak, lalu membuat PNG serta uji PDF cetak lokal.

`verify:artifacts` memeriksa JSON, tautan Markdown lokal, pola secret tertentu dan path profil pengguna Windows pada source/dokumentasi. `verify:install` memerlukan akses ke registry npm. Perintah itu membuat instalasi sementara terpisah, menjalankan build, tes dan audit, menghubungkan MCP melalui stdio, membuat ERD, serta menguji backup/preservasi konfigurasi tanpa mengubah konfigurasi globalmu.

Jalankan `npm run verify:workflow` sebelum `npm run verify:gallery` untuk menguji skenario kantor. [GitHub Actions](docs/ci.md) menjalankan pemeriksaan pada Windows dan Ubuntu dengan Node 22 dan 24; pemeriksaan browser dan rilis hanya di Windows. Bukti ada pada [laporan tes](docs/reviews/review-report.md), [instalasi](docs/reviews/install-verification.json), [generasi galeri](docs/reviews/gallery-generation.json), dan [browser](docs/reviews/gallery-verification.json).

Pemilik repo mengonfirmasi impor SVG ke Figma berjalan mulus dalam [laporan penerimaan manual](docs/reviews/manual-acceptance.json). [Persiapan rilis](docs/reviews/release-readiness.md) dan [review final](docs/reviews/final-package-review.md) menjelaskan pemeriksaan beserta cakupannya.

Rilis terbaru tersedia pada [GitHub Releases](https://github.com/stiyanto/office-diagram/releases/latest). Baca [changelog](CHANGELOG.md) dan catatan rilis di sana. Untuk membuat ZIP source lokal beserta checksum dan daftar file di dalamnya, jalankan `npm run release:prepare` pada Windows PowerShell. Mesin penerima tetap perlu memasang dependency dan melakukan build. Jalankan `npm run verify:release` untuk memeriksa checksum serta menguji instalasi/tes dari isi ZIP. Perintah-perintah tersebut tidak menerbitkan rilis.

## Lisensi dan cara berkontribusi

Kode proyek memakai [Apache License 2.0](LICENSE). Hak cipta dan atribusi dicatat di [NOTICE](NOTICE). PDF referensi ISO dan paket skill pribadi tidak disertakan dalam source publik serta tidak tercakup lisensi proyek. Panduan AI lokal dan file `.env` juga diabaikan Git.

Baca [CONTRIBUTING.md](CONTRIBUTING.md) untuk persiapan lokal dan pemeriksaan, serta [SECURITY.md](SECURITY.md) untuk melaporkan kerentanan secara privat.

Untuk mengusulkan perubahan, buat fork, yaitu salinan repo di akunmu sendiri. Kerjakan perubahan pada branch, lalu ajukan pull request. Sertakan contoh kecil yang menunjukkan masalah, perubahan yang terfokus, serta hasil `npm run build` dan `npm test`. Pengelola memeriksa perubahan, dan CI yang diwajibkan harus lulus sebelum perubahan digabungkan. Jangan memasukkan data pelanggan, dokumen internal kantor, kredensial atau konfigurasi MCP global ke kode, contoh, issue, maupun pull request.

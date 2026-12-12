# Changelog

## 0.2.4

- Logo ISO 5807 ditambahkan ke README dan ikut dalam source ZIP.
- `release:prepare` menerima gambar JPEG (`.jpeg`/`.jpg`) dalam paket source.

## 0.2.3

- Registrasi MCP juga menulis ke `$CLAUDE_CONFIG_DIR/.claude.json`, sehingga `office-diagram` muncul di sesi Claude Code yang memakai config directory kustom.

## 0.2.2

- `npm test` membangun `dist/` lebih dulu sehingga tes berjalan di checkout bersih.
- Verifikator geometri memakai ambang clearance 8 px yang sama dengan router; ditambah tes regresi untuk celah 7,6 px.
- Catatan rilis 0.2.1 diperjelas: tidak ada perubahan skema; routing dapat bergeser pada diagram padat.
- Metadata publikasi npm dihapus; paket ditandai `private` dan distribusi tetap melalui source ZIP.

## 0.2.1

- `--version` mencetak versi paket lalu keluar; versi server dibaca dari `package.json` agar tidak ada dua sumber.
- `@types/node` dipin ke `^22` sesuai runtime minimum; Dependabot mengabaikan update major.
- Routing menjaga jarak minimal 8 px antara segmen edge dan tepi kotak non-port; verifikator geometri memeriksa jarak ini.
- README menjelaskan bahwa ukuran kertas memengaruhi HTML cetak, bukan kanvas SVG.
- Tautan rilis di README memakai `/releases/latest` agar tidak basi.

## 0.2.0

- Proyek dan paket berganti nama menjadi `office-diagram`; registrasi MCP menghapus entri lama `iso-flowchart` yang menunjuk checkout ini dan mempertahankan entri program lain.
- README menyatakan posisi notasi: flowchart ISO 5807, arsitektur C4, sequence UML dasar, ERD Crow's Foot.
- CI menguji Windows dan Ubuntu pada Node 22 dan 24; langkah browser dan rilis tetap Windows.
- Node 22 didukung; `engines` diturunkan ke `>=22` setelah matrix CI hijau.
- Metadata npm disiapkan (`bin`, `files`, `repository`, `prepublishOnly`); paket belum diterbitkan ke npm.
- Panduan kontribusi, kebijakan keamanan, template issue/PR, dan NOTICE ditambahkan.
- Catatan rencana/spec AI dipindahkan dari source publik.

## 0.1.1

- Impor SVG ke Figma dikonfirmasi lulus oleh pengguna; penerimaan manual dicatat terpisah dari pengujian otomatis.
- Pemeriksaan terpisah runtime/keamanan dan ketepatan rendering sebelum paket baru.
- Ekspor SVG/HTML memeriksa semua target, staging/backup dan rollback agar kegagalan tidak menimpa hasil lama sepihak.
- Wrapping teks memakai grapheme Unicode agar emoji, combining mark dan ZWJ tidak terpotong.
- Port node memakai ID persis; ID berawalan sama dengan tanda titik dua tidak salah terhubung.
- Header swimlane menyesuaikan tinggi judul/role dan menyediakan ruang untuk node.
- Repetitive/overlay copy yang belum didukung kini ditolak eksplisit alih-alih menghilangkan label.
- Checksum dan instalasi dari ZIP diverifikasi lewat verify:release, termasuk suite dari source snapshot.
- Pemeriksaan revisi membandingkan isi file, mempertahankan versi awal, dan diuji berulang pada folder yang sama.
- Contoh kantor kini wajib tersedia dalam pemeriksaan browser/cetak.
- Pemeriksaan tautan mencakup semua Markdown publik, termasuk release/troubleshooting/CI.
- Instalasi terisolasi menjalankan suite tes dari source snapshot dan memeriksa versi server/package.
- Lihat [catatan 0.1.1](docs/releases/v0.1.1.md) untuk temuan, bukti, serta batas penerimaan eksternal.

## 0.1.0 — release candidate

Rilis publik pertama sedang disiapkan; tag dan GitHub Release belum diterbitkan.

### Added

- Flowchart teknis dan swimlane bisnis dengan SVG editable dan HTML cetak.
- Arsitektur Context, Container, Component, Deployment; Sequence dasar; ERD Crow’s Foot.
- Wawancara jenis diagram, kertas/orientasi, dan warna A–D/custom.
- Galeri delapan tampilan dan contoh JSON yang dapat direproduksi.
- Registrasi MCP global Windows dengan preservasi konfigurasi dan backup.
- Skenario penggunaan kantor dari intake sampai revisi dan uji cetak browser.
- GitHub Actions CI, Dependabot, serta source ZIP dengan manifest SHA256.

### Fixed and hardened

- Perapian routing, label, title/boundary dan sambungan simbol; pemeriksaan geometri.
- Validasi PK/FK, nullability, kardinalitas dan sambungan ERD terpisah.
- Shared safe export, penolakan symlink, escaping dan karakter XML, CSP HTML.
- Dependency advisories ditangani dengan Zod dan Vitest yang diperbarui.

### Known limits

- ERD: single-column keys; composite/polymorphic FK belum didukung.
- Sequence: subset dasar, tanpa activation, self-call, combined fragment.
- Registrasi otomatis dan paket ZIP diuji pada Windows/Node 24.
- Impor Figma dan UI klien MCP membutuhkan penerimaan manual terpisah.

Lihat [catatan rilis](docs/releases/v0.1.0.md) dan [laporan review](docs/reviews/review-report.md).

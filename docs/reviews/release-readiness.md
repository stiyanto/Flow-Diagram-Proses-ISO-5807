# Persiapan rilis dan uji penggunaan — 11 Desember 2026

Status: kandidat source release v0.1.0 siap ditinjau lokal. Belum dipush, ditag, atau dipublikasikan sebagai GitHub Release.

| Pemeriksaan | Bukti/hasil |
| :--- | :--- |
| Build dan suite setelah penambahan workflow penggunaan | 108 tes lulus dalam 23 file |
| Intake lengkap sampai revisi via server MCP stdio | [Laporan skenario](usage-verification.json): pertanyaan parsial, preferensi tetap, revisi salah ditolak tanpa file baru, revisi benar terpisah |
| Browser dan cetak | [Laporan Chrome](gallery-verification.json): 16 SVG valid/ID unik; revisi kantor satu A3 portrait; ERD satu A3 landscape |
| Visual | [Diagram revisi](../../examples/usage-review/office-revised.svg), [PNG](../../examples/usage-review/office-revised.png), dan galeri diperiksa di browser |
| Keamanan dependency | Audit lengkap termasuk dev: 0 advisory yang diketahui pada pemeriksaan instalasi |
| Instalasi dari source release ZIP | [Instalasi](install-verification.json), source release-archive: npm ci, build, stdio, generasi ERD, backup/preservasi registrasi lulus |
| Workflow GitHub Actions | actionlint 1.7.12 lulus; checksum binary actionlint diverifikasi sebelum dipakai |
| Batas token workflow | contents: read; persist-credentials false; tidak ada secret, publish, tag atau perubahan config global |
| Paket | ZIP source, manifest internal dengan SHA256 tiap file, serta checksum ZIP; isi ZIP diverifikasi pembuat paket |
| Artefak publik | [Laporan](artifact-verification.json): JSON/tautan lokal dan pola secret/path; .github/YAML serta CHANGELOG termasuk cakupan |

Tambahan sesi ini: workflow CI Windows/Node 24, Dependabot mingguan, skenario penggunaan realistis dengan data dummy, dokumentasi [troubleshooting](../troubleshooting.md), [CHANGELOG](../../CHANGELOG.md), [catatan rilis](../releases/v0.1.0.md), dan pembuat paket source yang menolak symlink, file referensi/private, serta ekstensi di luar daftar source publik.

Folder paket lokal: release/Flow-Diagram-Proses-ISO-5807-0.1.0.zip dan .zip.sha256. Folder release diabaikan Git; ZIP/checksum dapat dilampirkan saat publikasi yang diotorisasi. Kode dan lockfile yang disertakan merupakan source; Node/dependency perlu diinstal pada mesin tujuan.

## Penerimaan yang masih memerlukan lingkungan lain

- Hosted GitHub Actions belum dieksekusi; menunggu workflow/commit dipush. Lulus actionlint dan langkah lokal tidak sama dengan run hosted hijau. Ruleset required check belum diubah.
- Figma belum diuji langsung: pencarian plugin menemukan Figma tersedia namun belum terpasang pada sesi ini. SVG dan langkah uji impor/edit/ekspor sudah disediakan dalam catatan rilis. Validasi XML/layer dan Chrome tidak membuktikan perilaku Figma.
- Percakapan manusia melalui UI Gemini/Claude/Antigravity belum direkam. Skenario memakai jawaban fixture, tetapi koneksi dan pemanggilan tool memakai server stdio sungguhan. Hasilnya bukan klaim penerimaan setiap UI klien.

Tidak ada dependency/framework baru. Metadata engines kini menyatakan Node >=24 sesuai kebutuhan yang sudah didokumentasikan. Runtime diagram tidak diubah pada sesi persiapan rilis ini. Review keamanan sebelumnya tetap tersedia di [laporan awal](review-report.md); jumlah 107 tes pada laporan awal adalah hasil sebelum tes penggunaan tambahan.

## Pembaruan penerimaan sebelum publikasi

Pengguna telah mengonfirmasi impor SVG ke Figma berjalan mulus. Status ini dicatat sebagai user-reported acceptance di [laporan manual](manual-acceptance.json), terpisah dari pengujian browser. Hasil hosted CI untuk commit rilis dapat dilihat di [GitHub Actions](https://github.com/stiyanto/Flow-Diagram-Proses-ISO-5807/actions). Pernyataan belum diuji pada uraian sebelumnya merupakan kondisi saat review lokal dilakukan.

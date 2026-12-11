# Review kode, keamanan, dan verifikasi lokal

Tanggal: 11 Desember 2026. Lingkungan: Windows, Node.js 24.21.0, npm 12.0.2. Review mencakup kode kerja lokal, termasuk fitur diagram yang belum dicommit. Tidak melakukan commit/push atau mengubah file referensi ISO/skill.

## Hasil

| Pemeriksaan | Hasil |
| :--- | :--- |
| TypeScript build | Lulus |
| Vitest | 107 tes lulus, 22 file; tanpa tes gagal |
| npm audit, termasuk development dependency | 0 kerentanan yang diketahui |
| Delapan contoh utama melalui MCP stdio | Seluruhnya `geometry_ok: true` |
| Empat contoh pengadaan tambahan | Validasi, layout, dan regenerasi SVG/HTML lulus |
| Instalasi npm bersih dalam direktori sementara | Install, build, audit, delapan tool, dan generasi ERD lulus |
| Registrasi dalam konfigurasi sementara | Entri lain/settings dipertahankan; backup sesuai asli; path benar |
| Inspeksi registrasi mesin ini, read-only | 4/4 config cocok dengan executable dan checkout |
| Chrome | Gambar termuat, filter arsitektur 4 kartu, orientasi benar, mobile 390 px tanpa overflow |
| Artefak publik | 14 SVG valid dengan ID unik, 108 tautan lokal valid; tidak ditemukan pola secret/path pribadi yang diperiksa |
| Kontrol ekspor HTML | Handler Download SVG dan Print berjalan di bawah CSP |
| Cetak ERD | Satu halaman A3 landscape; teks tetap dapat dipilih |

Bukti: [instalasi bersih](install-verification.json), [generasi delapan contoh](gallery-generation.json), [verifikasi browser dan cetak](gallery-verification.json), serta [pemeriksaan artefak](artifact-verification.json). [Galeri visual](../gallery/index.html) dan [overview PNG](../gallery/overview.png) tersedia untuk review.

## Temuan yang ditangani

| Area | Temuan dan perbaikan | Regresi/verifikasi |
| :--- | :--- | :--- |
| Dependency | Audit awal menandai advisory high pada Zod serta critical/high pada toolchain Vitest/Tinypool. Dependency lama diganti: Zod ^4.6.7, Vitest ^5.1.2; lockfile npm diperbarui. | `npm ci --ignore-scripts`, build, suite lengkap, dan audit instalasi baru |
| Output file | Logika ekspor diduplikasi; nama perangkat Windows dan target symlink perlu ditangani seragam. Digabung dalam helper, sanitasi nama, cek direktori akhir, penolakan symlink/non-file. | Traversal, nama perangkat, pemotongan nama, target junction, pilihan format |
| Konten SVG/HTML | Teks input dapat mengandung karakter yang tidak sah di XML. Ditolak pada schema; escaping XML/HTML/JavaScript dan validasi warna hex dipertahankan. HTML memakai CSP nonce dan handler script yang diizinkan. | Kontrol XML, lone surrogate, emoji, payload markup/JavaScript/CSS dan Chrome |
| Ukuran input | Koleksi graph utama kini dibatasi agar model tidak tumbuh tanpa batas. | Batas flowchart, ERD entity/kolom/relasi, dan aturan schema |
| Registrasi MCP | BOM, backup berulang, penulisan config, dan inspeksi executable perlu diperketat. BOM diterima, backup asli dipertahankan, temp file unik lalu rename; inspeksi memeriksa command dan args. | Config valid/rusak, missing config, backup berulang, command berbeda, instalasi sementara |
| Keterbacaan label | Teks node/annotation yang melampaui ruang dapat terlalu rapat. Validasi menolak label terlalu panjang; annotation dibungkus. | Multiline dan label sangat panjang; pesan perbaikan |
| Metadata dan cetak | Header metadata memerlukan jarak node yang cukup; margin dan fitting fisik harus konsisten. Padding metadata, area cetak 8 mm dan pemilihan kertas diperbaiki. | Metadata clearance, auto A3, skala printable, cetak satu halaman |
| Relasi ERD | Beberapa FK memakai parent PK sama; satu titik sambungan membuat simbol kardinalitas bertumpuk. Baris diberi ruang dan port terpisah, dua urutan port dicoba secara deterministik. | Urutan entity/relasi dibalik, minimum terminal, geometri, PNG yang ditinjau |
| Makna ERD | FK saja tidak menetapkan minimum satu anak; relasi dan nullability dapat bertentangan. Target PK/UK, tipe, nullable, unique dan kardinalitas diperiksa; minimum anak wajib memerlukan catatan pada gambar. | FK salah, field ganda, relasi hilang, opsional/unik, aturan tambahan, junction |

Kode yang diperiksa meliputi schema, intake, registrasi tool MCP, renderer SVG/HTML, shared export, geometri/routing, empat tampilan arsitektur, Sequence, ERD, registrar dan utilitas verifikasi. Eksplorasi memakai index codebase-memory dengan pemeriksaan cakupan. Bagian yang dilaporkan parsial pada geometry, elk-free dan tes swimlane dibaca langsung. Index adalah alat bantu; kesimpulan verifikasi berasal dari source dan eksekusi aktual.

## Variasi diagram

- Delapan tampilan: teknis, swimlane, Context, Container, Component, Deployment, Sequence, ERD; source JSON dan hasil SVG/HTML disertakan.
- Flowchart: keputusan, loop/revisi, label cabang, sambungan sisi simbol, metadata, multiline, dan tema A–D. Empat skenario pengadaan tetap lulus.
- Arsitektur: batas sistem/container, elemen internal/eksternal, nesting deployment, penempatan instance, port dan label hubungan.
- Sequence: panggilan sinkron, paired return, pesan asinkron, urutan salah dan input yang ditolak.
- ERD: FK wajib/opsional, unique FK, minimum anak eksplisit, satu key dengan beberapa relasi, perubahan urutan input, entity tunggal, many-to-many melalui junction, teks berbahaya, dan empat profil warna.
- Kertas: dimensi A4/A3/F4, portrait/landscape, auto-size dan density warning; fitting cetak nyata diperiksa pada ERD A3 landscape.

## Batas kesimpulan

Audit 0 berarti tidak ada advisory yang dilaporkan registry pada saat pemeriksaan, bukan jaminan bebas celah. Ini review source dan pengujian lokal, bukan pentest atau sertifikasi ISO.

Server stdio bekerja dengan izin proses lokal. Pemanggil menentukan direktori output, dan file biasa dengan nama sama dapat diganti. Cek symlink/lstat bukan jaminan atomik terhadap proses lain yang mengganti path serentak; gunakan direktori tepercaya. Batas graph bukan hard timeout/kuota CPU untuk semua kombinasi input.

Routing otomatis menolak hasil yang gagal pemeriksaan. Tes dan galeri mewakili variasi yang diuji, bukan seluruh kemungkinan graph. Review visual dan aturan bisnis tetap diperlukan sebelum dipakai sebagai SOP resmi.

ERD belum mendukung composite key atau FK polimorfik. Sequence belum mendukung self-call, activation, combined fragment atau create/destroy. Arsitektur memakai subset C4-inspired, bukan validator penuh C4. Catatan bisnis ERD bukan DDL/constraint database yang dieksekusi.

Inspeksi empat config tidak menjalankan UI setiap klien MCP; restart klien untuk membaca build baru. SVG diuji di Chrome dan struktur vektornya diperiksa; impor ERD terbaru di Figma tidak diuji otomatis pada sesi ini.

Tidak ada konfigurasi global, file .env, materi referensi ISO, atau paket skill pribadi yang ditambahkan ke artefak publik. Pemindaian pola secret dan path pribadi pada kandidat source/dokumentasi dijelaskan dalam laporan artefak; cakupannya terbatas pada pola yang diperiksa.

## Reproduksi

```powershell
npm ci --ignore-scripts
npm run build
npm test
npm audit
npm run gallery
npm run verify:gallery
npm run verify:artifacts
npm run verify:install
npm run register -- --check
```

Verifikasi galeri memerlukan Chrome; verifikasi instalasi memerlukan akses registry npm. PDF uji cetak sementara tidak didistribusikan. Tidak ada layanan eksternal untuk mengolah isi diagram.

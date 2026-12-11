# Final package review — v0.1.1

Review kode dan recheck temuan selesai. Dua reviewer independen memeriksa runtime/keamanan dan ketepatan diagram; koordinator menangani paket, CI, verifikasi dan integrasi perbaikan. Tidak ada perubahan pada referensi ISO/skill atau publikasi remote.

## Temuan dan perbaikan

| ID | Prioritas | Temuan | Perbaikan dan regresi |
| :--- | :--- | :--- | :--- |
| R1 | P2 | Ekspor pasangan gagal setelah SVG lama ditimpa | Preflight semua target, staging, backup dan rollback; tes target HTML ditolak serta simulasi kegagalan commit kedua |
| R2 | P2 | Pemenggalan UTF-16 merusak emoji pada batas baris | Grapheme segmentation; tes emoji, ZWJ, combining mark, flag; uji inline dan file melalui stdio |
| D1 | P2 | ID a:b mengambil port node a akibat prefix matching | Lookup ID dan sisi secara persis; tes titik sambungan dan geometri |
| D2 | P2 | Judul lane panjang menumpuk dengan role | Metrik header bersama renderer/layout, tinggi dinamis dan cek node/header; Chrome mengukur jarak teks dan node |
| D3 | P2 | Opsi repetitif menghilangkan label salinan | Opsi yang belum didukung ditolak eksplisit, placeholder dihapus; gunakan node dokumen terpisah |
| V1 | Verifikasi | Klaim output tidak berubah hanya berdasarkan nama file | Bandingkan bytes semua file setelah penolakan; pastikan file versi awal tetap sama setelah revisi; uji rerun |
| V2 | Verifikasi | Contoh kantor hilang bisa dilewati browser verifier | Kehadiran contoh wajib, kegagalan bila tidak ada |
| V3 | Verifikasi | Tautan dokumentasi rilis/CI/troubleshooting belum seluruhnya diperiksa | Semua Markdown publik diperiksa, kecuali dokumen rencana/spec yang dapat berisi referensi ilustratif |
| V5 | Kompatibilitas | Expand-Archive dalam child Windows PowerShell memanggil overload yang tidak tersedia pada runtime lokal | Verifikasi ZIP memakai ExtractToDirectory dua argumen yang tersedia; diperiksa dengan reflection dan uji instalasi exact ZIP lulus |
| V4 | Verifikasi | Instalasi hanya menguji subset source dan tidak membandingkan versi | Source snapshot lengkap, suite tes bersih, dan handshake server-version cocok package; verify:release untuk exact ZIP |

Tes untuk R1/R2/D1/D2/D3 direproduksi merah sebelum perbaikan dan hijau sesudahnya.
## Hasil verifikasi baru

| Pemeriksaan | Hasil |
| :--- | :--- |
| Build TypeScript | Lulus, source terbaru |
| Suite lengkap | 117 tes lulus, 24 file |
| Review runtime/output | Kedua P2 dinyatakan selesai pada recheck independen; probe stdio dan fault injection lolos |
| Review diagram | Ketiga P2 dinyatakan selesai pada recheck independen; tidak ada blocker pada tiga kasus tersebut |
| Audit dependency lengkap termasuk dev | 0 advisory yang diketahui |
| Wawancara/revisi MCP stdio | Lulus, termasuk bytes output awal tetap utuh dan rerun |
| Delapan contoh galeri | Seluruhnya geometry_ok dan berhasil dibuat ulang |
| SVG/layer dan browser | 16 SVG valid, ID unik; filter/mobile/orientasi dan kontrol ekspor lolos |
| Header panjang di Chrome | Jarak judul-role 6.30 px; jarak node-header 8 px |
| Cetak | Office-revised satu A3 portrait; ERD satu A3 landscape |
| Instalasi source snapshot lengkap | npm ci/build/test/audit, delapan tool, generasi ERD, backup config lulus; handshake 0.1.1 |
| Workflow CI | actionlint 1.7.12 lulus setelah penambahan pengujian ZIP |
| Paket post-build | release:prepare memverifikasi manifest dan setiap payload hash; verify:release memeriksa checksum, install/test dari ZIP, lalu menulis receipt terpisah |

Bukti lokal: [usage](usage-verification.json), [browser](gallery-verification.json), [instalasi](install-verification.json), [artefak publik](artifact-verification.json). Penerimaan ZIP adalah gate setelah build; hasil dengan hash exact ZIP disimpan di `release/acceptance-0.1.1.json` oleh `npm run verify:release`, di luar arsip agar tidak menciptakan hash sirkular. Uji exact ZIP telah berhasil, termasuk suite dari snapshot, checksum dan server 0.1.1; receipt post-build mengikat hasil pada hash paket yang diberikan.

Reviewer runtime juga menyuntikkan kegagalan staging, backup, commit kedua dan restoration. Bila restore gagal, backup asli dipertahankan dan path pemulihan ditampilkan. Ini bukan jaminan transaksi terhadap crash atau proses lokal lain yang memodifikasi filesystem serentak.

Review kode memakai codebase-memory Tier 2 dengan pembacaan source langsung untuk gap parser yang dilaporkan. Runtime/output dan diagram dibagi ke dua reviewer read-only; koordinator memeriksa integrasi, scripts verifikasi, CI, paket/manifest, dan dependency audit. Diagram office-revised diperiksa ulang dari PNG terbaru; tidak ditemukan cacat penting pada contoh tersebut.

Area yang tidak dinilai reviewer sendiri ditangani sebagai berikut: packaging/CI/verifiers/audit oleh koordinator; ekspor/registrasi oleh reviewer runtime; rendering oleh reviewer diagram. Kepatuhan menyeluruh ISO/C4, bisnis di luar sumber dummy, adversarial process races, Figma, hosted CI dan UI klien bukan bagian bukti yang sudah lulus. Batas-batas ini tetap dicatat, bukan dianggap otomatis selesai.


## Batas penerimaan

Tidak mengklaim bebas semua bug atau sertifikasi ISO. Uji Figma dan percakapan di UI setiap klien belum dijalankan. Hosted GitHub Actions baru dapat dibuktikan setelah push; sintaksnya diuji lokal. File SVG/PNG terbaru dan geometri diperiksa lokal; semua diagram baru tetap memerlukan review makna bisnis.

## Pembaruan penerimaan sebelum publikasi

Pengguna telah mengonfirmasi impor SVG ke Figma berjalan mulus. Status ini dicatat sebagai user-reported acceptance di [laporan manual](manual-acceptance.json), terpisah dari pengujian browser. Hasil hosted CI untuk commit rilis dapat dilihat di [GitHub Actions](https://github.com/stiyanto/Flow-Diagram-Proses-ISO-5807/actions). Pernyataan belum diuji pada uraian sebelumnya merupakan kondisi saat review lokal dilakukan.

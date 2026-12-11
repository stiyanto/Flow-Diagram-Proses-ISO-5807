# Pemeriksaan otomatis GitHub Actions

Workflow: `.github/workflows/ci.yml`. Dipicu push, pull request, dan workflow_dispatch; job matrix menjalankan Windows dan Ubuntu dengan Node 22 dan 24. Langkah Chrome/SVG/cetak, pembuatan ZIP source, dan verifikasi ZIP hanya berjalan di Windows.

Urutan: install tanpa lifecycle script → build TypeScript → unit/integration tests → npm audit → workflow kantor → generasi galeri → Chrome/SVG/layer/cetak → instalasi terisolasi → pemeriksaan artefak publik → pembuatan ZIP source → checksum dan instalasi/tes dari isi ZIP. Bukti JSON, screenshot, contoh penggunaan dan paket disimpan sebagai artifact 14 hari, termasuk saat langkah sebelumnya gagal. Lihat log untuk membedakan bukti yang baru dibuat dan file contoh yang sudah ada.

Token hanya memiliki `contents: read`; checkout tidak menyimpan credential. Tidak memakai pull_request_target, secret aplikasi, npm publish, penulisan config global, push, atau publikasi rilis. Official actions dipin ke full commit SHA. Versi referensi diverifikasi dari [checkout v7.0.1](https://github.com/actions/checkout/releases/tag/v7.0.1), [setup-node v7.2.0](https://github.com/actions/setup-node/releases/tag/v7.2.0), dan [upload-artifact v7.0.2](https://github.com/actions/upload-artifact/releases/tag/v7.0.2). Dependabot memeriksa dependency npm dan action setiap minggu.

Sintaks workflow diperiksa lokal dengan actionlint. Hosted run baru dapat dibuktikan setelah commit/workflow dipush. Untuk mewajibkan CI sebelum merge, pemilik repo dapat menetapkan job ini sebagai required status check pada ruleset setelah run pertamanya muncul; file YAML sendiri tidak mengaktifkan branch protection.

Tidak menambah lint framework atau dependency build baru. TypeScript melakukan type/build check; Vitest memeriksa perilaku; audit dan browser memeriksa area masing-masing. Build perlu berjalan sebelum tes integrasi karena tes menjalankan dist/index.js.

# Flow Diagram Proses — ISO 5807

MCP server lokal untuk membuat flowchart proses bisnis/SOP dan flowchart program atau sistem. Server memvalidasi struktur diagram, menyusun layout otomatis, lalu menghasilkan SVG yang bisa diedit di Figma dan HTML untuk dicetak.

**Standar utama:** ISO 5807:1985 untuk simbol dan konvensi flowchart. Informasi kendali dokumen/proses ISO 9001 dapat ditambahkan sebagai metadata opsional; proyek ini bukan alat sertifikasi ISO.

> Status: pengembangan awal (`0.1.0`). Jalankan dan tinjau diagram sebelum dipakai sebagai dokumen operasional resmi.

## Fitur

- Katalog simbol ISO 5807 dan panduan kompatibilitas simbol menurut jenis diagram.
- Validasi node/edge, konektor, pasangan batas loop, cabang keputusan, dan beberapa aturan struktur.
- Layout swimlane untuk proses lintas peran serta layout ELK untuk diagram teknis tanpa swimlane.
- Routing garis siku dan pemeriksaan geometri setelah layout.
- Tema `corporate` (default, formal), `iso-monochrome`, dan `colorful`.
- Ekspor SVG berlapis untuk penyuntingan di Figma dan HTML dengan pilihan ukuran kertas A4, A3, F4, atau otomatis.
- Enam template awal untuk SOP swimlane dan jenis flowchart teknis.
- MCP melalui stdio; semua pemrosesan berjalan lokal.

## Persyaratan

- Windows
- Node.js 24 atau lebih baru
- npm
- Aplikasi MCP yang mendukung server stdio

## Instalasi dari source

```powershell
git clone https://github.com/stiyanto/Flow-Diagram-Proses-ISO-5807.git
cd Flow-Diagram-Proses-ISO-5807
npm ci
npm run build
```

Untuk menjalankan tes proyek:

```powershell
npm test
```

## Pasang MCP secara global di Windows

Setelah build, jalankan:

```powershell
npm run register
```

Script mendaftarkan `iso-flowchart` ke konfigurasi Gemini CLI, Antigravity, Claude Code, dan Claude Desktop yang digunakan pada mesin tersebut. Entri MCP yang sudah ada dipertahankan; file konfigurasi yang sudah ada disalin ke file `.bak` sebelum diperbarui. Jika suatu konfigurasi belum ada, script akan membuatnya.

Konfigurasi menunjuk langsung ke `dist/index.js` di lokasi checkout ini. Pertahankan lokasi folder repo dan jalankan ulang `npm run build` setelah menarik perubahan kode. Restart aplikasi MCP setelah instalasi atau pembaruan konfigurasi.

Untuk mendaftarkan server secara manual, tambahkan entri berikut pada bagian `mcpServers` konfigurasi aplikasi MCP. Ganti path dengan lokasi absolut checkout lokal:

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

## Tool MCP

### `list_iso_symbols`

Daftar simbol, klausul ISO 5807, deskripsi, dan jenis diagram yang didukung. Filter opsional `chart_type` menerima `business_process`, `data_flowchart`, `program_flowchart`, `system_flowchart`, `program_network`, atau `system_resources`.

### `get_flowchart_template`

Mengembalikan spesifikasi diagram awal. Nilai `name` yang tersedia: `iso9001_sop_swimlane`, `program_flowchart`, `system_flowchart`, `data_flowchart`, `program_network`, dan `system_resources`.

### `validate_flowchart`

Memeriksa spesifikasi diagram dan mengembalikan error serta peringatan. Input berisi `spec` dan opsi `strict_iso`.

### `generate_flowchart`

Memvalidasi, menyusun layout, dan menulis file SVG dan/atau HTML. Input terdiri dari `spec` dan opsi opsional, misalnya:

```json
{
  "spec": {
    "chart_type": "business_process",
    "title": "Persetujuan Pembelian",
    "direction": "RIGHT",
    "swimlane_orientation": "horizontal",
    "swimlanes": [
      { "id": "pemohon", "title": "Pemohon" },
      { "id": "approver", "title": "Approver" }
    ],
    "iso9001": {
      "doc_id": "SOP-PROC-001",
      "revision": "00",
      "process_owner": "Procurement"
    },
    "nodes": [
      { "id": "start", "symbol": "terminator", "label": "Mulai", "swimlane": "pemohon" },
      { "id": "submit", "symbol": "process", "label": "Ajukan permintaan", "swimlane": "pemohon" },
      { "id": "approve", "symbol": "decision", "label": "Disetujui?", "swimlane": "approver" },
      { "id": "revise", "symbol": "manual_operation", "label": "Perbaiki permintaan", "swimlane": "pemohon" },
      { "id": "end", "symbol": "terminator", "label": "Selesai", "swimlane": "approver" }
    ],
    "edges": [
      { "id": "e1", "source": "start", "target": "submit" },
      { "id": "e2", "source": "submit", "target": "approve" },
      { "id": "e3", "source": "approve", "target": "end", "label": "Ya", "kind": "yes" },
      { "id": "e4", "source": "approve", "target": "revise", "label": "Tidak", "kind": "no" },
      { "id": "e5", "source": "revise", "target": "submit", "kind": "loop" }
    ]
  },
  "options": {
    "theme": "corporate",
    "page_size": "A4-landscape",
    "output_format": "both",
    "output_dir": "C:\\Flowcharts",
    "filename": "SOP-PROC-001"
  }
}
```

Jenis output yang tersedia: `both`, `svg`, dan `html`. Ukuran kertas: `auto`, `A4-landscape`, `A4-portrait`, `A3-landscape`, `A3-portrait`, `F4-landscape`, dan `F4-portrait`. Opsi tema: `corporate`, `iso-monochrome`, dan `colorful`.

Jika `output_dir` tidak diberikan, file ditulis ke direktori kerja proses MCP. `filename` tidak perlu menyertakan ekstensi; ekstensi `.svg` dan/atau `.html` ditentukan oleh `output_format`.

## Format spesifikasi

Setiap `spec` memerlukan:

- `chart_type`: jenis flowchart.
- `title`: judul diagram.
- `nodes`: daftar node `{ id, symbol, label }`; `swimlane` dapat menghubungkan node ke lane.
- `edges`: daftar koneksi `{ source, target }`; label, jenis cabang, dan sisi port bersifat opsional.

`swimlanes`, `annotations`, dan `iso9001` bersifat opsional. Gunakan `get_flowchart_template` untuk contoh lengkap yang dapat disesuaikan. Gunakan `list_iso_symbols` untuk melihat nama simbol yang valid.

## Pengembangan

```powershell
npm ci
npm run build
npm test
```

Struktur utama:

- `src/iso/` — katalog, aturan kompatibilitas, dan geometri simbol.
- `src/validator/` — validasi spesifikasi diagram.
- `src/layout/` — layout swimlane/ELK, routing, dan verifikasi geometri.
- `src/renderer/` — SVG, HTML, dan ukuran kertas.
- `src/templates/` — spesifikasi template.
- `src/index.ts` — server MCP stdio.
- `scripts/register-global-mcp.mjs` — registrasi konfigurasi MCP lokal.

## Catatan

- ISO 5807 menjadi acuan simbol dan diagram. Informasi ISO 9001 hanya metadata pendukung untuk dokumentasi proses bila diisi.
- Hasil validasi adalah pemeriksaan perangkat lunak dan panduan penggunaan simbol; hasilnya tidak menyatakan sertifikasi atau kepatuhan organisasi.
- Periksa kembali hasil layout dan isi proses sebelum menerbitkan diagram.
- File PDF standar dan file skill yang tersimpan lokal bukan bagian dari distribusi repository.

## Lisensi

Belum ditetapkan. Tambahkan file lisensi sebelum distribusi ulang jika repo ini akan digunakan atau dikontribusikan secara publik.

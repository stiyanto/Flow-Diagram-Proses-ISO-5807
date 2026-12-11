# Swimlane proses bisnis CRM

![Review dan persetujuan proposal](crm-proposal-swimlane.svg)

[SVG untuk Figma](crm-proposal-swimlane.svg) · [HTML untuk cetak](crm-proposal-swimlane.html) · [JSON input](crm-proposal-swimlane.json) · [Preview Chrome](crm-proposal-swimlane.png)

Contoh nonteknis: PIC Komersial menyiapkan proposal dari RAB final, Pemeriksa memeriksa isinya, lalu GM memutuskan persetujuan. Jika perlu revisi, PIC memperbaiki dan mengajukan ulang melalui Pemeriksa. Setelah disetujui dan ditandatangani GM, PIC mengirim proposal ke customer. Keputusan customer berada di luar lingkup diagram ini.

Tiga kolom menunjukkan penanggung jawab. Alur dibaca dari atas ke bawah; perpindahan kolom menunjukkan perpindahan tanggung jawab. Bahasa aktivitas berfokus pada pekerjaan dan dokumen. Tidak memuat API, tabel database, atau detail program.

Format monokrom, target A3 portrait, simbol ISO 5807 dan jalur siku. Dibuat melalui MCP dengan `strict_iso: true`; kontur simbol, benturan garis, penempatan label dan batas kolom diperiksa. SVG tetap berisi vektor dan grup bernama yang dapat diedit.

Ini contoh dummy berdasarkan spesifikasi CRM dan perlu review pemilik proses sebelum menjadi SOP resmi.

# CRM — Sequence: Pengajuan Proposal

![Sequence pengajuan proposal](crm-proposal-sequence.svg)

[SVG untuk Figma](crm-proposal-sequence.svg) · [HTML untuk cetak](crm-proposal-sequence.html) · [JSON input MCP](crm-proposal-sequence.json) · [Preview Chrome](crm-proposal-sequence.png)

Satu skenario konseptual yang berhasil: pengguna mengajukan proposal, aplikasi memeriksa izin, menyimpan proposal/slot persetujuan secara transaksional, menjadwalkan notifikasi setelah commit, dan mengembalikan hasil. Prasyarat: RAB sudah final dan proposal mutakhir. Pembacaan/validasi RAB, kegagalan akses, rollback, penomoran dan tanda tangan berikutnya belum diperinci.

**Job email tersimpan tidak berarti email terkirim.** Skenario berakhir pada pengajuan tercatat dan job diterima adapter antrean. Cron, worker, SMTP dan pengiriman email belum digambar. Adapter adalah peran logis dalam Laravel yang memakai database queue, bukan server atau database tambahan. Penempatan terlihat pada [diagram Deployment](../architecture-review/deployment.md).

Pesan dibaca dari atas ke bawah. Jarak vertikal tidak mewakili durasi. Panah penuh menunjukkan panggilan sinkron; garis putus-putus horizontal dengan panah terbuka menunjukkan balasan. Generator juga mendukung pesan asinkron dengan garis solid/panah terbuka; contoh ini tidak menggunakannya karena enqueue dan acknowledgement dimodelkan sebagai panggilan sinkron. Pengiriman email latar belakang tidak ditunggu oleh pengguna.

Garis vertikal putus-putus adalah lifeline. Pesan panjang dapat melintas lifeline lain; hanya ujung panah yang menentukan penerima. Latar label menutupi segmen lifeline di belakangnya agar teks terbaca. Nomor pesan menyatakan urutan dalam jejak yang dipilih, bukan nama langkah SOP universal.

Notasi **UML-inspired Sequence (subset dasar)**, mengacu [UML 2.5.1](https://www.omg.org/spec/UML/2.5.1) dan [penjelasan Sequence IBM](https://developer.ibm.com/articles/the-sequence-diagram/). Belum mendukung activation bar, self-message, `alt`/`loop`/`par`, atau create/destroy. Setiap panggilan sinkron pada subset ini wajib memiliki balasan eksplisit (`reply_to`); balasan tidak boleh terbalik atau mendahului panggilan.

Sumber proses: spesifikasi CRM Proposal/Signing dan hosting-stack. Ini rancangan interaksi, bukan rekaman runtime atau struktur kelas terverifikasi. Tema Corporate, A3 landscape, SVG berlapis yang dapat diedit.

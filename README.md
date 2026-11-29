<p align="center"><img src="brand/logo-singgah.png" alt="SINGGAH" width="220"></p>

# SINGGAH

Aplikasi ponsel dan web untuk mahasiswa yang ingin curhat kepada AI, dengan satu ukuran keberhasilan: berapa banyak pengguna bersinyal yang akhirnya bertemu manusia dalam 14 hari. Acuan lengkap ada di [PRD](PRD%20SINGGAH%20Pendamping%20Curhat%20Mahasiswa%20dengan%20Jembatan%20ke%20Manusia.md). Repositori ini berisi prototipe yang berfungsi untuk pilot satu kampus.

Video penjelasan alur kerja dan integrasi (bersuara, 4 menit): [`docs/video/singgah-alur-kerja.mp4`](docs/video/singgah-alur-kerja.mp4).

Rancangan antarmuka (ponsel, desktop, mode malam) ada di [`docs/mockup`](docs/mockup), panduan pengguna bergambar di [`docs/panduan-penggunaan-singgah.pdf`](docs/panduan-penggunaan-singgah.pdf), dan sistem desain di [`DESIGN.md`](DESIGN.md).

## Jalankan

Butuh Node.js 20 atau lebih baru. Tanpa dependensi npm.

```powershell
npm start
```

Buka http://localhost:3000. Kode akses ruang staf untuk lokal: `demo-singgah`. Tanpa `ANTHROPIC_API_KEY`, balasan AI memakai aturan di `lib/reply.js`; dengan kunci, model bahasa dipakai dan setiap balasannya diperiksa pagar keluaran (tepat satu pertanyaan, tanpa diagnosis atau saran obat) sebelum tampil.

```powershell
npm test
```

## Cara kerja singkat

1. **Masuk** dengan email kampus (`.ac.id`), konfirmasi 18+, atur tiga sakelar persetujuan (semua mati kecuali proses curhat).
2. **Curhat.** `lib/signal.js` membaca setiap pesan lebih dulu, sebelum model bahasa. AI menamai perasaan, lalu mengajukan satu pertanyaan, dan tidak menyetujui kesimpulan seperti "aku memang gagal".
3. **Sinyal sedang** memunculkan tawaran jembatan hangat (konselor kampus, Healing119, teman tepercaya, atau nanti saja). **Sinyal berat** langsung menampilkan 119 ekstensi 8, dan AI berhenti memberi konseling.
4. Ringkasan ke konselor hanya terkirim setelah pengguna menyetujui teksnya. Tidak ada rujukan otomatis.
5. Hari ke-3 dan ke-14 pengguna ditanya kabarnya. Rasio sambung dihitung dari peristiwa tanpa isi curhat; yang menolak tetap di penyebut.

| Bagian | Berkas |
| --- | --- |
| Server dan API | `server.js` |
| Pembaca sinyal, balasan aturan, penyedia model | `lib/signal.js`, `lib/reply.js`, `lib/llm.js` |
| Penyimpanan (identitas, percakapan terenkripsi, analitik, operasional) | `lib/store.js` |
| Metrik dasbor | `lib/metrics.js` |
| Antarmuka | `public/` |
| Alat tangkapan layar, mockup, panduan, video | `tools/` |

## Deploy ke Render

`render.yaml` adalah Blueprint-nya (`blueprint.yaml` isinya sama, untuk yang mencarinya dengan nama itu; Render hanya membaca `render.yaml` secara otomatis). Di Dashboard Render: New, Blueprint, pilih repositori ini. `SINGGAH_KEY` dan `STAFF_KEY` dibuat otomatis; lihat `STAFF_KEY` di tab Environment. Layanan memakai disk 1 GB agar data bertahan, sehingga butuh paket berbayar (`starter`). Untuk pilot sungguhan ubah `SEED_DEMO` ke `false`.

## Batasan yang perlu diketahui

- Data dasbor yang bertanda "data contoh" adalah peragaan, bukan hasil pilot.
- Uji sinyal di `test/` adalah uji asap pengembang. Set 100 skenario resmi harus disusun psikolog pendamping dan lulus 100 dari 100 sebelum peluncuran (PRD bagian 4). Pembaca sinyal berbasis aturan bisa keliru; itulah sebabnya tombol 119 selalu terlihat.
- Penyimpanan berkas JSON cukup untuk peragaan dan pilot kecil. Ganti dengan basis data terkelola sebelum skala besar.
- Verifikasi usia saat ini berupa pernyataan pengguna. Caranya masih pertanyaan terbuka di PRD.
- Pertanyaan terbuka lain (pengendali data, pembukaan identitas pada sinyal berat, persetujuan etik) membutuhkan keputusan manusia dan belum dijawab oleh kode.
- PRD ini bukan nasihat hukum, dan kode ini belum melalui kajian dampak privasi.

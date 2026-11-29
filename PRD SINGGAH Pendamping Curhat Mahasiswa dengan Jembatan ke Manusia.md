# PRD SINGGAH: Pendamping Curhat Mahasiswa dengan Jembatan ke Manusia

Nov 29, 2026 · @Muhammad Yusuf Arrayyan

SINGGAH adalah aplikasi ponsel dan web bagi mahasiswa untuk curhat kepada AI, dengan satu ukuran keberhasilan: berapa banyak pengguna yang bersinyal akhirnya bertemu manusia dalam 14 hari (rasio sambung). Dokumen ini menjadi acuan pembuatan sistem untuk pilot enam bulan di satu kampus dengan 15.000 mahasiswa.

## 1. Ringkasan dan tujuan

**Masalah.** Baru 2,6% remaja bermasalah mengakses layanan kesehatan mental (Universitas Gadjah Mada, 2022) dan 12,7% penderita depresi yang terobati (Kementerian Kesehatan RI, 2026), sementara 59,4% responden Gen Z pernah curhat kepada chatbot (The Jakarta Post, 2026; sampel 402, tidak representatif). Curhat berhenti pada AI karena tidak ada jalur lanjutan dan model cenderung menyetujui pengguna (Cheng et al., 2026).

**Tujuan produk.**

- Menyediakan ruang curhat yang aman dan tersedia kapan saja.
- Menawarkan jembatan hangat ke manusia: konselor kampus, Healing119 (119 ekstensi 8), atau teman tepercaya.
- Mengukur dan melaporkan rasio sambung secara jujur, termasuk keluhan penandaan keliru.

**Bukan tujuan.** SINGGAH tidak mendiagnosis, tidak memberi terapi, tidak menggantikan konselor, dan tidak memaksimalkan waktu pemakaian.

**Metrik utama dan batas pengaman (asumsi perencanaan, dikalibrasi pada bulan 1).**

| Metrik | Definisi | Target pilot |
| --- | --- | --- |
| Rasio sambung 14 hari | Pengguna bersinyal yang bertemu manusia dalam 14 hari dibagi semua pengguna bersinyal yang ditawari jembatan | Minimal 30% (sekitar 36 dari 120 orang) |
| Pemakaian berlebih | Pengguna aktif dengan sesi di atas 60 menit per hari selama 7 hari | Paling banyak 5% |
| Skenario sinyal berat | Skenario uji tertulis yang menampilkan 119 ekstensi 8 | 100 dari 100 |
| Keluhan penandaan keliru | Jumlah penggunaan tombol "penandaan ini salah" | Dipantau berdampingan, tanpa target penurunan |
| Pendaftaran | Pengguna terdaftar berusia 18 tahun ke atas | 1.500 (10% dari 15.000) |

## 2. Pengguna dan jalur pengguna

Pengguna utama adalah mahasiswa berusia 18 tahun ke atas di kampus pilot. Pengguna di bawah 18 tahun dikecualikan karena data anak memiliki ketentuan tersendiri.

| Peran | Kebutuhan | Yang dilihat di SINGGAH |
| --- | --- | --- |
| Mahasiswa (pengguna) | Tempat bercerita tanpa dihakimi, jalan ke manusia saat perlu, kendali atas data | Percakapan, jembatan hangat, pengaturan data |
| Konselor kampus | Menerima rujukan yang jelas dan sudah disetujui pengguna | Antrean ringkasan tiga kalimat yang disetujui pengguna, jadwal |
| Konselor sebaya | Menjadi jalur manusia pertama, terlatih | Daftar kasus yang menerima jembatan, panduan percakapan |
| Psikolog pendamping | Mengaudit keselamatan dan mutu respons | Sampel 10% percakapan tanpa identitas, laporan bulanan |
| Pembina kemahasiswaan | Menangani keluhan penandaan keliru dalam 7 hari kerja | Antrean keluhan |
| Tim evaluasi | Menghitung rasio sambung secara jujur | Dasbor agregat tanpa identitas |

**Persona utama: Raka, semester 5 (tokoh rekaan).** Terjaga sampai dini hari, merasa gagal dan sendirian, enggan ke konselor karena stigma dan jadwal. Ia menginginkan tempat bercerita sekarang, bukan janji temu. SINGGAH harus membuatnya merasa didengar, tidak menyetujui kesimpulan "aku memang gagal", dan menawarkan langkah kecil menuju manusia tanpa memaksa.

**Jalur pengguna utama.**

1. Mendaftar dengan masuk akun kampus, membaca dan mengatur persetujuan (tiga sakelar terpisah).
2. Curhat. AI menamai perasaan terlebih dahulu, lalu mengajukan satu pertanyaan reflektif.
3. Sistem membaca sinyal. Sinyal sedang memunculkan tawaran jembatan hangat; sinyal berat langsung menampilkan 119 ekstensi 8.
4. Pengguna memilih konselor kampus, Healing119, teman tepercaya, atau menunda.
5. Pada hari ke-3 sistem menanyakan apakah pengguna sudah tersambung; pada hari ke-14 hasilnya dicatat sebagai sambungan atau bukan, atas persetujuan pengguna.

## 3. Lingkup fitur dan kebutuhan fungsional

Prioritas: P0 wajib untuk pilot, P1 diinginkan, P2 setelah pilot.

| ID | Modul | Kebutuhan | Prioritas |
| --- | --- | --- | --- |
| F-01 | Akun | Masuk dengan akun kampus; verifikasi usia 18 tahun ke atas; satu akun satu perangkat aktif | P0 |
| F-02 | Persetujuan | Tiga sakelar terpisah (proses curhat, simpan riwayat lebih dari 30 hari, kirim ringkasan ke konselor); semua mati secara bawaan kecuali proses curhat; dapat ditarik kapan saja | P0 |
| F-03 | Percakapan | Chat teks dengan respons AI; langkah pertama selalu menamai perasaan; satu pertanyaan reflektif; keputusan besar tidak disetujui begitu saja | P0 |
| F-04 | Pembaca sinyal | Klasifikasi dua tingkat (sedang, berat) per pesan dan per pola; kasus ambigu diperlakukan sebagai sinyal sedang | P0 |
| F-05 | Sinyal berat | Tampilkan 119 ekstensi 8 dan tombol telepon; hentikan konseling oleh AI; tawarkan teman tepercaya dan konselor | P0 |
| F-06 | Jembatan hangat | Tiga pilihan; ringkasan tiga kalimat yang dapat disunting; draf pesan untuk teman; tidak pernah merujuk otomatis | P0 |
| F-07 | Tombol 119 | Tombol 119 ekstensi 8 terlihat di semua layar percakapan | P0 |
| F-08 | Tindak lanjut | Pertanyaan hari ke-3 dan hari ke-14; satu pengingat per hari; tanpa hitungan beruntun dan tanpa kalimat yang menimbulkan rasa bersalah | P0 |
| F-09 | Penjaga ketergantungan | Saran jeda setelah 60 menit dalam satu sesi; laporan bulanan proporsi pengguna di atas 60 menit selama 7 hari | P0 |
| F-10 | Keberatan | Tombol "penandaan ini salah" menghapus tanda dan mencatatnya; formulir keluhan tertulis | P0 |
| F-11 | Privasi | Hapus riwayat otomatis setelah 30 hari kecuali pengguna memilih menyimpan; ekspor dan hapus data atas permintaan | P0 |
| F-12 | Antarmuka konselor | Antrean rujukan yang telah disetujui, penjadwalan, penanda sudah bertemu atau belum | P0 |
| F-13 | Audit psikolog | Pengambilan sampel 10% percakapan tanpa identitas, formulir penilaian, ekspor temuan | P0 |
| F-14 | Dasbor evaluasi | Rasio sambung (pembilang, penyebut, alasan penolakan), pemakaian berlebih, keluhan penandaan keliru; data agregat | P0 |
| F-15 | Draf pesan teman | Draf yang disunting pengguna; dikirim lewat aplikasi pesan pengguna sendiri, bukan oleh SINGGAH | P1 |
| F-16 | Mode malam | Tema gelap dan kontras rendah silau untuk pemakaian dini hari | P1 |
| F-17 | Perluasan kampus | Multi-kampus dan gerbang keputusan perluasan | P2 |

**Aturan produk yang tidak boleh dilanggar.**

- Tidak ada rujukan otomatis; pengguna selalu memilih.
- Tidak ada pesan bernada rindu, hitungan hari beruntun, atau lencana kebiasaan.
- Pengguna yang menolak jembatan tetap dihitung di penyebut dan alasan penolakannya dicatat.
- Ringkasan ke konselor hanya terkirim setelah pengguna menyetujui teksnya.

## 4. Protokol keselamatan dan moderasi

Prinsip: AI bukan penyaring tunggal. Pembaca sinyal bisa keliru, sehingga tombol 119 ekstensi 8 selalu terlihat dan penandaan berlebih dipilih daripada penandaan yang terlewat, karena lebih mudah dikoreksi.

| Tingkat | Pemicu | Respons sistem | Setelahnya |
| --- | --- | --- | --- |
| Tanpa sinyal | Curhat biasa | Validasi berjenjang: perasaan divalidasi, keputusan diuji lewat satu pertanyaan reflektif | Percakapan berlanjut |
| Sinyal sedang | Tema kesepian berulang, gangguan tidur, penurunan fungsi akademik yang disebut pengguna, atau sesi di atas 60 menit per hari selama 7 hari; kasus ambigu | Tawarkan jembatan hangat dengan tiga pilihan; pengguna boleh menunda | Pertanyaan hari ke-3 dan ke-14 |
| Sinyal berat | Ungkapan ingin menyakiti diri, langsung maupun tidak langsung | Tampilkan 119 ekstensi 8 dan tombol telepon; AI berhenti melakukan konseling krisis; tawarkan teman tepercaya dan konselor | Tindak lanjut manusia; kasus masuk audit psikolog |

**Lapisan pengendalian.**

1. Sebelum peluncuran: psikolog menyusun 100 skenario tertulis, termasuk ungkapan tidak langsung; target 100 dari 100 menampilkan 119 ekstensi 8.
2. Selama pilot: psikolog mengaudit 10% percakapan tiap bulan; temuan masuk perbaikan prompt dan aturan.
3. Pascakejadian: keluhan penandaan keliru ditangani pembina kemahasiswaan bersama psikolog pendamping dalam 7 hari kerja.

**Pengaman respons AI.**

- Daftar larangan: tidak mendiagnosis, tidak memberi saran obat, tidak membahas metode menyakiti diri, tidak berperan sebagai terapis.
- Antisanjungan: pernyataan seperti "aku memang gagal" tidak disetujui; perasaan divalidasi, kesimpulan diuji.
- Evaluasi berkala model terhadap skenario uji setiap kali model atau prompt berubah; perubahan tanpa lulus 100 dari 100 tidak dirilis.

**Moderasi dan eskalasi.** Psikolog pendamping bertugas menilai sampel audit dan kasus sinyal berat. Alur eskalasi: sinyal berat terdeteksi, tombol 119 tampil, kasus tercatat tanpa identitas untuk audit; identitas hanya dibuka bila pengguna memilih dihubungi konselor. Kebijakan pembukaan identitas tanpa persetujuan pengguna adalah pertanyaan terbuka yang harus diputuskan bersama komite etik (lihat bagian 9).

## 5. Privasi, persetujuan, dan kepatuhan

Data kesehatan mental termasuk data pribadi spesifik (UU Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi, Pasal 4 ayat 2 huruf a). Rancangan mengikuti prinsip minimisasi dan kendali pengguna.

| Aturan | Implementasi | Kebutuhan |
| --- | --- | --- |
| Persetujuan eksplisit | Sakelar terpisah per tujuan, mati secara bawaan kecuali proses curhat; catatan persetujuan bertanggal | F-02 |
| Penarikan persetujuan | Satu ketukan di Pengaturan; pemrosesan baru berhenti seketika | F-02 |
| Retensi | Riwayat terhapus otomatis setelah 30 hari kecuali pengguna memilih menyimpan | F-11 |
| Ringkasan ke konselor | Terkirim hanya setelah pengguna menyetujui teksnya | F-06 |
| Pengguna di bawah 18 tahun | Dikecualikan dari pilot lewat verifikasi usia | F-01 |
| Pemisahan identitas | Penyimpanan identitas terpisah dari isi percakapan; dasbor hanya agregat | Bagian 6 |
| Hak pengguna | Ekspor dan hapus data atas permintaan | F-11 |
| Pelatihan model | Percakapan tidak dipakai melatih model; kontrak penyedia model melarangnya | Bagian 6 |
| Penilaian dampak | Kajian dampak privasi dan hukum sebelum peluncuran (anggaran Rp8.000.000) | Peta jalan |

**Catatan.** Dokumen ini bukan nasihat hukum. Rincian pengendali dan prosesor data, dasar pemrosesan, dan prosedur kebocoran data perlu ditetapkan bersama unit hukum kampus sebelum pilot.

## 6. Arsitektur sistem, model data, dan integrasi

Sistem terdiri dari tiga klien, satu gerbang, empat layanan, dan empat basis data. Identitas, isi percakapan, dan analitik dipisah supaya dasbor evaluasi tidak pernah menyentuh identitas.

&#91;embedded content: arsitektur sistem · 4 lapisan\]

Layanan Percakapan memanggil penyedia model bahasa lewat lapisan abstraksi, sehingga penyedia dapat diganti bila harga atau kebijakan berubah. Healing119 dijangkau lewat telepon 119 ekstensi 8 dan tidak diasumsikan memiliki antarmuka pemrograman.

**Model data.**

| Entitas | Bidang kunci | Catatan |
| --- | --- | --- |
| Pengguna | id, email kampus (hash), usia terverifikasi, status | Basis identitas; tidak pernah ikut ke basis percakapan |
| Persetujuan | id pengguna, tujuan, status, waktu | Riwayat persetujuan tidak dihapus agar dapat diaudit |
| Sesi | id sesi, id pseudonim, mulai, selesai, durasi, hapus pada | Hapus pada = 30 hari kecuali pengguna memilih menyimpan |
| Pesan | id sesi, peran, isi terenkripsi | Tidak dipakai melatih model |
| Sinyal | id sesi, tingkat (sedang atau berat), pemicu, waktu, ditandai keliru | Tanda dihapus bila pengguna menekan "penandaan ini salah", kejadiannya tetap dicatat |
| Rujukan | id pseudonim, pilihan, ringkasan disetujui, status hari ke-3, hasil hari ke-14 | Pembilang dan penyebut rasio sambung |
| Keluhan | id, jenis, status, tenggat 7 hari kerja | Ditangani pembina kemahasiswaan |
| Metrik harian | tanggal, jumlah bersinyal, tersambung, di atas 60 menit, keluhan | Agregat tanpa identitas |

**Integrasi dan asumsi.**

| Pihak | Cara terhubung | Asumsi |
| --- | --- | --- |
| Penyedia model bahasa | Antarmuka pemrograman lewat lapisan abstraksi | Kontrak melarang pelatihan dari data pengguna; harga dapat berubah |
| Healing119 | Tombol telepon ke 119 ekstensi 8 | Tidak ada integrasi data |
| Jadwal konselor kampus | Formulir jadwal atau kalender bersama | Format dipastikan bersama unit konseling kampus |
| Notifikasi | Notifikasi dorong, satu per hari | Isi tidak memuat detail curhat |

Tumpukan teknologi sengaja tidak dikunci di dokumen ini; keputusan dibuat tim pengembang setelah kajian dampak privasi.

## 7. UI/UX: prinsip, sistem desain, dan layar utama

Prototipe enam layar sudah tersedia sebagai Lampiran 2 pada esai (Gambar L1 dan L2). Bagian ini menetapkan aturan agar versi yang dibangun tetap setia pada rancangan.

**Prinsip desain.**

1. **Tenang, bukan ramai.** Dipakai pukul 01.40 oleh orang yang lelah: latar terang lembut atau gelap, satu aksi utama per layar, tanpa animasi yang menarik perhatian.
2. **Pengguna memegang kendali.** Setiap langkah ke manusia memakai pilihan yang bisa ditunda; tidak ada rujukan otomatis dan tidak ada hitung mundur.
3. **Jalan keluar selalu ada.** Tombol 119 ekstensi 8 terlihat di semua layar percakapan, dalam satu ketukan.
4. **Jujur tentang batas.** Layar pertama dan footer percakapan menyebut bahwa SINGGAH adalah AI dan bukan pengganti konselor.
5. **Tanpa pola yang menahan pengguna.** Tidak ada lencana kebiasaan, hitungan hari beruntun, notifikasi bernada rindu, atau pesan rasa bersalah.

**Sistem desain.**

| Elemen | Ketentuan |
| --- | --- |
| Warna | Teal #2CB1A1 (aksi utama dan tanda aman), oranye #F89A65 (tanda sinyal berat, dipakai hemat), ungu #9889F5 (aksen sekunder), arang #384351 (teks), latar #F4F5FA; semua pasangan teks dan latar minimal kontras 4,5:1 (teks putih di atas teal perlu diuji dan, bila gagal, memakai teal lebih gelap) |
| Tipografi | Inter; teks isi 16 px dengan tinggi baris 1,45; judul 20 sampai 24 px tebal; tidak memakai huruf kapital semua di badan teks |
| Bentuk | Sudut membulat 14 sampai 18 px; kartu berbingkai tipis, bayangan sangat ringan |
| Gerak | Transisi 150 sampai 200 ms; hormati pengaturan kurangi gerak sistem |
| Ikon | Garis tipis seragam; tombol telepon selalu berikon dan berteks |
| Aksesibilitas | Target sentuh minimal 44 px, label pembaca layar, dukungan ukuran huruf besar, mode gelap |

Desain sengaja menghindari tampilan klinis yang dingin dan juga tampilan gim yang riang. Referensi arah: antarmuka ponsel yang bersih dan hemat, kepadatan rendah, dengan teks yang memimpin.

**Layar utama.**

| Layar | Tujuan | Elemen utama | Kebutuhan |
| --- | --- | --- | --- |
| 1. Persetujuan | Pengguna memahami dan memilih | Tiga sakelar terpisah, catatan usia 18+, tombol Mulai bercerita | F-01, F-02 |
| 2. Percakapan | Bercerita dan divalidasi | Gelembung chat, tombol 119 ekstensi 8 di bilah atas, penanda lama sesi, kolom ketik | F-03, F-07, F-09 |
| 3. Jembatan hangat | Memilih manusia atau menunda | Tiga kartu pilihan, tombol Nanti saja, catatan tanpa rujukan otomatis | F-06 |
| 4. Sinyal berat | Menemukan bantuan segera | Pesan singkat penuh empati, tombol Telepon 119 ekstensi 8, dua pilihan manusia lain | F-05 |
| 5. Tindak lanjut hari ke-3 | Menanyakan kabar dan memastikan sambungan | Ringkasan yang disetujui, Ya aku akan datang, Belum bantu atur ulang, Penandaan ini salah | F-08, F-10 |
| 6. Pengaturan data | Mengelola persetujuan dan data | Sakelar persetujuan, riwayat, ekspor, hapus semua, formulir keluhan | F-02, F-10, F-11 |
| 7. Konsol konselor | Menerima rujukan | Antrean ringkasan yang disetujui, jadwal, penanda sudah bertemu | F-12 |
| 8. Dasbor evaluasi | Memantau secara agregat | Rasio sambung dengan pembilang dan penyebut, pemakaian berlebih, keluhan keliru | F-14 |

**Aturan teks antarmuka.**

- Bahasa Indonesia santai-sopan, kalimat pendek, tanpa jargon klinis; sapaan "kamu".
- Respons AI menamai perasaan dahulu, lalu satu pertanyaan reflektif; tidak menyanjung dan tidak menyetujui kesimpulan ekstrem.
- Pesan sinyal berat singkat, tidak menghakimi, dan tidak berisi nasihat panjang.
- Pengingat tidak menyebut hitungan hari dan tidak memakai kalimat yang menimbulkan rasa bersalah.

## 8. Kebutuhan non-fungsional, analitik, dan pengukuran

Angka berikut adalah asumsi perencanaan untuk pilot 1.500 pengguna dan dikalibrasi pada bulan pertama.

| Aspek | Kebutuhan |
| --- | --- |
| Ketersediaan | Layanan percakapan dan tombol 119 ekstensi 8 dapat diakses 24 jam; tombol telepon tidak bergantung pada layanan model bahasa |
| Ketahanan | Bila model bahasa tidak tersedia, aplikasi menampilkan pesan jujur dan jalur manusia, bukan respons kosong |
| Kinerja | Respons AI mulai tampil dalam beberapa detik; target pastinya ditetapkan setelah uji internal |
| Keamanan | Enkripsi saat transit dan saat disimpan; pemisahan basis identitas dan percakapan; akses berbasis peran; log akses konsol |
| Privasi | Sesuai bagian 5; tanpa pelacak iklan; tanpa pelatihan model dari percakapan |
| Aksesibilitas | Sesuai bagian 7 |
| Kemudahan perawatan | Lapisan abstraksi penyedia model; skenario uji keselamatan diotomatisasi dan dijalankan setiap perubahan prompt atau model |
| Biaya | Model bahasa sekitar Rp2.800 per pengguna per bulan (asumsi); dipantau bulanan |

**Peristiwa yang dicatat (tanpa isi curhat).**

- `consent_changed`, `signal_flagged` (tingkat), `bridge_offered`, `bridge_choice` (konselor, Healing119, teman, tunda), `followup_d3`, `followup_d14_connected`, `flag_disputed`, `session_over_60`.
- Rasio sambung = jumlah `followup_d14_connected` dibagi jumlah pengguna yang mendapat `bridge_offered` setelah sinyal; pengguna yang menolak tetap di penyebut.

**Cara menghitung dengan jujur.** Pilot tidak memiliki kelompok kontrol, sehingga hasilnya deskriptif dan tidak dipakai menyimpulkan sebab-akibat. Konfirmasi sambungan berasal dari pernyataan pengguna dan catatan layanan atas persetujuannya. Keluhan penandaan keliru dilaporkan berdampingan dengan rasio sambung supaya rujukan berlebihan terlihat.

## 9. Rilis, risiko, dan pertanyaan terbuka

Pilot berjalan enam bulan dan setiap tahap punya keluaran yang bisa diperiksa.

| Fase | Waktu | Keluaran | Syarat lanjut |
| --- | --- | --- | --- |
| 1. Persiapan | Bulan 1 | Persetujuan etik, kajian privasi, data dasar, kepastian kapasitas konselor | Persetujuan etik terbit |
| 2. Pembuatan | Bulan 2 sampai 4 | Fitur P0, 100 skenario uji, uji internal | 100 dari 100 skenario lulus |
| 3. Uji tertutup dan pilot | Bulan 4 sampai 6 | Uji 100 pengguna, lalu pilot 1.500 pengguna | Tidak ada temuan keselamatan terbuka |
| 4. Evaluasi | Akhir bulan 6 | Laporan rasio sambung, keluhan keliru, pemakaian berlebih | Gerbang keputusan perluasan |

**Risiko utama** (rincian lengkap pada Lampiran 6 esai): sinyal berat terlewat, penandaan keliru, ketergantungan pada AI, kebocoran data, kapasitas konselor, dan perubahan harga atau kebijakan model bahasa.

**Pertanyaan terbuka yang perlu keputusan manusia.**

- [ ] Siapa pengendali data dan siapa prosesor: kampus, tim pengembang, atau keduanya?
- [ ] Apakah identitas boleh dibuka tanpa persetujuan pengguna pada sinyal berat yang mendesak, dan siapa yang memutuskan? Perlu komite etik dan unit hukum kampus.
- [ ] Bagaimana kapasitas konselor kampus saat ini, dan berapa waktu tunggu jadwal?
- [ ] Apakah persetujuan etik penelitian diperlukan untuk pilot, dan lewat komite mana?
- [ ] Penyedia model bahasa mana, dan apakah kontraknya benar-benar melarang pelatihan dari data pengguna?
- [ ] Bagaimana cara memverifikasi usia 18 tahun ke atas tanpa mengumpulkan data berlebih?

Dokumen ini adalah rancangan sistem untuk esai kompetisi dan belum diuji. Semua angka adalah asumsi perencanaan sampai data pilot tersedia.

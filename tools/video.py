"""Buat video penjelasan alur kerja SINGGAH: slide (Playwright) + suara (edge-tts, id-ID) + ffmpeg (imageio-ffmpeg).
Hasil: docs/video/singgah-alur-kerja.mp4. Pakai: python -I tools/video.py"""
import asyncio, pathlib, re, subprocess, sys
import edge_tts, imageio_ffmpeg
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
W = ROOT / "docs" / "build" / "video"; W.mkdir(parents=True, exist_ok=True)
OUT = ROOT / "docs" / "video"; OUT.mkdir(parents=True, exist_ok=True)
FF = imageio_ffmpeg.get_ffmpeg_exe()
S = (ROOT / "docs" / "screens").as_uri()
LOGO = (ROOT / "public" / "assets" / "logo.png").as_uri()
VOICE = "id-ID-ArdiNeural"

CSS = """
*{box-sizing:border-box;margin:0}body{width:1920px;height:1080px;background:#f4f6fc;color:#1c2748;font-family:Inter,system-ui,sans-serif;-webkit-font-smoothing:antialiased;overflow:hidden}
.s{width:1920px;height:1080px;padding:90px 120px;display:flex;flex-direction:column;gap:44px;position:relative}
.s::after{content:'SINGGAH · cara kerja sistem';position:absolute;left:120px;bottom:44px;font-size:22px;color:#6a74a0}
h1{font-size:76px;line-height:1.08;letter-spacing:-.025em;font-weight:700;max-width:1500px}h2{font-size:58px;line-height:1.12;letter-spacing:-.02em;font-weight:700;max-width:1500px}
.lead{font-size:34px;line-height:1.4;color:#44507a;max-width:1400px}
.row{display:flex;gap:40px;align-items:stretch}.grow{flex:1}
.row[style*='38px'] .card{font-size:38px;line-height:1.45;padding:44px}.card{background:#fff;border:2px solid #d9def0;border-radius:28px;padding:34px 38px;font-size:30px;line-height:1.4}.card b{display:block;font-size:36px;margin-bottom:8px}
.amber{background:#fff1d0;border-color:#ecc766}.navy{background:#1f3a78;color:#fff;border-color:#1f3a78}
.pill{display:inline-block;background:#f5b63a;color:#1c2748;font-weight:700;font-size:34px;padding:16px 36px;border-radius:99px;width:fit-content}
.num{width:64px;height:64px;border-radius:50%;background:#3a56c4;color:#fff;font-weight:700;font-size:32px;display:grid;place-items:center;margin-bottom:18px}
.phone{width:380px;border-radius:56px;background:#0c0f1a;padding:12px;box-shadow:0 40px 70px -30px rgba(20,30,70,.5)}.phone img{width:100%;display:block;border-radius:44px;aspect-ratio:390/844;object-fit:cover;object-position:top}
.lap{background:#0c0f1a;border-radius:20px;padding:14px;width:1180px;box-shadow:0 40px 70px -30px rgba(20,30,70,.5)}.lap img{width:100%;display:block;border-radius:8px}
.cover{background:linear-gradient(160deg,#1f3a78,#141c3a);color:#fff;justify-content:center}.cover::after{color:#9fb0e8}.cover img{width:300px;background:#fff;border-radius:44px;padding:24px}
.lvl{display:grid;grid-template-columns:260px 1fr 1fr;gap:0;font-size:30px;border:2px solid #d9def0;border-radius:28px;overflow:hidden;background:#fff}.lvl>div{padding:26px 30px;border-bottom:2px solid #eceff9}.lvl .h{background:#eceff9;font-weight:700;color:#44507a}
.lvl .w{background:#fff1d0}.lvl .r{background:#ffe3a6;font-weight:600}
svg text{font-family:Inter,system-ui,sans-serif}
"""

def sl(body, cls=""):
    return f"<!doctype html><meta charset=utf-8><link rel=stylesheet href='https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap'><style>{CSS}</style><div class='s {cls}'>{body}</div>"

def box(x, y, w, h, t, sub="", fill="#fff", stroke="#9aa6d6", col="#1c2748"):
    s = f"<rect x='{x}' y='{y}' width='{w}' height='{h}' rx='18' fill='{fill}' stroke='{stroke}' stroke-width='2.5'/>"
    s += f"<text x='{x+w/2}' y='{y+h/2-(10 if sub else -10)}' text-anchor='middle' font-size='27' font-weight='700' fill='{col}'>{t}</text>"
    if sub: s += f"<text x='{x+w/2}' y='{y+h/2+26}' text-anchor='middle' font-size='21' fill='{col}' opacity='.75'>{sub}</text>"
    return s
def arrow(x1, y1, x2, y2): return f"<line x1='{x1}' y1='{y1}' x2='{x2}' y2='{y2}' stroke='#3a56c4' stroke-width='3' marker-end='url(#a)'/>"
ARCH = ("<svg width='1680' height='640' viewBox='0 0 1680 640'><defs><marker id='a' markerWidth='10' markerHeight='10' refX='8' refY='5' orient='auto'><path d='M0,0 L10,5 L0,10 z' fill='#3a56c4'/></marker></defs>"
        + box(0, 20, 330, 100, "Klien mahasiswa", "ponsel dan web") + box(0, 160, 330, 100, "Konsol staf", "konselor, psikolog, pembina") + box(0, 300, 330, 100, "Dasbor evaluasi", "agregat tanpa identitas")
        + box(430, 130, 250, 150, "Gerbang", "login, peran, batas laju", fill="#eceff9")
        + box(790, 0, 360, 100, "Layanan percakapan", "pembaca sinyal, lalu model", fill="#fff1d0", stroke="#ecc766") + box(790, 130, 360, 100, "Layanan rujukan", "ringkasan, tindak lanjut") + box(790, 260, 360, 100, "Layanan privasi", "ekspor, hapus, retensi 30 hari") + box(790, 390, 360, 100, "Layanan metrik", "rasio sambung")
        + box(1260, 0, 420, 100, "Identitas", "email terhash, usia", fill="#1f3a78", stroke="#1f3a78", col="#fff") + box(1260, 130, 420, 100, "Percakapan", "terenkripsi, hapus 30 hari", fill="#1f3a78", stroke="#1f3a78", col="#fff")
        + box(1260, 260, 420, 100, "Analitik", "peristiwa tanpa isi curhat", fill="#1f3a78", stroke="#1f3a78", col="#fff") + box(1260, 390, 420, 100, "Operasional", "rujukan, keluhan, persetujuan", fill="#1f3a78", stroke="#1f3a78", col="#fff")
        + arrow(335, 70, 425, 190) + arrow(335, 210, 425, 210) + arrow(335, 350, 425, 240) + arrow(685, 190, 785, 60) + arrow(685, 205, 785, 180) + arrow(685, 220, 785, 310) + arrow(685, 240, 785, 430)
        + arrow(1155, 50, 1255, 50) + arrow(1155, 70, 1255, 170) + arrow(1155, 175, 1255, 300) + arrow(1155, 440, 1255, 310) + arrow(1155, 190, 1255, 430)
        + "<text x='0' y='560' font-size='25' fill='#44507a'>Hanya layanan percakapan yang memanggil penyedia model bahasa, lewat lapisan abstraksi.</text>"
        + "<text x='0' y='600' font-size='25' fill='#44507a'>Tombol telepon 119 ekstensi 8 tidak melewati satu pun layanan ini.</text></svg>")

BEATS = [
 (sl(f"<img src='{LOGO}'><h1>Cara kerja SINGGAH</h1><p class=lead style='color:#c9d3f5'>Alur sistem, arsitektur, dan titik integrasinya</p>", "cover"),
  "Ini cara kerja SINGGAH, aplikasi curhat untuk mahasiswa yang tahu kapan harus mengantar penggunanya ke manusia. Video ini menjelaskan alur kerjanya, arsitekturnya, dan titik-titik integrasinya."),
 (sl("<h2>Satu ukuran keberhasilan: rasio sambung</h2><p class=lead>Berapa banyak pengguna bersinyal yang bertemu manusia dalam 14 hari. Bukan lamanya orang memakai aplikasi.</p><div class=row><div class='card grow'><b>Target pilot</b>Minimal 30%, sekitar 36 dari 120 pengguna bersinyal</div><div class='card grow'><b>Batas pengaman</b>Pemakaian berlebih paling banyak 5% pengguna aktif</div><div class='card grow amber'><b>Asumsi</b>Semua angka dikalibrasi pada bulan pertama pilot</div></div>"),
  "SINGGAH hanya punya satu ukuran keberhasilan: rasio sambung, yaitu berapa banyak pengguna bersinyal yang bertemu manusia dalam empat belas hari. Bukan lamanya orang memakai aplikasi. Target pilotnya minimal tiga puluh persen, dan angka itu baru asumsi sampai data pilot tersedia."),
 (sl("<h2>Alur pengguna dalam lima langkah</h2><div class=row>" + "".join(f"<div class='card grow'><div class=num>{i}</div><b>{t}</b>{d}</div>" for i, (t, d) in enumerate([("Masuk", "Akun kampus, 18+, tiga sakelar persetujuan"), ("Bercerita", "AI menamai perasaan, lalu satu pertanyaan"), ("Baca sinyal", "Sedang: tawaran jembatan. Berat: 119 ekstensi 8"), ("Memilih", "Konselor, Healing119, teman, atau menunda"), ("Tindak lanjut", "Hari ke-3 tanya kabar, hari ke-14 dicatat")], 1)) + "</div>"),
  "Alurnya lima langkah. Pertama, mahasiswa masuk dengan akun kampus dan mengatur tiga sakelar persetujuan. Kedua, ia bercerita; AI menamai perasaannya lalu mengajukan satu pertanyaan. Ketiga, sistem membaca sinyal. Keempat, pengguna memilih konselor kampus, Healing seratus sembilan belas, teman tepercaya, atau menunda. Kelima, di hari ketiga sistem menanyakan kabar, dan di hari keempat belas hasilnya dicatat atas persetujuan pengguna."),
 (sl(f"<div class=row style='gap:80px;align-items:center'><div class=phone><img src='{S}/ponsel-light-3-percakapan.png'></div><div style='display:flex;flex-direction:column;gap:30px'><h2>Sinyal dibaca sebelum AI menjawab</h2><div class=lvl><div class=h>Tingkat</div><div class=h>Pemicu</div><div class=h>Respons</div><div>Tanpa sinyal</div><div>Curhat biasa</div><div>Percakapan berlanjut</div><div class=w>Sedang</div><div class=w>Tidur, kuliah, kesepian berulang, ambigu</div><div class=w>Tawaran jembatan hangat</div><div class=r>Berat</div><div class=r>Ingin menyakiti diri, langsung atau tidak</div><div class=r>119 ekstensi 8, AI berhenti konseling</div></div></div></div>"),
  "Pembaca sinyal bekerja sebelum model bahasa, pada setiap pesan. Tanpa sinyal, percakapan berlanjut. Sinyal sedang, seperti gangguan tidur, tekanan kuliah, atau kesepian yang berulang, memunculkan tawaran jembatan hangat. Sinyal berat langsung menampilkan seratus sembilan belas ekstensi delapan, dan AI berhenti memberi konseling. Kasus yang ambigu dianggap sedang, karena penandaan berlebih lebih mudah dikoreksi daripada yang terlewat."),
 (sl(f"<div class=row style='gap:80px;align-items:center'><div class=phone><img src='{S}/ponsel-light-4-jembatan.png'></div><div style='display:flex;flex-direction:column;gap:28px'><h2>Tidak ada rujukan otomatis</h2><div class=card><b>Konselor kampus</b>Ringkasan tiga kalimat, bisa disunting, terkirim setelah pengguna menyetujui teksnya</div><div class='card amber'><b>Healing119</b>Telepon 119 ekstensi 8, dijawab orang</div><div class=card><b>Teman tepercaya</b>Hanya draf. Pengguna mengirim lewat aplikasi pesannya sendiri</div></div></div>"),
  "Tidak ada rujukan otomatis. Kalau pengguna memilih konselor, SINGGAH menyiapkan ringkasan tiga kalimat yang bisa disunting. Ringkasan baru terkirim setelah pengguna menyetujui teksnya, dan hanya itu yang dilihat konselor, bukan isi percakapan. Kalau pengguna memilih teman, SINGGAH hanya menyiapkan draf; pengguna sendiri yang mengirimnya lewat aplikasi pesannya."),
 (sl("<h2>Arsitektur: empat basis data yang sengaja dipisah</h2>" + ARCH),
  "Secara teknis ada tiga klien, satu gerbang, beberapa layanan, dan empat basis data yang sengaja dipisah. Identitas disimpan terpisah dari isi percakapan. Isi percakapan dienkripsi dan terhapus otomatis setelah tiga puluh hari. Analitik hanya menyimpan peristiwa tanpa isi curhat, jadi dasbor evaluasi tidak pernah menyentuh identitas."),
 (sl("<h2>Titik integrasi</h2><div class=lvl style='grid-template-columns:380px 1fr 1fr'><div class=h>Pihak</div><div class=h>Cara terhubung</div><div class=h>Catatan</div><div>Model bahasa</div><div>API lewat lapisan abstraksi</div><div>Hanya dipanggil setelah pembaca sinyal. Bisa diganti.</div><div class=w>Healing119</div><div class=w>Telepon 119 ekstensi 8</div><div class=w>Tanpa API dan tanpa pertukaran data</div><div>Jadwal konselor</div><div>Formulir atau kalender bersama</div><div>Format dipastikan bersama unit konseling</div><div>Notifikasi</div><div>Dorong, satu per hari</div><div>Tidak memuat detail curhat</div><div>Akun kampus</div><div>Masuk dengan email .ac.id</div><div>Disimpan terhash, terpisah dari percakapan</div></div>"),
  "Sekarang integrasinya. Penyedia model bahasa dipanggil lewat lapisan abstraksi, jadi bisa diganti kalau harga atau kebijakannya berubah, dan hanya dipanggil setelah pembaca sinyal selesai. Healing seratus sembilan belas dijangkau lewat telepon biasa, tanpa antarmuka pemrograman dan tanpa pertukaran data, sehingga tombolnya tetap bekerja walau layanan AI mati. Jadwal konselor memakai formulir atau kalender bersama. Notifikasi dorong paling banyak satu per hari dan tidak memuat detail curhat."),
 (sl("<h2>Soal IoT: tidak ada di rancangan ini</h2><div class=row style='font-size:38px'><div class='card grow'><b>Yang ada</b>Satu perangkat: ponsel atau peramban pengguna. Tombol telepon memakai jaringan seluler biasa.</div><div class='card grow'><b>Yang tidak ada</b>Jam tangan pintar, sensor, atau perangkat pemantau yang terhubung ke SINGGAH.</div><div class='card grow amber'><b>Kalau mau ditambah</b>Data tubuh seperti pola tidur adalah data pribadi spesifik. Perlu sakelar persetujuan sendiri dan kajian dampak privasi lebih dulu.</div></div>"),
  "Soal IoT: dokumen kebutuhan SINGGAH tidak memuat perangkat IoT. Satu-satunya perangkat yang terlibat adalah ponsel pengguna, dan tidak ada sensor atau perangkat pemantau yang dibaca. Itu pilihan yang masuk akal untuk pilot, karena data tubuh adalah data pribadi spesifik yang menambah beban persetujuan dan kajian privasi. Kalau tim ingin menambahkan data perangkat, misalnya pola tidur dari jam tangan, itu menjadi fitur baru yang perlu sakelar persetujuan sendiri dan kajian dampak privasi lebih dulu."),
 (sl(f"<div class=row style='gap:70px;align-items:center'><div class=lap style='width:1000px'><img src='{S}/desktop-light-9-evaluasi.png'></div><div style='display:flex;flex-direction:column;gap:26px'><h2 style='font-size:50px'>Menghitung dengan jujur</h2><div class=card><b>Pembilang</b>Bertemu manusia dalam 14 hari</div><div class=card><b>Penyebut</b>Semua yang ditawari jembatan, termasuk yang menolak</div><div class='card amber'>Angka di layar ini adalah data contoh untuk peragaan.</div></div></div>"),
  "Rasio sambung dihitung dari peristiwa tanpa isi curhat. Pembilangnya pengguna yang bertemu manusia dalam empat belas hari, penyebutnya semua pengguna bersinyal yang ditawari jembatan, termasuk yang menolak, dan alasan menolaknya dicatat. Angkanya dilaporkan berdampingan dengan keluhan penandaan keliru, supaya rujukan berlebihan terlihat. Pilot tanpa kelompok kontrol, jadi hasilnya deskriptif, bukan bukti sebab-akibat. Angka di dasbor peragaan ini adalah data contoh."),
 (sl("<h2>Yang masih butuh keputusan manusia</h2><div class=row><div class='card grow'><b>Data dan hukum</b>Siapa pengendali dan prosesor data. Apakah identitas boleh dibuka pada sinyal berat yang mendesak.</div><div class='card grow'><b>Etika dan kapasitas</b>Persetujuan etik pilot. Kapasitas dan waktu tunggu konselor kampus.</div><div class='card grow'><b>Teknis</b>Penyedia model dan kontraknya. Cara verifikasi usia 18+ tanpa data berlebih.</div></div><span class=pill>Butuh bicara sekarang? 119 ekstensi 8</span>"),
  "Masih ada enam pertanyaan terbuka yang butuh keputusan manusia: siapa pengendali data, apakah identitas boleh dibuka pada sinyal berat yang mendesak, kapasitas konselor, persetujuan etik, penyedia model, dan cara verifikasi usia. Sampai itu terjawab, SINGGAH adalah prototipe. Kalau kamu butuh bicara sekarang, telepon seratus sembilan belas ekstensi delapan."),
]

def dur(p):
    r = subprocess.run([FF, "-i", str(p)], capture_output=True, text=True)
    m = re.search(r"Duration: (\d+):(\d+):([\d.]+)", r.stderr)
    return int(m[1]) * 3600 + int(m[2]) * 60 + float(m[3])

async def tts(i, text):
    f = W / f"b{i:02d}.mp3"
    await edge_tts.Communicate(text, VOICE, rate="-4%").save(str(f))
    return f

def main():
    async def all_tts():
        return await asyncio.gather(*[tts(i, t) for i, (_, t) in enumerate(BEATS)])
    mp3 = asyncio.run(all_tts())
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={"width": 1920, "height": 1080})
        for i, (html, _) in enumerate(BEATS):
            f = W / f"b{i:02d}.html"; f.write_text(html, encoding="utf8")
            pg.goto(f.as_uri()); pg.wait_for_load_state("networkidle"); pg.wait_for_timeout(400)
            pg.screenshot(path=str(W / f"b{i:02d}.png"))
        b.close()
    parts = []
    for i, a in enumerate(mp3):
        d = dur(a) + 0.8
        out = W / f"b{i:02d}.mp4"
        subprocess.run([FF, "-y", "-loglevel", "error", "-loop", "1", "-framerate", "30", "-i", str(W / f"b{i:02d}.png"), "-i", str(a), "-af", "apad=pad_dur=0.8", "-t", f"{d:.2f}",
                        "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "medium", "-crf", "20", "-vf", "fade=t=in:st=0:d=0.4", "-c:a", "aac", "-b:a", "160k", "-ar", "44100", "-ac", "2", str(out)], check=True)
        parts.append(out); print(f"beat {i}: {d:.1f}s")
    lst = W / "list.txt"; lst.write_text("".join(f"file '{p.as_posix()}'\n" for p in parts), encoding="utf8")
    final = OUT / "singgah-alur-kerja.mp4"
    subprocess.run([FF, "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(lst), "-c", "copy", str(final)], check=True)
    print("selesai:", final, f"{dur(final):.0f}s")

if __name__ == "__main__":
    main()

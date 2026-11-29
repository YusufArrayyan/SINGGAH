"""Buat panduan penggunaan visual (PDF) dari tangkapan layar nyata. Hasil: docs/panduan-penggunaan-singgah.pdf"""
import pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
S = (ROOT / "docs" / "screens").as_uri()
LOGO = (ROOT / "public" / "assets" / "logo.png").as_uri()
CSS = """
@page{size:A4;margin:0}*{box-sizing:border-box;margin:0}
body{font-family:Inter,system-ui,sans-serif;color:#1c2748;font-size:12.5pt;line-height:1.5;-webkit-font-smoothing:antialiased}
.pg{width:210mm;height:297mm;padding:20mm 18mm 16mm;position:relative;page-break-after:always;overflow:hidden;background:#f4f6fc}
.pg.cover{background:linear-gradient(160deg,#1f3a78,#141c3a);color:#fff;display:flex;flex-direction:column;justify-content:center;gap:10mm}
.cover img{width:62mm;background:#fff;border-radius:9mm;padding:5mm}.cover h1{font-size:38pt;line-height:1.08;letter-spacing:-.02em;max-width:150mm}.cover p{font-size:15pt;opacity:.85;max-width:140mm}
.cover .sos{background:#f5b63a;color:#1c2748;display:inline-block;padding:3mm 6mm;border-radius:99px;font-weight:700;font-size:14pt;width:fit-content}
h2{font-size:23pt;letter-spacing:-.015em;line-height:1.15;margin-bottom:5mm}.lead{font-size:13.5pt;color:#44507a;margin-bottom:8mm;max-width:150mm}
.two{display:grid;grid-template-columns:78mm 1fr;gap:12mm;align-items:start}
.phone{width:78mm;border-radius:11mm;background:#0c0f1a;padding:2.4mm;box-shadow:0 8mm 14mm -6mm rgba(20,30,70,.4)}.phone img{width:100%;display:block;border-radius:9mm;aspect-ratio:390/844;object-fit:cover;object-position:top}
.steps{display:grid;gap:5mm;counter-reset:s}.steps .st{display:grid;grid-template-columns:9mm 1fr;gap:4mm}
.steps .st::before{counter-increment:s;content:counter(s);width:9mm;height:9mm;border-radius:50%;background:#3a56c4;color:#fff;font-weight:700;display:grid;place-items:center;font-size:11pt}
.steps b{display:block;font-size:13pt}.steps span{color:#44507a;font-size:11.5pt}
.note{margin-top:8mm;background:#fff1d0;border:1px solid #ecc766;border-radius:4mm;padding:4mm 5mm;font-size:11.5pt}
.foot{position:absolute;left:18mm;right:18mm;bottom:8mm;display:flex;justify-content:space-between;font-size:9.5pt;color:#6a74a0}
.lap{width:100%;border-radius:3mm 3mm 0 0;background:#0c0f1a;padding:2.2mm}.lap img{width:100%;display:block;border-radius:1.5mm}
.cards{display:grid;grid-template-columns:1fr 1fr;gap:5mm;margin-top:8mm}.cards div{background:#fff;border:1px solid #d9def0;border-radius:4mm;padding:4mm 5mm}.cards b{display:block;margin-bottom:1mm}
table{width:100%;border-collapse:collapse;font-size:11.5pt;margin-top:6mm}td,th{border-bottom:1px solid #d9def0;padding:3mm 2mm;text-align:left;vertical-align:top}th{color:#6a74a0;font-weight:600}
"""


def ph(n, t="light"):
    return f"<div class=phone><img src='{S}/ponsel-{t}-{n}.png'></div>"


def steps(items):
    return "<div class=steps>" + "".join(f"<div class=st><p><b>{a}</b><span>{b}</span></p></div>" for a, b in items) + "</div>"


def page(n, body):
    return f"<section class=pg>{body}<div class=foot><span>SINGGAH · Panduan penggunaan</span><span>{n}</span></div></section>"


def two(n, title, shot, items, note=""):
    extra = f"<div class=note>{note}</div>" if note else ""
    return page(n, f"<h2>{title}</h2><div class=two>{ph(shot)}<div>{steps(items)}{extra}</div></div>")


pages = [
    f"<section class='pg cover'><img src='{LOGO}'><h1>Panduan penggunaan SINGGAH</h1><p>Tempat bercerita untuk mahasiswa, dan jalan ke manusia saat terasa berat.</p><span class=sos>Butuh bicara sekarang? 119 ekstensi 8</span></section>",
    page(2, "<h2>Apa itu SINGGAH</h2><p class=lead>SINGGAH adalah AI untuk bercerita. Ia mendengarkan, membantumu menamai perasaan, dan menawarkan jalan ke manusia kalau ceritamu terasa berat.</p>"
            "<div class=cards><div><b>Yang dilakukan SINGGAH</b>Mendengarkan kapan saja, mengajukan satu pertanyaan, menawarkan konselor kampus, Healing119, atau teman tepercaya.</div>"
            "<div><b>Yang tidak dilakukan</b>Tidak mendiagnosis, tidak memberi saran obat, tidak menggantikan konselor, tidak merujukmu tanpa persetujuanmu.</div>"
            "<div><b>Siapa yang bisa memakai</b>Mahasiswa berusia 18 tahun ke atas dengan email kampus yang berakhiran .ac.id.</div>"
            "<div><b>Kalau darurat</b>Telepon Healing119 di 119 ekstensi 8. Tombol ini ada di semua layar percakapan dan tidak bergantung pada AI.</div></div>"
            "<div class=note>Alur singkat: masuk, atur persetujuan, bercerita, pilih jalan ke manusia kalau mau, lalu ditanya kabar di hari ke-3 dan ke-14.</div>"),
    two(3, "1. Masuk dan atur persetujuan", "2-persetujuan", [
        ("Masuk dengan email kampus", "Ketik email berakhiran .ac.id dan centang bahwa kamu berusia 18 tahun ke atas."),
        ("Atur tiga sakelar", "Proses curhat, simpan riwayat lebih dari 30 hari, dan kirim ringkasan ke konselor. Hanya yang pertama menyala dari awal."),
        ("Mulai bercerita", "Kamu bisa mengubah sakelar kapan saja di Data saya, dan pemrosesan berhenti seketika.")], "Percakapanmu tidak dipakai melatih model AI."),
    two(4, "2. Bercerita", "3-percakapan", [
        ("Tulis apa saja", "Tekan Enter untuk mengirim, Shift+Enter untuk baris baru."),
        ("SINGGAH menamai perasaan", "Lalu mengajukan satu pertanyaan. Ia tidak akan menyetujui kesimpulan seperti \"aku memang gagal\"."),
        ("Lihat tombol 119 ekstensi 8", "Selalu ada di bilah atas, bersama penanda lama sesi."),
        ("Saran jeda", "Setelah 60 menit dalam satu sesi, SINGGAH menyarankan jeda.")],
        "Kartu kuning berarti SINGGAH menangkap sinyal sedang. Kalau menurutmu keliru, tekan \"Penandaan ini salah\": tanda dihapus."),
    two(5, "3. Jalan ke manusia", "4-jembatan", [
        ("Konselor kampus", "Sunting ringkasan tiga kalimat, isi cara dihubungi, centang persetujuan, lalu kirim. Hanya teks itu yang terkirim, bukan percakapanmu."),
        ("Healing119", "Satu ketukan menelepon 119 ekstensi 8. Dijawab oleh orang."),
        ("Teman tepercaya", "Salin draf pesan lalu kirim lewat aplikasimu sendiri. SINGGAH tidak mengirim apa pun."),
        ("Nanti saja", "Boleh. Alasan opsional, dicatat tanpa nama.")]),
    two(6, "4. Ketika terasa sangat berat", "8-sinyal-berat", [
        ("Layar bantuan segera", "Muncul otomatis kalau ceritamu mengandung keinginan menyakiti diri, langsung maupun tidak langsung."),
        ("Telepon 119 ekstensi 8", "Tombol besar berwarna amber. Satu ketukan."),
        ("AI berhenti memberi konseling", "SINGGAH bukan konselor krisis, jadi ia mengantarmu ke orang."),
        ("Pilih orang lain", "Teman tepercaya atau konselor kampus, kapan pun kamu siap.")],
        "Kalau penandaan ini keliru, tekan \"Penandaan ini salah\". Keluhan juga bisa dikirim di Data saya."),
    two(7, "5. Ditanya kabar di hari ke-3 dan ke-14", "7-tindak-lanjut", [
        ("Hari ke-3", "Satu pertanyaan: sudah ada kabar? Jawab Ya, Belum, atau Penandaan ini salah."),
        ("Hari ke-14", "Kamu boleh memberi tahu apakah sudah bertemu seseorang. Dicatat tanpa nama dan hanya kalau kamu setuju."),
        ("Tidak ada tekanan", "Tanpa hitungan hari beruntun, lencana, atau pesan yang membuatmu merasa bersalah. Satu pengingat per hari paling banyak.")]),
    two(8, "6. Data saya", "6-data", [
        ("Sakelar persetujuan", "Ubah kapan saja. Catatan persetujuan bertanggal tersimpan."),
        ("Unduh data", "Mengunduh percakapan, rujukan, dan keluhanmu dalam satu berkas."),
        ("Hapus semua data", "Menghapus dari perangkat dan server. Tidak bisa dikembalikan."),
        ("Kirim keluhan", "Pembina kemahasiswaan menjawab dalam 7 hari kerja.")],
        "Riwayat terhapus otomatis setelah 30 hari, kecuali kamu menyalakan penyimpanan lebih lama."),
    page(9, f"<h2>Untuk staf</h2><p class=lead>Ruang staf dibuka lewat tautan Ruang staf dan kode akses dari pengelola. Semua tampilan tanpa identitas, kecuali antrean konselor yang hanya memuat ringkasan yang disetujui pengguna.</p>"
            f"<div class=lap><img src='{S}/desktop-light-9-evaluasi.png'></div>"
            "<table><tr><th>Peran</th><th>Yang dilakukan di Ruang staf</th></tr>"
            "<tr><td>Konselor kampus</td><td>Antrean konselor: jadwalkan, tandai sudah atau belum bertemu.</td></tr>"
            "<tr><td>Psikolog pendamping</td><td>Audit: sampel sekitar 10% percakapan tanpa identitas, ditambah semua kasus sinyal berat.</td></tr>"
            "<tr><td>Pembina kemahasiswaan</td><td>Keluhan: tangani dalam 7 hari kerja, ubah status.</td></tr>"
            "<tr><td>Tim evaluasi</td><td>Evaluasi: rasio sambung dengan pembilang dan penyebut, alasan menunda, pemakaian berlebih, keluhan penandaan keliru.</td></tr></table>"),
    page(10, "<h2>Pertanyaan yang sering muncul</h2><div class=cards>"
             "<div><b>Apakah konselor bisa membaca percakapanku?</b>Tidak. Yang terkirim hanya ringkasan tiga kalimat yang kamu setujui.</div>"
             "<div><b>Apakah SINGGAH mengirim pesan ke temanku?</b>Tidak. Kamu yang mengirim lewat aplikasimu sendiri.</div>"
             "<div><b>Bagaimana kalau SINGGAH salah menandai?</b>Tekan \"Penandaan ini salah\". Tanda dihapus dan kejadiannya dicatat tanpa isi ceritamu.</div>"
             "<div><b>Bagaimana kalau AI tidak bisa menjawab?</b>Kamu melihat pesan jujur dan jalan ke manusia, bukan layar kosong. Tombol 119 tetap bekerja.</div>"
             "<div><b>Apakah ceritaku dipakai melatih AI?</b>Tidak.</div>"
             "<div><b>Bisa dipakai di desktop?</b>Bisa. Tampilan melebar dengan rel navigasi dan panel jalan ke manusia.</div></div>"
             "<div class=note style='margin-top:12mm'>Healing119: telepon 119 ekstensi 8.</div>"),
]
html = ("<!doctype html><meta charset=utf-8><link rel=stylesheet href='https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap'>"
        f"<style>{CSS}</style>" + "".join(pages))
f = ROOT / "docs" / "build" / "panduan.html"
f.write_text(html, encoding="utf8")
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page()
    pg.goto(f.as_uri())
    pg.wait_for_load_state("networkidle")
    pg.wait_for_timeout(600)
    pg.pdf(path=str(ROOT / "docs" / "panduan-penggunaan-singgah.pdf"), print_background=True, prefer_css_page_size=True)
    b.close()
print("ok")

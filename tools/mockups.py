"""Susun mockup ponsel dan desktop dari tangkapan layar nyata. Hasil: docs/mockup/*.png"""
import pathlib
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
S = (ROOT / "docs" / "screens").as_uri()
BUILD = ROOT / "docs" / "build"; OUT = ROOT / "docs" / "mockup"
LOGO = (ROOT / "public" / "assets" / "logo.png").as_uri()

CSS = """
*{box-sizing:border-box;margin:0}body{font-family:Inter,system-ui,sans-serif;color:#1c2748;-webkit-font-smoothing:antialiased}
.stage{padding:90px 100px 80px;display:flex;flex-direction:column;align-items:center;gap:56px}
.light{background:linear-gradient(160deg,#eef1fb,#dfe5f7)}.dark{background:linear-gradient(160deg,#141a30,#0c1021);color:#eef0fa}
h1{font-size:44px;font-weight:700;letter-spacing:-.02em;text-align:center}.sub{font-size:22px;opacity:.7;text-align:center;margin-top:10px}
.row{display:flex;gap:64px;align-items:flex-start;justify-content:center}
.cell{display:flex;flex-direction:column;align-items:center;gap:26px;width:390px}
.cap{font-size:22px;font-weight:600;text-align:center;line-height:1.3}.cap small{display:block;font-weight:400;font-size:17px;opacity:.7;margin-top:4px}
.phone{width:390px;height:844px;border-radius:58px;background:#0c0f1a;padding:12px;box-shadow:0 40px 80px -20px rgba(20,30,70,.45),0 0 0 2px #2a3150 inset;position:relative}
.phone img{width:100%;height:100%;border-radius:46px;display:block;object-fit:cover;object-position:top}

.laptop{width:1500px}.lid{background:#0c0f1a;border-radius:26px 26px 0 0;padding:18px 18px 22px;box-shadow:0 0 0 2px #2a3150 inset}
.lid img{width:100%;display:block;border-radius:8px;aspect-ratio:1440/900;object-fit:cover;object-position:top}
.base{height:26px;background:linear-gradient(#c9cfe3,#aab2cf);border-radius:0 0 40px 40px;margin:0 -60px;box-shadow:0 30px 50px -20px rgba(20,30,70,.5)}
.brandline{display:flex;align-items:center;gap:22px}.brandline img{height:84px;background:#fff;border-radius:20px;padding:8px}
"""
def page(body, theme): return f"<!doctype html><meta charset=utf-8><link rel=stylesheet href='https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap'><style>{CSS}</style><div class='stage {theme}' id=s>{body}</div>"
def phone(n, theme, cap, sub): return f"<div class=cell><div class=phone><img src='{S}/ponsel-{theme}-{n}.png'></div><div class=cap>{cap}<small>{sub}</small></div></div>"
def laptop(n, theme): return f"<div class=laptop><div class=lid><img src='{S}/desktop-{theme}-{n}.png'></div><div class=base></div></div>"
head = lambda t, s, l: f"<div><h1>{t}</h1><p class=sub>{s}</p></div>"

jobs = {
 "mockup-ponsel-terang": page(head("SINGGAH di ponsel", "Cerita, jalan ke manusia, dan bantuan segera", 0) + "<div class=row>" + phone("3-percakapan","light","Percakapan","Menamai perasaan, satu pertanyaan, 119 selalu tampak") + phone("4-jembatan","light","Jembatan hangat","Tiga pilihan, ringkasan disetujui pengguna") + phone("8-sinyal-berat","light","Sinyal berat","Telepon 119 ekstensi 8 dalam satu ketukan") + "</div>", "light"),
 "mockup-ponsel-mode-malam": page(head("Mode malam untuk pukul 01.40", "Gelap yang lembut, kontras tetap di atas 4,5:1", 0) + "<div class=row>" + phone("3-percakapan","dark","Percakapan","") + phone("4-jembatan","dark","Jembatan hangat","") + phone("8-sinyal-berat","dark","Sinyal berat","") + "</div>", "dark"),
 "mockup-enam-layar": page(head("Enam layar utama SINGGAH", "Prototipe berfungsi, bukan sketsa", 0) + "<div class=row>" + phone("1-masuk","light","1. Masuk","Akun kampus, 18 tahun ke atas") + phone("2-persetujuan","light","2. Persetujuan","Tiga sakelar terpisah") + phone("3-percakapan","light","3. Percakapan","") + "</div><div class=row>" + phone("4-jembatan","light","4. Jembatan hangat","") + phone("7-tindak-lanjut","light","5. Tindak lanjut hari ke-3","") + phone("6-data","light","6. Pengaturan data","Ekspor, hapus, keluhan") + "</div>", "light"),
 "mockup-desktop-percakapan": page(head("SINGGAH di desktop", "Rel navigasi, percakapan, dan panel jalan ke manusia", 0) + laptop("3-percakapan","light"), "light"),
 "mockup-desktop-dasbor": page(head("Dasbor evaluasi", "Rasio sambung dengan pembilang dan penyebut, tanpa identitas", 0) + laptop("9-evaluasi","light"), "light"),
 "mockup-desktop-mode-malam": page(head("Desktop, mode malam", "", 0) + laptop("3-percakapan","dark"), "dark"),
}
with sync_playwright() as p:
    b = p.chromium.launch()
    for name, html in jobs.items():
        f = BUILD / f"{name}.html"; f.write_text(html, encoding="utf8")
        pg = b.new_page(viewport={"width": 1800 if "ponsel" in name or "enam" in name else 1800, "height": 1000}, device_scale_factor=1.5)
        pg.goto(f.as_uri()); pg.wait_for_load_state("networkidle"); pg.wait_for_timeout(500)
        pg.locator("#s").screenshot(path=str(OUT / f"{name}.png"))
        print(name)
    b.close()

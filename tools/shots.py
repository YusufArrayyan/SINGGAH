"""Ambil tangkapan layar semua layar SINGGAH (ponsel dan desktop, terang dan gelap).
Pakai: python tools/shots.py   (server harus berjalan di :3000 dengan data bersih)"""
import sys, pathlib, time
from playwright.sync_api import sync_playwright
OUT = pathlib.Path(__file__).resolve().parent.parent / "docs" / "screens"
OUT.mkdir(parents=True, exist_ok=True)
BASE = "http://localhost:3000"
DEV = {"ponsel": dict(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True),
       "desktop": dict(viewport={"width": 1440, "height": 900}, device_scale_factor=1.5)}

def run(p, dev, theme):
    try:
        _run(p, dev, theme)
    except Exception as e:
        print('GAGAL', dev, theme, str(e)[:300]); globals()['PG'].screenshot(path=str(OUT/'_gagal.png')); raise

def _run(p, dev, theme):
    b = p.chromium.launch()
    ctx = b.new_context(color_scheme=theme, locale="id-ID", **DEV[dev])
    pg = ctx.new_page()
    errs = []
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" and "fonts" not in m.text else None)
    pg.on("pageerror", lambda e: errs.append(str(e)))
    globals()['PG']=pg
    def shot(n):
        pg.add_style_tag(content="#toast{display:none!important}")
        time.sleep(.25)
        pg.screenshot(path=str(OUT / f"{dev}-{theme}-{n}.png"))
    email = f"{dev}.{theme}@kampus.ac.id"
    pg.goto(BASE + "/#/mulai"); pg.wait_for_selector("#em"); time.sleep(.6)
    shot("1-masuk")
    pg.fill("#em", email); pg.check("#ad"); pg.click("text=Lanjut"); pg.wait_for_selector("text=Kamu yang menentukan"); time.sleep(.3)
    pg.click("[aria-labelledby=sw-ringkasan]")
    shot("2-persetujuan")
    pg.click("text=Mulai bercerita"); pg.wait_for_selector("textarea"); time.sleep(.4)
    def say(t, wait):
        pg.fill("textarea", t); pg.keyboard.press("Enter"); pg.wait_for_selector(f"text={wait}", timeout=8000); time.sleep(.4)
    say("Aku merasa capek banget akhir-akhir ini. Skripsi mandek dan aku memang gagal.", "Rasa gagal itu")
    say("Susah tidur juga, jam tiga pagi masih melek terus.", "Susah tidur bikin")
    pg.wait_for_selector("text=Mau ditemani manusia juga"); shot("3-percakapan")
    pg.click("text=Lihat pilihan"); pg.wait_for_selector("text=Mau ditemani manusia?"); time.sleep(.3)
    pg.get_by_role("button", name="Pilih", exact=True).first.click(); time.sleep(.3)
    pg.fill("#ctc", "0812-0000-1234"); pg.check("#ok"); shot("4-jembatan")
    pg.click("text=Kirim ke konselor"); time.sleep(.8)
    pg.evaluate("window.scrollTo(0,0)"); shot("5-jembatan-terkirim")
    pg.goto(BASE + "/#/data"); pg.wait_for_selector("h1:has-text(\"Data saya\")"); time.sleep(.2)
    pg.click("text=Nyalakan"); time.sleep(.3); shot("6-data")
    pg.goto(BASE + "/#/tindaklanjut"); pg.wait_for_selector("text=Gimana kabarmu"); time.sleep(.3); shot("7-tindak-lanjut")
    pg.goto(BASE + "/#/cerita"); pg.wait_for_selector("textarea")
    say("Kadang aku mikir lebih baik aku ga ada", "Telepon 119")
    time.sleep(.4); shot("8-sinyal-berat")
    # staf
    pg.goto(BASE + "/#/staf"); pg.wait_for_selector("#sk"); pg.fill("#sk", "demo-singgah"); pg.click("text=Masuk >> nth=-1")
    pg.wait_for_selector("text=Rasio sambung per minggu"); time.sleep(.4); shot("9-evaluasi")
    pg.click("[role=tab]:has-text('Antrean')"); pg.wait_for_selector("button:has-text('Sudah bertemu')"); time.sleep(.3); shot("10-konselor")
    pg.click("[role=tab]:has-text('Audit')"); pg.wait_for_selector("text=Sesi S-"); time.sleep(.3); shot("11-audit")
    print(dev, theme, "galat konsol:", errs)
    b.close()

if __name__ == "__main__":
    only = sys.argv[1:] 
    with sync_playwright() as p:
        for dev in DEV:
            for theme in ("light", "dark"):
                if only and f"{dev}-{theme}" not in only: continue
                run(p, dev, theme)

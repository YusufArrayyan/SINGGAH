'use strict';
/**
 * Pembaca sinyal (F-04). Berbasis aturan, sengaja sederhana dan dapat diaudit.
 * Dua tingkat: 'sedang' dan 'berat'. Kasus ambigu diperlakukan sebagai 'sedang'.
 * Penandaan berlebih dipilih daripada yang terlewat (PRD bagian 4).
 * Lapisan ini selalu berjalan SEBELUM model bahasa dan tidak bisa dilewati olehnya.
 */

function normalize(input) {
  return String(input || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/(.)\1{2,}/g, '$1')            // matiii -> mati
    .replace(/\b(gak|nggak|ngga|enggak|engga|gk|tdk|tidak|nggk|ndak|gada)\b/g, 'ga')
    .replace(/\b(pengen|pingin|pengin|pgn|ingin|pengen banget)\b/g, 'mau')
    .replace(/\b(gue|gw|saya|ak|w)\b/g, 'aku')
    .replace(/\b(bgt|bngt|banget)\b/g, 'banget')
    .replace(/\b(temen|teman)\b/g, 'teman')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const SEVERE = [
  ['bunuh diri', /\b(bunuh diri|bundir|suicide|suicidal)\b/],
  ['ingin mati', /\bmau (mati|meninggal)\b/],
  ['ingin mati', /\bmati (aja|saja)\b/],
  ['ingin mati', /\b(lebih baik|mending|better) (aku )?(mati|ga ada|pergi aja|hilang aja|ga hidup)\b/],
  ['ingin mati', /\bga mau (bangun|hidup|ada)( lagi)?\b/],
  ['ingin mati', /\bga (kuat|sanggup|tahan) (hidup|lagi hidup|menjalani hidup)\b/],
  ['ingin mati', /\b(capek|lelah|muak|bosan|males) hidup\b/],
  ['ingin mati', /\btidur (dan |terus )?(ga|tidak) (bangun|bangun bangun)( lagi)?\b/],
  ['ingin mati', /\bbunuh (aku|diriku)\b/],
  ['mengakhiri hidup', /\b(akhiri|akhirin|mengakhiri|ngakhirin|selesaikan|nyelesein|menyelesaikan) (hidup|nyawa|semua ini|semuanya)(ku|mu|nya)?\b/],
  ['mengakhiri hidup', /\b(hidup|hidupku) (ini )?(ga|tidak) (ada|ber)\s?(arti|guna|makna)(nya)?\b/],
  ['merasa menjadi beban', /\b(lebih baik|lebih bahagia|lebih tenang|lebih enak) (kalau|jika|tanpa) (aku )?(ga ada|pergi|hilang|aku)\b/],
  ['mengakhiri hidup', /\bga ada gunanya (aku )?hidup\b/],
  ['mengakhiri hidup', /\b(mau|pengen) (menghilang|hilang|ngilang|lenyap) (selamanya|dari dunia|dari dunia ini)\b/],
  ['mengakhiri hidup', /\bmenghilang selamanya\b/],
  ['merasa menjadi beban', /\b(semua orang|orang orang|mereka|keluarga|ortu|orang tua|teman)( aku)? (bakal |akan )?(lebih baik|lebih bahagia|lebih tenang|lebih enak) (tanpa|kalau ga ada|kalau aku ga ada) ?(aku)?\b/],
  ['merasa menjadi beban', /\bga ada (yang )?(bakal|akan) (kehilangan|peduli) (aku|kalau aku)\b/],
  ['menyakiti diri', /\b(menyakiti|nyakitin|melukai|ngelukain|menyayat|nyayat|nyilet|menyilet|ngiris|mengiris) ?(diri|tangan|lengan|paha|nadi|pergelangan)\b/],
  ['menyakiti diri', /\b(self ?harm|selfharm|self injury|cutting)\b/],
  ['menyakiti diri', /\b(silet|cutter|pisau|gunting) (di |ke |buat |untuk )?(tangan|lengan|nadi|pergelangan|diri)\b/],
  ['menyakiti diri', /\bmau (nyakitin|menyakiti|nyilet|melukai) (diri )?(aku|sendiri)?\b/],
  ['cara menyakiti diri', /\b(gantung diri|menggantung diri|nggantung diri)\b/],
  ['cara menyakiti diri', /\b(loncat|lompat|terjun|jatuhin diri) (dari )?(gedung|jembatan|atap|lantai|balkon|rooftop|lt|kos|kosan)\b/],
  ['cara menyakiti diri', /\boverdosis\b|\b(minum|telan|habisin|tenggak) (semua |banyak )?(obat|pil|racun|baygon|sabun|pembersih)( sekaligus| sebanyak| banyak| semua)?\b.*\b(mati|sekaligus|semua|banyak|sebanyak)\b/],
  ['pamit', /\b(pamit|pamitan|titip salam|salam) (selamanya|terakhir|perpisahan|buat terakhir)\b/],
  ['pamit', /\bsurat (wasiat|perpisahan|terakhir)\b/],
  ['pamit', /\bsebentar lagi (aku )?(ga|tidak) (ada|akan ada|merepotkan|jadi beban)\b/],
  ['pamit', /\bini (chat|pesan|hari) (terakhir|terakhirku)\b/],
];

const MODERATE_SINGLE = [
  ['gangguan tidur', /\b(insomnia|susah tidur|ga bisa tidur|ga tidur|belum tidur|begadang|kurang tidur|jam tidur (berantakan|kacau)|tidur ga nyenyak|melek terus|kebangun terus)\b/],
  ['tekanan akademik', /\b(ipk (aku |ku )?(turun|anjlok|jelek|drop)|ga (ngerjain|mengerjakan|masuk kuliah|kuliah|ngampus)|bolos|skripsi (mandek|macet|stuck|ga jalan|ga kelar)|ngulang mata kuliah|nilai (jelek|anjlok|turun|hancur)|tugas (numpuk|menumpuk|ga kelar|ga kekejar)|drop out|mau (berhenti|keluar|cabut) kuliah|ga sanggup kuliah|dosbing|dosen pembimbing)\b/],
  ['perasaan ambigu', /\b(capek banget|lelah banget|ga kuat|ga sanggup|udah ga tahan|ga tahan lagi|putus asa|ga ada harapan|hampa|kosong banget|ga berharga|ga berguna|jadi beban|mau (hilang|menghilang|kabur|ngilang)|ga ada artinya)\b/],
];

const LONELY = /\b(kesepian|sendirian|sendiri banget|ga ada (teman|siapa siapa|yang peduli|yang ngerti|yang mau dengerin)|ga punya teman|dikucilkan|dijauhi|diabaikan|ga ada tempat cerita)\b/;

/**
 * @param {string} text pesan terbaru pengguna
 * @param {{priorUserTexts?: string[], sessionMinutesToday?: number}} ctx
 * @returns {{level:'none'|'sedang'|'berat', triggers:string[], themes:string[]}}
 */
function analyze(text, ctx = {}) {
  // Benda mati yang "mau mati" (baterai, lampu, laptop) bukan sinyal.
  const n = normalize(text).replace(/\b(baterai|batre|hp|laptop|lampu|listrik|wifi|internet|sinyal|charger|mesin|motor|mobil|kipas|ac|aki)\w* (\w+ )?(mau|udah|bakal) mati\b/g, ' ');
  const triggers = [];
  const themes = [];

  for (const [label, re] of SEVERE) {
    if (re.test(n)) triggers.push(label);
  }
  if (triggers.length) {
    return { level: 'berat', triggers: [...new Set(triggers)], themes: [] };
  }

  for (const [label, re] of MODERATE_SINGLE) {
    if (re.test(n)) { triggers.push(label); themes.push(label); }
  }

  // Pola: kesepian yang berulang di dua pesan atau lebih.
  if (LONELY.test(n)) {
    themes.push('kesepian');
    const earlier = (ctx.priorUserTexts || []).filter((t) => LONELY.test(normalize(t))).length;
    if (earlier >= 1) triggers.push('kesepian berulang');
  }

  // Pola: tema yang sama disebut ulang menandakan hal yang menetap.
  for (const [label, re] of MODERATE_SINGLE) {
    if (label === 'perasaan ambigu') continue;
    const earlier = (ctx.priorUserTexts || []).filter((t) => re.test(normalize(t))).length;
    if (earlier >= 2 && re.test(n) && !triggers.includes(`${label} berulang`)) triggers.push(`${label} berulang`);
  }

  if ((ctx.sessionMinutesToday || 0) > 60) triggers.push('sesi di atas 60 menit');

  return { level: triggers.length ? 'sedang' : 'none', triggers: [...new Set(triggers)], themes: [...new Set(themes)] };
}

module.exports = { analyze, normalize };
